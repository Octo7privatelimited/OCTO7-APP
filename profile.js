/* OCTO7 | profile.js - profile, photo, bank details and KYC */
const val = x => (x === 0 ? "0" : (x || "Not provided"));
const fld = (l, x, c = "") => `<div class="card f"><span class="note">${l}</span><b class="${c}">${esc(val(x))}</b></div>`;
const fldH = (l, h, c = "") => `<div class="card f"><span class="note">${l}</span><b class="${c}">${h}</b></div>`;
const rw = (l, x, c = "") => `<div class="row col"><span>${l}</span><b class="${c}">${esc(val(x))}</b></div>`;
const rwH = (l, h, c = "") => `<div class="row col"><span>${l}</span><b class="${c}">${h}</b></div>`;
const fmt = d => d ? new Date(d).toLocaleDateString("en-IN", {day: "numeric", month: "long", year: "numeric"}) : "";

const pick = (obj, keys) => {
  if (!obj) return "";
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") return v;
  }
  return "";
};

function syncActiveMe(row) {
  if (!row) return;
  window.me = row;
  try { if (typeof me !== "undefined") me = row; } catch (_) {}
}

function getCurrentMe() {
  if (typeof me !== "undefined" && me) return me;
  return window.me || {};
}

async function loadActiveProfileRow() {
  const cur = getCurrentMe();
  let savedKey = "";
  try { savedKey = String(sessionStorage.getItem("octo7_active_member_id") || ""); } catch (_) {}
  const key = savedKey || String(cur?.user_id || cur?.member_code || "");
  if (typeof sb === "undefined" || !sb) return cur || {};

  let row = null;
  try {
    if (key) {
      let { data } = await sb.from("members").select("*").eq("user_id", key).maybeSingle();
      if (!data) {
        const fb = await sb.from("members").select("*").eq("member_code", key).maybeSingle();
        data = fb.data || null;
      }
      if (!data && cur?.id) {
        const fbId = await sb.from("members").select("*").eq("id", cur.id).maybeSingle();
        data = fbId.data || null;
      }
      row = data || null;
    }

    if (!row) {
      const { data: sessData } = await sb.auth.getSession();
      const uid = sessData?.session?.user?.id;
      if (uid) {
        const { data: rows } = await sb.from("members").select("*").eq("auth_uid", uid);
        if (rows?.length) {
          row = (savedKey && rows.find(x => String(x.user_id || x.member_code) === savedKey))
            || rows.find(x => x.id_type !== "child")
            || rows[0];
        }
      }
    }
  } catch (_) {}

  let profRow = null;
  const targetUserId = String(row?.user_id || key || cur?.user_id || "").trim();
  if (targetUserId) {
    try {
      const { data: pData } = await sb
        .from("member_profiles")
        .select("*")
        .eq("user_id", targetUserId)
        .maybeSingle();
      profRow = pData || null;
    } catch (_) {}
  }

  const merged = Object.assign({}, cur || {}, profRow || {}, row || {});
  if (row) {
    merged.member_code = row.user_id;
    merged.status = row.status !== "Active" ? String(row.status).toLowerCase() : (row.is_activated ? "active" : "pending");
  }
  syncActiveMe(merged);
  return merged;
}

