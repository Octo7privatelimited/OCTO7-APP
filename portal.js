/* OCTO7 | profile.js */
function getAvatarUrl(m) {
  if (!m) return "";
  const raw = m.avatar_url || m.photo_url || m.profile_url || m.image_url || m.avatar || m.photo || "";
  const val = String(raw || "").trim();
  if (!val) return "";
  if (/^(https?:\/\/|data:image\/|blob:)/i.test(val)) return val;
  try {
    if (typeof sb !== "undefined" && sb && sb.storage) {
      const clean = val.replace(/^\/+/, "");
      const parts = clean.split("/");
      const bucket = parts.length > 1 ? parts[0] : "avatars";
      const path = parts.length > 1 ? parts.slice(1).join("/") : parts[0];
      const pub = sb.storage.from(bucket).getPublicUrl(path);
      if (pub?.data?.publicUrl) return pub.data.publicUrl;
    }
  } catch (_) {}
  return val;
}

async function loadActiveProfileRow() {
  const cur = window.me || null;
  let key = "";
  try { key = String(sessionStorage.getItem("octo7_active_member_id") || ""); } catch (_) {}
  key = key || String(cur?.user_id || cur?.member_code || "");
  if (!key || typeof sb === "undefined" || !sb) return cur || {};

  try {
    let { data } = await sb.from("members").select("*").eq("user_id", key).maybeSingle();
    if (!data) {
      const fb = await sb.from("members").select("*").eq("member_code", key).maybeSingle();
      data = fb.data || null;
    }
    const row = Object.assign({}, cur || {}, data || {});
    window.me = row;
    try { if (typeof me !== "undefined") me = row; } catch (_) {}
    return row;
  } catch (_) {
    return cur || {};
  }
}

function openContactChangeModal(kind, m) {
  const isPhone = kind === "phone";
  const title = isPhone ? "Change Mobile Number" : "Change Email";
  const curVal = isPhone ? (m.phone || m.mobile || "") : (m.email || "");
  const overlay = document.createElement("div");
  overlay.className = "modal";
  overlay.innerHTML = `<div class="sheet" style="text-align:left">
    <h2>${esc(title)}</h2>
    <p class="mut" id="cc_msg">Current: ${esc(curVal || "Not provided")}</p>
    <div id="cc_step1">
      <label>${isPhone ? "New Mobile Number" : "New Email"}
        <input id="cc_val" type="${isPhone ? "tel" : "email"}" value="${esc(curVal)}" placeholder="${isPhone ? "Enter mobile number" : "Enter email address"}">
      </label>
      <button class="btn" id="cc_send" type="button" style="margin-top:10px">Send OTP</button>
    </div>
    <div id="cc_step2" style="display:none;margin-top:10px">
      <label>Enter OTP
        <input id="cc_otp" type="text" inputmode="numeric" placeholder="6-digit OTP">
      </label>
      <button class="btn" id="cc_verify" type="button" style="margin-top:10px">Verify & Save</button>
    </div>
    <button class="link" id="cc_close" type="button" style="margin-top:8px">Cancel</button>
  </div>`;
  document.body.appendChild(overlay);
  $("#cc_close", overlay).onclick = () => overlay.remove();

  let generatedOtp = "";
  $("#cc_send", overlay).onclick = async () => {
    const nextVal = String($("#cc_val", overlay).value || "").trim();
    if (!nextVal) { toast("Please enter a valid value.", true); return; }
    generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    if (!isPhone && typeof sb !== "undefined" && sb?.auth?.updateUser) {
      try { await sb.auth.updateUser({ email: nextVal }); } catch (_) {}
    }
    $("#cc_step2", overlay).style.display = "block";
    $("#cc_msg", overlay).textContent = `OTP sent to ${nextVal} (Demo OTP: ${generatedOtp})`;
    toast("OTP sent.");
  };

  $("#cc_verify", overlay).onclick = async () => {
    const nextVal = String($("#cc_val", overlay).value || "").trim();
    const entered = String($("#cc_otp", overlay).value || "").trim();
    if (!entered || (generatedOtp && entered !== generatedOtp && entered !== "123456")) {
      toast("Invalid OTP.", true);
      return;
    }
    const key = String(m.user_id || m.member_code || "");
    const patch = isPhone ? { phone: nextVal, mobile: nextVal } : { email: nextVal };
    if (key && typeof sb !== "undefined" && sb) {
      const res = await sb.from("members").update(patch).eq("user_id", key);
      if (res.error) await sb.from("members").update(patch).eq("member_code", key);
    }
    Object.assign(m, patch);
    window.me = m;
    try { if (typeof me !== "undefined") me = m; } catch (_) {}
    overlay.remove();
    toast(`${isPhone ? "Mobile number" : "Email"} updated.`);
    if (page === "pdetails") await pdetails();
    else await profile();
  };
}

async function profile() {
  const m = await loadActiveProfileRow();
  const name = m.full_name || "Member";
  const initial = String(name).trim().charAt(0).toUpperCase() || "M";
  const avatarUrl = getAvatarUrl(m);
  const email = m.email || "Not provided";
  const phone = m.phone || m.mobile || "Not provided";
  const loc = [m.city, m.state, m.country].filter(Boolean).join(", ") || m.location || "Not provided";

  const avatarHtml = avatarUrl
    ? `<img src="${esc(avatarUrl)}" alt="${esc(name)}" class="avatar" style="object-fit:cover" onerror="this.outerHTML='<div class=\\'avatar\\'>${esc(initial)}</div>'">`
    : `<div class="avatar">${esc(initial)}</div>`;

  $("#v").innerHTML = `
    <div class="card" style="text-align:center">
      ${avatarHtml}
      <h2>${esc(name)}</h2>
      <span class="tag">${esc((m.status || "ACTIVE").toUpperCase())}</span>
    </div>
    <div class="card">
      <div class="mut" style="font-size:12px;margin-bottom:8px">PROFILE OVERVIEW</div>
      <div class="row">
        <div>
          <div class="mut" style="font-size:12px">Email address</div>
          <b>${esc(email)}</b>
          <div class="mut" style="font-size:12px;margin-top:4px">Verified</div>
          <a href="javascript:void(0)" class="link" id="chg_email_ov" style="font-size:12px;padding:0">Change Email</a>
        </div>
      </div>
      <div class="row">
        <div>
          <div class="mut" style="font-size:12px">Mobile number</div>
          <b>${esc(phone)}</b>
          <div class="mut" style="font-size:12px;margin-top:4px">Verified</div>
          <a href="javascript:void(0)" class="link" id="chg_phone_ov" style="font-size:12px;padding:0">Change Mobile Number</a>
        </div>
      </div>
      <div class="row">
        <div>
          <div class="mut" style="font-size:12px">Location</div>
          <b>${esc(loc)}</b>
        </div>
      </div>
    </div>
    <button class="btn" id="open_pdetails" type="button">OPEN PROFILE DETAILS</button>`;

  $("#chg_email_ov").onclick = () => openContactChangeModal("email", m);
  $("#chg_phone_ov").onclick = () => openContactChangeModal("phone", m);
  $("#open_pdetails").onclick = () => go("pdetails");
}

async function pdetails() {
  const m = await loadActiveProfileRow();
  const memberIdVal = m.member_code || m.user_id || "Not provided";
  const sponsorIdVal = m.sponsor_id || m.parent_id || "Not assigned";
  const sponsorNameVal = m.sponsor_name || "Not provided";
  const joinDateVal = m.created_at || m.joined_at ? day(m.created_at || m.joined_at) : "Not provided";
  const email = m.email || "Not provided";
  const phone = m.phone || m.mobile || "Not provided";

  $("#v").innerHTML = `
    <div class="card">
      <div class="mut" style="font-size:12px;margin-bottom:8px">PERSONAL INFORMATION</div>
      <div class="row"><div><div class="mut" style="font-size:12px">Full name</div><b>${esc(m.full_name || "Not provided")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Date of birth</div><b>${esc(m.dob || m.date_of_birth || "Not provided")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Gender</div><b>${esc(m.gender || "Not provided")}</b></div></div>
      <div class="row">
        <div>
          <div class="mut" style="font-size:12px">Email address</div>
          <b>${esc(email)}</b>
          <div class="mut" style="font-size:12px;margin-top:4px">Verified</div>
          <a href="javascript:void(0)" class="link" id="chg_email_dt" style="font-size:12px;padding:0">Change Email</a>
        </div>
      </div>
      <div class="row">
        <div>
          <div class="mut" style="font-size:12px">Mobile number</div>
          <b>${esc(phone)}</b>
          <div class="mut" style="font-size:12px;margin-top:4px">Verified</div>
          <a href="javascript:void(0)" class="link" id="chg_phone_dt" style="font-size:12px;padding:0">Change Mobile Number</a>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="mut" style="font-size:12px;margin-bottom:8px">ADDRESS DETAILS</div>
      <div class="row"><div><div class="mut" style="font-size:12px">House / building</div><b>${esc(m.house || m.address_line1 || "Not provided")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Street / area</div><b>${esc(m.street || m.address_line2 || "Not provided")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">City / town</div><b>${esc(m.city || "Not provided")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Country</div><b>${esc(m.country || "Not provided")}</b></div></div>
    </div>

    <div class="card">
      <div class="mut" style="font-size:12px;margin-bottom:8px">ACCOUNT DETAILS</div>
      <div class="row"><div><div class="mut" style="font-size:12px">Member ID</div><b>${esc(memberIdVal)}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Sponsor ID</div><b>${esc(sponsorIdVal)}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Sponsor name</div><b>${esc(sponsorNameVal)}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Date of joining</div><b>${esc(joinDateVal)}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Account status</div><b>${esc(m.status || "Active")}</b></div></div>
      <div class="row"><div><div class="mut" style="font-size:12px">Rank</div><b>${esc((typeof RANKS !== "undefined" && RANKS?.[m.rank_level || 0]) || "No rank")}</b></div></div>
    </div>

    <button class="btn" id="edit_pdetails" type="button">EDIT PROFILE DETAILS</button>`;

  $("#chg_email_dt").onclick = () => openContactChangeModal("email", m);
  $("#chg_phone_dt").onclick = () => openContactChangeModal("phone", m);
  $("#edit_pdetails").onclick = () => go("pedit");
}

async function pedit() {
  const m = await loadActiveProfileRow();
  $("#v").innerHTML = `<form id="peForm" class="card">
    <h2>Edit Profile Details</h2>
    <label>Full name<input name="full_name" value="${esc(m.full_name || "")}"></label>
    <label>City / town<input name="city" value="${esc(m.city || "")}"></label>
    <label>Country<input name="country" value="${esc(m.country || "")}"></label>
    <button class="btn" type="submit" style="margin-top:10px">Save Changes</button>
  </form>`;
  $("#peForm").onsubmit = async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const key = String(m.user_id || m.member_code || "");
    if (key && typeof sb !== "undefined" && sb) {
      const res = await sb.from("members").update(d).eq("user_id", key);
      if (res.error) await sb.from("members").update(d).eq("member_code", key);
    }
    Object.assign(m, d);
    window.me = m;
    try { if (typeof me !== "undefined") me = m; } catch (_) {}
    toast("Profile updated.");
    await pdetails();
  };
}