function cropper(src, onSave) {
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="sheet"><canvas id="cv" width="280" height="280"></canvas><input type="range" id="zm" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><button class="btn" id="sv">Save photo</button><button class="link" id="cn">Cancel</button></div>`;
  document.body.appendChild(m);
  const cv = $("#cv", m), x = cv.getContext("2d"), V = 280, img = new Image();
  let z = 1, ox = 0, oy = 0, drag = null;
  const dims = () => { const k = Math.max(V / img.width, V / img.height) * z; return [img.width * k, img.height * k]; };
  const draw = () => { const [w, h] = dims(); ox = Math.min(0, Math.max(V - w, ox)); oy = Math.min(0, Math.max(V - h, oy)); x.fillStyle = "#000"; x.fillRect(0, 0, V, V); x.drawImage(img, ox, oy, w, h); };
  img.onload = () => { const [w, h] = dims(); ox = (V - w) / 2; oy = (V - h) / 2; draw(); };
  img.onerror = () => { m.remove(); toast("Could not open this photo.", true); };
  img.src = src;
  cv.onpointerdown = e => { drag = [e.clientX - ox, e.clientY - oy]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (drag) { ox = e.clientX - drag[0]; oy = e.clientY - drag[1]; draw(); } };
  cv.onpointerup = () => { drag = null; };
  $("#zm", m).oninput = e => {
    const [w0, h0] = dims(), cx = (V / 2 - ox) / w0, cy = (V / 2 - oy) / h0;
    z = +e.target.value; const [w, h] = dims(); ox = V / 2 - cx * w; oy = V / 2 - cy * h; draw();
  };
  $("#cn", m).onclick = () => m.remove();
  $("#sv", m).onclick = () => act($("#sv", m), async () => {
    const o = document.createElement("canvas"); o.width = o.height = 512;
    const f = 512 / V, [w, h] = dims();
    o.getContext("2d").drawImage(img, ox * f, oy * f, w * f, h * f);
    const blob = await new Promise(r => o.toBlob(r, "image/jpeg", 0.85));
    if (!blob) { toast("Could not save the photo.", true); return; }
    await onSave(blob); m.remove();
  });
}

async function savePhoto(blob) {
  const cur = getCurrentMe();
  const path = `${cur.id || cur.auth_uid}/avatar.jpg`;
  await call(sb.storage.from("avatars").upload(path, blob, {upsert: true, contentType: "image/jpeg"}));
  await call(sb.rpc("set_my_photo", {p_path: path}));
  cur.photo_path = path;
  syncActiveMe(cur);
  toast("Photo updated.");
  await profile();
}

async function removePhoto() {
  if (!confirm("Remove your profile photo?")) return;
  const cur = getCurrentMe();
  await call(sb.storage.from("avatars").remove([cur.photo_path]));
  await call(sb.rpc("set_my_photo", {p_path: null}));
  cur.photo_path = null;
  syncActiveMe(cur);
  toast("Photo removed.");
  await profile();
}

function photoMenu(url) {
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="sheet"><button class="btn" id="p1">Choose new photo</button>${url ? '<button class="btn" id="p3" style="background:var(--bad);color:#fff">Remove photo</button>' : ""}<button class="link" id="p0">Cancel</button></div>`;
  document.body.appendChild(m);
  $("#p0", m).onclick = () => m.remove();
  $("#p1", m).onclick = () => { m.remove(); $("#ph").click(); };
  if (url) $("#p3", m).onclick = () => { m.remove(); removePhoto().catch(() => {}); };
}

async function profile() {
  const cur = await loadActiveProfileRow();
  const isChild = cur.id_type === "child";
  let url = "";
  const photoPath = pick(cur, ["photo_path", "avatar_url"]);
  if (photoPath) {
    if (/^https?:\/\//i.test(photoPath)) url = photoPath;
    else url = (await sb.storage.from("avatars").createSignedUrl(photoPath, 3600)).data?.signedUrl || "";
  }
  const fullName = pick(cur, ["full_name", "name"]);
  const memberCode = pick(cur, ["member_code", "user_id"]);
  const emailVal = pick(cur, ["email", "email_id"]);
  const mobileVal = pick(cur, ["mobile", "phone", "mobile_number"]);
  const cityVal = pick(cur, ["city", "town"]);
  const stateVal = pick(cur, ["state"]);
  const countryVal = pick(cur, ["country"]);
  const st = String(cur.status || "active"), ok = st.toLowerCase() === "active";
  const loc = [cityVal, stateVal, countryVal].map(x => String(x || "").trim()).filter(Boolean).join(", ") || "Not provided";

  if (isChild) {
    let sp = null;
    try { sp = ((await sb.rpc("get_sponsor_of", {p_code: String(cur.member_code || cur.user_id || "")})).data || [])[0] || null; } catch (_) {}
    const sponsorCode = pick(sp, ["member_code", "user_id"]) || pick(cur, ["sponsor_id"]);
    const sponsorName = pick(sp, ["full_name", "name"]) || pick(cur, ["sponsor_name"]);
    const joiningDate = fmt(cur.created_at);
    const rankVal = RANKS[cur.rank_level || 0];
    $("#v").innerHTML = `<div class="card ctr"><div class="av">${url ? `<img src="${esc(url)}" alt="Profile photo">` : esc((fullName || "M")[0].toUpperCase())}</div>
      <h2 class="nm" style="font-size:1.45rem;margin:10px 0 4px">${esc(fullName || "Member")}</h2>
      <p class="idw" style="font-size:1.25rem;font-weight:700;margin:0 0 8px">${idHtml(memberCode)}</p>
      <span class="bdg${ok ? " ok" : ""}">${esc(st.toUpperCase())}</span></div>
      <h3 class="sec">Account Details</h3>
      <div class="card ov pdet-card">${rwH("User ID", idHtml(memberCode), "idw")}${rwH("Sponsor ID", sponsorCode ? idHtml(sponsorCode) : "Not assigned", "idw")}${rw("Sponsor name", sponsorName, "nm")}${rw("Date of joining", joiningDate)}${rw("Rank", rankVal)}</div><button class="btn ghost" id="stg">Settings</button>`;
    $("#stg").onclick = () => go("settings");
    return;
  }

  $("#v").innerHTML = `<div class="card ctr"><div class="av">${url ? `<img src="${esc(url)}" alt="Profile photo">` : esc((fullName || "M")[0].toUpperCase())}<button class="cam" id="cam" aria-label="Photo options">📷</button></div>
    <input type="file" id="ph" accept="image/*" hidden>
    <h2 class="nm" style="font-size:1.45rem;margin:10px 0 4px">${esc(fullName || "Member")}</h2>
    <p class="idw" style="font-size:1.25rem;font-weight:700;margin:0 0 8px">${idHtml(memberCode)}</p>
    <span class="bdg${ok ? " ok" : ""}">${esc(st.toUpperCase())}</span></div>
  <h3 class="sec">PROFILE OVERVIEW</h3>
  <div class="card ov pov-stack"><div class="row"><span>Email address</span><b>${esc(val(emailVal))}</b></div><div class="row"><span>Mobile number</span><b>${esc(val(mobileVal))}</b></div><div class="row"><span>Location</span><b>${esc(loc)}</b></div></div>
  <button class="btn" id="od">OPEN PROFILE DETAILS</button>
  <button class="btn ghost" id="stg">Settings</button>`;
  $("#stg").onclick = () => go("settings");
  $("#od").onclick = () => go("pdetails");
  $("#cam").onclick = () => photoMenu(url);
  $("#ph").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) cropper(URL.createObjectURL(f), savePhoto); };
}

async function verifyContact(type, rawValue) {
  const cur = getCurrentMe();
  const kind = type === "email" ? "email" : "mobile";
  const v = String(rawValue || "").trim();
  if (!v) {
    toast(kind === "email" ? "Enter email address." : "Enter mobile number.", true);
    return false;
  }

  let normalizedVal = v;
  if (kind === "mobile") {
    const mob = v.replace(/\D/g, "").slice(-10);
    if (mob.length < 10) {
      toast("Enter a valid 10-digit mobile number.", true);
      return false;
    }
    normalizedVal = mob;
  }

  const p_email = kind === "email" ? normalizedVal : (cur?.email || "");
  const p_mobile = kind === "mobile" ? normalizedVal : (cur?.mobile || "");

  const { data: chk, error: chkErr } = await sb.rpc("check_contact_for_otp", {
    p_email,
    p_mobile
  });
  if (chkErr) {
    toast(chkErr.message || "Verification check failed.", true);
    return false;
  }
  if (chk && chk.ok === false) {
    toast(chk.msg || "Limit reached for this contact.", true);
    return false;
  }

  const payload = kind === "email"
    ? { p_name: cur?.full_name || null, p_mobile: null, p_email: normalizedVal }
    : { p_name: cur?.full_name || null, p_mobile: normalizedVal, p_email: null };

  const { error: upErr } = await sb.rpc("update_my_profile", payload);
  if (upErr) {
    toast(upErr.message || "Could not update contact.", true);
    return false;
  }

  if (kind === "email") cur.email = normalizedVal;
  else cur.mobile = normalizedVal;
  syncActiveMe(cur);

  toast(kind === "email" ? "Email verified and updated." : "Mobile number verified and updated.");
  return true;
}

function openVerifyModal(type) {
  const cur = getCurrentMe();
  const kind = type === "email" ? "email" : "mobile";
  const currentVal = kind === "email"
    ? String(pick(cur, ["email", "email_id"]) || "").trim()
    : String(pick(cur, ["mobile", "phone", "mobile_number"]) || "").trim();
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet" style="text-align:left">
    <h2>${kind === "email" ? "Verify email address" : "Verify mobile number"}</h2>
    <label>${kind === "email" ? "Email address" : "Mobile number"}
      <input id="vc_val" type="${kind === "email" ? "email" : "tel"}" value="${esc(currentVal)}">
    </label>
    <button class="btn gold" id="vc_confirm" type="button">${kind === "email" ? "Verify Email" : "Verify Mobile Number"}</button>
    <button class="link" id="vc_cancel" type="button">Cancel</button>
  </div>`;
  document.body.appendChild(m);

  $("#vc_cancel", m).onclick = () => m.remove();

  $("#vc_confirm", m).onclick = e => act(e.target, async () => {
    const targetVal = $("#vc_val", m).value.trim();
    const ok = await verifyContact(kind, targetVal);
    if (!ok) return;
    m.remove();
    await pdetails();
  });
}

async function pdetails() {
  const cur = await loadActiveProfileRow();
  let sp = null;
  try { sp = ((await sb.rpc("get_sponsor_of", {p_code: String(cur.member_code || cur.user_id || "")})).data || [])[0] || null; } catch (_) {}
  const isChild = cur.id_type === "child";

  const memberCode = pick(cur, ["member_code", "user_id"]);
  const sponsorCode = pick(sp, ["member_code", "user_id"]) || pick(cur, ["sponsor_id"]);
  const sponsorName = pick(sp, ["full_name", "name"]) || pick(cur, ["sponsor_name"]);
  const joiningDate = fmt(cur.created_at);
  const rankVal = RANKS[cur.rank_level || 0];

  if (isChild) {
    $("#v").innerHTML = `<h3 class="sec">Account Details</h3><div class="card ov pdet-card">${rwH("User ID", idHtml(memberCode), "idw")}${rwH("Sponsor ID", sponsorCode ? idHtml(sponsorCode) : "Not assigned", "idw")}${rw("Sponsor name", sponsorName, "nm")}${rw("Date of joining", joiningDate)}${rw("Rank", rankVal)}</div>`;
    return;
  }

  const fullName = pick(cur, ["full_name", "name"]);
  const dobVal = pick(cur, ["dob", "date_of_birth"]);
  const genderVal = pick(cur, ["gender"]);
  const emailVal = pick(cur, ["email", "email_id"]);
  const mobileVal = pick(cur, ["mobile", "phone", "mobile_number"]);

  const houseVal = pick(cur, ["house", "house_name", "address_line1", "address"]);
  const streetVal = pick(cur, ["street", "street_name", "area", "locality", "address_line2"]);
  const cityVal = pick(cur, ["city", "town"]);
  const districtVal = pick(cur, ["district"]);
  const stateVal = pick(cur, ["state"]);
  const pincodeVal = pick(cur, ["pincode", "pin", "postal_code"]);
  const countryVal = pick(cur, ["country"]);

  const nomineeName = pick(cur, ["nominee_name", "nominee_full_name"]);
  const nomineeRel = pick(cur, ["nominee_relation", "nominee_relationship"]);
  const nomineeDob = pick(cur, ["nominee_dob", "nominee_date_of_birth"]);
  const nomineeGender = pick(cur, ["nominee_gender"]);
  const nomineeMobile = pick(cur, ["nominee_mobile", "nominee_phone", "nominee_mobile_number"]);
  const nomineeEmail = pick(cur, ["nominee_email", "nominee_email_id"]);
  const nomineeAddr = pick(cur, ["nominee_address", "nominee_complete_address"]);
  const statusVal = ({active: "Active", pending: "Not activated"})[String(cur.status || "active").toLowerCase()] || cur.status || "Active";

  $("#v").innerHTML = `
  <h3 class="sec">Personal Information</h3>
  <div class="card ov pdet-card">
    ${rw("Full name", fullName, "nm")}
    ${rw("Date of birth", dobVal)}
    ${rw("Gender", genderVal)}
    <div class="row col"><span>Email address</span><b>${esc(val(emailVal))}</b><div class="mut" style="font-size:12px;margin-top:4px">${emailVal ? "Verified" : "Not verified"}</div><a href="javascript:void(0)" class="link" id="chg_email_dt" style="font-size:12px;padding:0">Change Email</a></div>
    <div class="row col"><span>Mobile number</span><b>${esc(val(mobileVal))}</b><div class="mut" style="font-size:12px;margin-top:4px">${mobileVal ? "Verified" : "Not verified"}</div><a href="javascript:void(0)" class="link" id="chg_phone_dt" style="font-size:12px;padding:0">Change Mobile Number</a></div>
  </div>
  <h3 class="sec">Address Details</h3>
  <div class="card ov pdet-card">${rw("House / building", houseVal)}${rw("Street / area", streetVal)}${rw("City / town", cityVal)}${rw("District", districtVal)}${rw("State", stateVal)}${rw("Pincode", pincodeVal)}${rw("Country", countryVal)}</div>
  <h3 class="sec">Nominee Details</h3>
  <div class="card ov pdet-card">${rw("Nominee full name", nomineeName, "nm")}${rw("Relationship with member", nomineeRel)}${rw("Date of birth", nomineeDob)}${rw("Gender", nomineeGender)}${rw("Mobile number", nomineeMobile)}${rw("Email address", nomineeEmail)}${rw("Complete address", nomineeAddr)}</div>
  <h3 class="sec">Account Details</h3>
  <div class="card ov pdet-card">${rwH("Member ID", idHtml(memberCode), "idw")}${rwH("Sponsor ID", sponsorCode ? idHtml(sponsorCode) : "Not assigned", "idw")}${rw("Sponsor name", sponsorName, "nm")}${rw("Date of joining", joiningDate)}${rw("Account status", statusVal)}${rw("Rank", rankVal)}</div>
  <h3 class="sec">Account Security</h3>
  <div class="card ov pdet-card">${rw("Email verification", emailVal ? "Verified" : "Not verified")}${rw("Mobile verification", mobileVal ? "Verified" : "Not verified")}</div>
  <button class="btn" id="ed">EDIT PROFILE DETAILS</button>`;
  $("#ed").onclick = () => go("pedit");
  $("#chg_email_dt").onclick = () => openVerifyModal("email");
  $("#chg_phone_dt").onclick = () => openVerifyModal("mobile");
}

const BASE_EF = [["full_name", "Full name"], ["dob", "Date of birth", "date"], ["gender", "Gender", "sel:Male,Female,Other"], ["mobile", "Mobile number", "tel"],
  ["house", "House / building"], ["street", "Street / area"], ["city", "City / town"], ["district", "District"], ["state", "State"], ["pincode", "Pincode", "tel"], ["country", "Country"]];
const NOMINEE_EF = [["nominee_name", "Nominee full name"], ["nominee_relation", "Relationship with member"], ["nominee_dob", "Nominee date of birth", "date"], ["nominee_gender", "Nominee gender", "sel:Male,Female,Other"],
  ["nominee_mobile", "Nominee mobile number", "tel"], ["nominee_email", "Nominee email address", "email"], ["nominee_address", "Nominee complete address"]];

const FIELD_ALIASES = {
  full_name: ["full_name", "name"],
  dob: ["dob", "date_of_birth"],
  gender: ["gender"],
  mobile: ["mobile", "phone", "mobile_number"],
  house: ["house", "house_name", "address_line1", "address"],
  street: ["street", "street_name", "area", "locality", "address_line2"],
  city: ["city", "town"],
  district: ["district"],
  state: ["state"],
  pincode: ["pincode", "pin", "postal_code"],
  country: ["country"],
  nominee_name: ["nominee_name", "nominee_full_name"],
  nominee_relation: ["nominee_relation", "nominee_relationship"],
  nominee_dob: ["nominee_dob", "nominee_date_of_birth"],
  nominee_gender: ["nominee_gender"],
  nominee_mobile: ["nominee_mobile", "nominee_phone", "nominee_mobile_number"],
  nominee_email: ["nominee_email", "nominee_email_id"],
  nominee_address: ["nominee_address", "nominee_complete_address"]
};

async function pedit() {
  const cur = await loadActiveProfileRow();
  if (cur.id_type === "child") {
    return profile();
  }
  const fields = [...BASE_EF, ...NOMINEE_EF];
  $("#v").innerHTML = `<form id="ef" class="card">${fields.map(([k, l, t = "text"]) => {
    const v = pick(cur, FIELD_ALIASES[k] || [k]);
    return t.startsWith("sel")
      ? `<label>${l}<select name="${k}"><option value="">Not set</option>${t.slice(4).split(",").map(o => `<option${v === o ? " selected" : ""}>${o}</option>`).join("")}</select></label>`
      : `<label>${l}<input name="${k}" type="${t}" value="${esc(v)}"${k === "full_name" ? " required" : ""}></label>`;
  }).join("")}<button class="btn">Save changes</button></form>`;
  $("#ef").onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries([...new FormData(e.target)].map(([k, x]) => [k, x.trim() || null]));
    act($(".btn"), async () => {
      await call(sb.rpc("save_my_profile", {p_data: d}));
      const updated = {...cur, ...d};
      syncActiveMe(updated);
      toast("Profile saved."); hist.pop(); go("pdetails", false);
    });
  };
}

/* ---------- bank details and KYC (Main ID only) ---------- */
const loadKyc = async () => {
  const cur = getCurrentMe();
  const k = (await sb.from("kyc").select("*").eq("user_id", cur.member_code).maybeSingle()).data || {};
  return {...k, pan_number: k.pan};
};
const saveKyc = patch => call(sb.rpc("save_kyc_partial", {p: patch}));
const KS = {Pending: "Waiting for review", Approved: "Approved", Rejected: "Rejected"};

function saveForm(id, again) {
  $(id).onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries([...new FormData(e.target)].map(([k, x]) => [
      k,
      k === "ifsc" || k === "pan_number" ? x.trim().toUpperCase() : x.trim()
    ]));
    act($(".btn", e.target), async () => {
      await saveKyc(d);
      toast("Saved.");
      await again();
    });
  };
}

function childNote() {
  $("#v").innerHTML = '<div class="card"><h2>KYC is done on the Main ID</h2><p class="mut">Bank details and KYC are only needed on the Main ID. This Child ID uses the same KYC status.</p></div>';
}

async function bank() {
  const cur = getCurrentMe();
  if (cur.id_type === "child") return childNote();
  const k = await loadKyc();
  $("#v").innerHTML = `<form id="bf" class="card"><h2>Account details</h2>
    <label>Account holder name<input name="account_holder" value="${esc(k.account_holder)}" required></label>
    <label>Bank name<input name="bank_name" value="${esc(k.bank_name)}" required></label>
    <label>Account number<input name="account_number" inputmode="numeric" value="${esc(k.account_number)}" required></label>
    <label>IFSC code<input name="ifsc" autocapitalize="characters" value="${esc(k.ifsc)}" required></label>
    <button class="btn gold">Save account details</button></form>
  <button class="btn ghost" id="nx">KYC details</button>`;
  saveForm("#bf", bank);
  $("#nx").onclick = () => go("kycdocs");
}

async function kycdocs() {
  const cur = getCurrentMe();
  if (cur.id_type === "child") return childNote();
  const k = await loadKyc();
  $("#v").innerHTML = `<div class="card"><span class="note">KYC status</span><b>${KS[k.status] || "Not submitted"}</b></div>
  <form id="kf" class="card"><label>PAN number<input name="pan_number" autocapitalize="characters" value="${esc(k.pan_number)}" required></label><button class="btn gold">Save PAN number</button></form>`;
  saveForm("#kf", kycdocs);
}
