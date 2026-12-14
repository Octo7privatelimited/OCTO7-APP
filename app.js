/* OCTO7 | app.js */
const PAGES = {
  portal: {t: "Member Portal", f: portal}, menu: {t: "Member Menu", f: menu}, dash: {t: "Dashboard", f: home},
  profile: {t: "My Profile", f: profile}, pdetails: {t: "My Profile Details", f: pdetails}, pedit: {t: "Edit Profile Details", f: pedit},
  tree: {t: "Genealogy", f: treePage}, team: {t: "Team Members", f: directTeamView}, newreg: {t: "Genealogy", f: newregEntry}, reg: {t: "New Member Registration", f: newreg},
  shop: {t: "Products", f: shop}, orders: {t: "My Purchases / Orders", f: orders}, wallet: {t: "Wallet & Withdrawals", f: wallet},
  payouts: {t: "Payout Details", f: payouts}, coupons: {t: "My Coupons & Pins", f: coupons}, notes: {t: "Notifications", f: notes},
  password: {t: "Change Password", f: password}, soon: {t: "", f: soon}, help: {t: "Help Line & Support", f: async () => help()},
  bank: {t: "Bank Details & KYC", f: bank}, kycdocs: {t: "KYC Documents", f: kycdocs}, fa: {t: "", f: fa},
  cpd: {t: "Coupon & Pin Dashboard", f: cpd}, cpg: {t: "Generate Pin & Distribution", f: cpg}, cph: {t: "Coupon & Pin History", f: cph},
  wdm: {t: "Withdrawal Management", f: wdm}, kycr: {t: "KYC Review", f: kycr}, ords: {t: "Orders & Delivery", f: ords},
  prodm: {t: "Products", f: prodm}, catm: {t: "Category Tiles", f: catm}, bvrun: {t: "BV Matching & Expiry", f: bvrun}, pubedit: {t: "Website Pages", f: pubedit},
  hrnew: {t: "Add New Staff", f: hrnew}, hrlist: {t: "Staff List", f: hrlist},
  poolfund: {t: "Pool & Lifestyle Fund", f: poolfund}, lfclaims: {t: "Lifestyle Fund Claims", f: lfclaims},
  ranks: {t: "Ranks & Rewards", f: ranksPage}, announce: {t: "Announcements", f: notes},
  syssettings: {t: "Settings & Rules", f: syssettings}, notifysend: {t: "Send Notification", f: notifysend}, tdschallan: {t: "Record TDS Challan", f: tdschallan},
  loginlog: {t: "Login History", f: loginlog}, auditlog: {t: "Audit Log", f: auditlog}, gstsales: {t: "GST Sales Report", f: gstsales}, tdsdeposit: {t: "TDS Deposit Report", f: tdsdeposit},
  taxsales: {t: "Sales & Invoices Report", f: taxsales}, taxcomm: {t: "Commission Earned Report", f: taxcomm}, taxpay: {t: "Payouts Report", f: taxpay}, taxtds: {t: "TDS Summary Report", f: taxtds},
  auditliab: {t: "Wallet Liability Snapshot", f: auditliab}, auditsum: {t: "Period Financial Summary", f: auditsum}
};

const ID_KEY = "octo7_active_member_id";
const PAGE_KEY = "octo7_last_page";

/* Home page logo styles: the silver ring is moved to the exact middle of the screen by centerHome() below;
   Welcome, the name and "Have a nice day" sit together under the ring. */
(function () {
  const s = document.createElement("style");
  s.textContent = `
    .pt:not(.settled) .pt-left{position:relative}
    .pt:not(.settled) .plogo{translate:var(--rx,0px) var(--ry,0px)}
    .pt:not(.settled) .plogo:not([data-rc]){visibility:hidden}
    .pt:not(.settled) .pt-name-wrap{position:absolute;top:100%;left:50%;width:max-content;max-width:92vw;margin-top:0;translate:-50% var(--ty,0px);text-align:center}
    .pt:not(.settled) .pt-name-wrap h1.nm{white-space:normal}
    .pt:not(.settled) .pt-name-wrap .note{margin-top:14px;text-align:center;animation:none;opacity:1}
  `;
  document.head.appendChild(s);
})();

/* the page to open at start: the link hash first, then the last page of this session.
   go() in portal.js saves the page and the hash. */
function getSavedPage() {
  const h = String(location.hash || "").replace(/^#/, "").trim();
  if (h && PAGES[h]) return h;
  const s = String(sessionStorage.getItem(PAGE_KEY) || "").trim();
  if (s && PAGES[s]) return s;
  return null;
}

/* ---------- ID names: Main ID / Left Child ID / Right Child ID / Staff ID ---------- */
function idKind(m) {
  if (m && m.id_type === "staff") return "Staff ID";
  if (!m || m.id_type !== "child") return "Main ID";
  const s = String(m.position || m.side || m.child_side || "").toUpperCase();
  if (s.startsWith("L")) return "Left Child ID";
  if (s.startsWith("R")) return "Right Child ID";
  return "Child ID";
}
const kindRank = m => { const k = idKind(m); return k === "Main ID" ? 0 : k === "Left Child ID" ? 1 : k === "Right Child ID" ? 2 : 3; };

/* all IDs that belong to the same person */
async function myIdRows() {
  const cur = activeMe();
  const {data: {user}} = await sb.auth.getUser();
  const main = cur.id_type === "child" ? (cur.main_id || cur.user_id) : cur.user_id;
  const parts = [];
  if (user) parts.push(`auth_uid.eq.${user.id}`);
  if (main) { parts.push(`user_id.eq.${main}`); parts.push(`main_id.eq.${main}`); }
  let rows = [];
  if (parts.length) {
    const {data} = await sb.from("members").select("*").or(parts.join(","));
    rows = data || [];
  }
  if (!rows.length && cur && cur.user_id) rows = [cur];
  const seen = new Set(), out = [];
  for (const r of rows) { if (r.user_id && !seen.has(r.user_id)) { seen.add(r.user_id); out.push(r); } }
  out.sort((a, b) => kindRank(a) - kindRank(b));
  return out;
}

/* switch to another ID of the same person */
async function switchToId(code, silent) {
  const {data: m, error} = await sb.from("members").select("*").eq("user_id", code).maybeSingle();
  if (error || !m) { if (!silent) toast("Could not switch ID.", true); return false; }
  const {data: p} = await sb.from("member_profiles").select("*").eq("user_id", m.user_id).maybeSingle();
  const st = m.status !== "Active" ? String(m.status).toLowerCase() : (m.is_activated ? "active" : "pending");
  me = {...(p || {}), ...m, id: authUser ? authUser.id : m.auth_uid, member_code: m.user_id, status: st};
  sessionStorage.setItem(ID_KEY, m.user_id);
  cart = {}; treeRoot = null; regPre = null; faPath = [];
  let adminOk = false;
  try { adminOk = (await sb.rpc("is_admin")).data === true; } catch (_) {}
  isAdmin = adminOk && m.id_type !== "child";
  hist = [];
  if (!silent) {
    toast("Switched to " + idKind(m) + " " + m.user_id + ".");
    go("portal", false);
  }
  return true;
}

async function openSwitchIdModal() {
  const cur = activeMe();
  const curKey = String(cur.member_code || cur.user_id || "");
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet" style="text-align:left">
    <h2>Switch ID</h2>
    <p class="mut" id="sw_sub">Loading...</p>
    <div id="sw_list"></div>
    <button class="link" id="sw_close" type="button">Cancel</button>
  </div>`;
  document.body.appendChild(m);
  $("#sw_close", m).onclick = () => m.remove();

  const rows = await myIdRows();
  if (!rows.length) { $("#sw_sub", m).textContent = "No linked IDs found."; return; }

  $("#sw_sub", m).innerHTML = `You are on: <b style="color:#fff">${esc(idKind(cur))} - ${esc(curKey)}</b>`;
  $("#sw_list", m).innerHTML = rows.map(r => {
    const active = r.user_id === curKey;
    return `<button class="btn white sw-btn" data-k="${esc(r.user_id)}" type="button" style="display:flex;justify-content:space-between;align-items:center;text-align:left;margin-bottom:10px;${active ? "box-shadow:0 0 0 3px #7ddc9a;" : ""}">
      <span>${esc(idKind(r))}<br><b>${esc(r.user_id)}</b></span>
      ${active ? '<span style="color:#1a7f3c;font-weight:700">&#10003; Current</span>' : ""}</button>`;
  }).join("");

  m.querySelectorAll(".sw-btn").forEach(btn => {
    btn.onclick = async () => {
      const key = btn.getAttribute("data-k");
      if (key === curKey) { m.remove(); return; }
      btn.disabled = true;
      const ok = await switchToId(key, false);
      if (ok) m.remove(); else btn.disabled = false;
    };
  });
}
window.openSwitchIdModal = openSwitchIdModal;

async function boot(session) {
  if (!session) { if (typeof welcomeView === "function") welcomeView(); return; }
  if (!window.__octo7Booting) {
    window.__octo7Booting = true;
    try { await loadMe(); } finally { window.__octo7Booting = false; }
  }
  if (!me || !authUser) return;
  const saved = sessionStorage.getItem(ID_KEY);
  if (!staffInfo && saved && saved !== me.member_code) await switchToId(saved, true);
  const p = getSavedPage();
  if (p && typeof go === "function") await go(p, false);
}

sb.auth.onAuthStateChange(ev => {
  if (ev === "SIGNED_OUT") {
    staffInfo = null;
    sessionStorage.removeItem(ID_KEY);
    sessionStorage.removeItem(PAGE_KEY);
    if (typeof welcomeView === "function") welcomeView();
  }
});

const start = () => sb.auth.getSession().then(({data}) => boot(data.session));
const nv = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;

/* Measures the silver ring itself in the logo picture. A pixel counts as logo when it is visible
   (not transparent) and bright, so a dark picture background is ignored too.
   Returns (all as fractions of the picture width / height):
   cx = middle of the ring sideways (the 7 sticking out on the right is ignored), cy = middle of the ring up-down,
   top / bottom = where the ring starts and ends, mid = same as cy,
   shift = how far the picture must move sideways (fraction of its width) to put the ring in the middle.
   Returns null if it cannot measure. */
function ringMetrics(img) {
  try {
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    if (!w0 || !h0) return null;
    const k = Math.min(1, 400 / w0), w = Math.round(w0 * k), h = Math.round(h0 * k);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 60 && Math.max(d[i], d[i + 1], d[i + 2]) > 70) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxY < 0) return null;
    const dia = maxY - minY + 1;
    const cx = (minX + dia / 2) / w;
    const cy = (minY + maxY + 1) / 2 / h;
    return {
      cx,
      cy,
      shift: 0.5 - cx,
      top: minY / h,
      bottom: (maxY + 1) / h,
      mid: cy
    };
  } catch (_) { return null; }
}

function ringMidShift(img) {
  const m = ringMetrics(img);
  return m ? m.shift : null;
}

/* Sign-in welcome screen: puts the silver ring in the exact middle (sideways) */
function fixRingImg(img) {
  if (!img || img.dataset.rc) return;
  const run = () => {
    if (img.dataset.rc) return;
    const s = ringMidShift(img);
    if (s === null) return;
    img.dataset.rc = "1";
    img.style.transform = `translateX(${(s * 100).toFixed(2)}%)`;
  };
  if (img.complete && img.naturalWidth) run();
  else img.addEventListener("load", run, {once: true});
}

/* ---------- Home page (Member Portal): ring exactly in the middle of the screen ----------
   RING_Y_OFFSET: + moves the ring down, - moves it up (in px). 0 = exact middle of the screen.
   TEXT_GAP: space between the ring and "Welcome" (in px). */
const RING_Y_OFFSET = 0;
const TEXT_GAP = 26;

/* position of an element in the page, ignoring transforms and translate */
function layoutPos(el) {
  let x = 0, y = 0, n = el;
  while (n) { x += n.offsetLeft || 0; y += n.offsetTop || 0; n = n.offsetParent; }
  return [x, y];
}

let homeBusy = false;
async function centerHome() {
  const img = document.querySelector(".pt:not(.settled) .plogo");
  if (!img || homeBusy) return;
  const pt = img.closest(".pt");
  homeBusy = true;
  try {
    if (!(img.complete && img.naturalWidth)) {
      await new Promise(r => {
        img.addEventListener("load", r, {once: true});
        img.addEventListener("error", r, {once: true});
        setTimeout(r, 1500);
      });
    }
    const wrap = pt.querySelector(".pt-name-wrap");
    const note = pt.querySelector(".note");
    /* "Have a nice day" goes together with Welcome and the name */
    if (wrap && note && !wrap.contains(note)) wrap.appendChild(note);

    const nw = img.naturalWidth, nh = img.naturalHeight;
    const m = ringMetrics(img) || {cx: nw && nh ? (nh / 2) / nw : 0.5, cy: 0.5, top: 0, bottom: 1};
    const ew = img.offsetWidth, eh = img.offsetHeight;
    let dw = ew, dh = eh, ox = 0, oy = 0;
    if (nw && nh) {
      const s = Math.min(ew / nw, eh / nh);
      dw = nw * s; dh = nh * s; ox = (ew - dw) / 2; oy = (eh - dh) / 2;
    }
    const sx = window.scrollX || 0, sy = window.scrollY || 0;
    const [lx, ly] = layoutPos(img);
    const X = lx - sx + ox + m.cx * dw;
    const Y = ly - sy + oy + m.cy * dh;
    const dx = window.innerWidth / 2 - X;
    const dy = window.innerHeight / 2 + RING_Y_OFFSET - Y;
    img.style.setProperty("--rx", dx.toFixed(1) + "px");
    img.style.setProperty("--ry", dy.toFixed(1) + "px");

    if (wrap) {
      const ringBottom = ly - sy + oy + m.bottom * dh + dy;
      const wy = layoutPos(wrap)[1] - sy;
      wrap.style.setProperty("--ty", (ringBottom + TEXT_GAP - wy).toFixed(1) + "px");
    }
  } catch (_) {}
  finally {
    img.dataset.rc = "1";
    homeBusy = false;
  }
}

let rcFrame = 0;
new MutationObserver(() => {
  document.querySelectorAll(".w2 .wmid img").forEach(fixRingImg);
  if (document.querySelector(".pt:not(.settled) .plogo:not([data-rc])")) {
    cancelAnimationFrame(rcFrame);
    rcFrame = requestAnimationFrame(centerHome);
  }
}).observe(document.body, {childList: true, subtree: true});

window.addEventListener("orientationchange", () => {
  setTimeout(() => { if (document.querySelector(".pt:not(.settled) .plogo")) centerHome(); }, 400);
});

/* First screen when the app is opened: the OCTO7 lettering and the logo (silver ring with the gold 7) zoom in from small
   to full size, then the green tagline appears under the logo, stays for a moment, then the app opens
   (Sign In screen, or the member Welcome page when already logged in).
   The silver ring is in the exact middle of the screen; OCTO7 above and the tagline below are the same distance from the ring. */
function runSplash(done) {
  const old = $("#splash"); if (old) old.remove();
  const ov = document.createElement("div");
  ov.id = "octoSplash";
  ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:#17171b;overflow:hidden";
  const slot = (top, w, src, alt) => `<div style="position:absolute;left:0;right:0;top:${top};display:flex;justify-content:center;transform:translateY(-50%)"><img src="${src}" alt="${alt}" style="display:block;width:${w};height:auto;opacity:0"></div>`;
  const tagline = '<div class="tagline" style="position:absolute;left:0;right:0;top:75%;text-align:center;white-space:nowrap;color:#2EC460;font-size:min(4.8vw,20px);font-weight:600;letter-spacing:.02em;opacity:0">Together For a Better Tomorrow</div>';
  ov.innerHTML = slot("19%", "min(58vw, 270px)", LOGO_WORD, "OCTO7") + slot("50%", LOGO_INTRO_W, LOGO_RING, "") + tagline;
  document.body.appendChild(ov);
  const [word, ring] = [...ov.querySelectorAll("img")];
  const tag = ov.querySelector(".tagline");
  let opened = false;
  const open = () => { if (!opened) { opened = true; done(); } };
  const finish = () => {
    open();
    try { ov.animate([{opacity: 1}, {opacity: 0}], {duration: 550, easing: "ease", fill: "forwards"}).finished.then(() => ov.remove(), () => ov.remove()); }
    catch (_) { ov.remove(); }
  };
  setTimeout(finish, 7000);   /* never stay stuck on this screen */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ready = img => new Promise(res => { if (img.complete) return res(); img.onload = img.onerror = () => res(); });
  Promise.race([Promise.all([ready(word), ready(ring)]), sleep(2500)]).then(async () => {
    /* silver ring exactly in the middle of the screen: equal space to left, right, top and bottom */
    let m = null;
    try {
      m = ringMetrics(ring);
      const sx = m ? m.shift * 100 : ringShiftOf(ring) * 100;
      const sy = m ? (0.5 - m.mid) * 100 : 0;
      ring.style.translate = sx.toFixed(2) + "% " + sy.toFixed(2) + "%";
    } catch (_) {}
    /* OCTO7 above and the tagline below: the same distance from the ring */
    try {
      const H = ov.clientHeight || window.innerHeight;
      const G = Math.max(44, Math.min(90, Math.round(H * 0.09)));
      const rr = ring.getBoundingClientRect();
      const ringTop = rr.top + (m ? m.top : 0) * rr.height;
      const ringBot = rr.top + (m ? m.bottom : 1) * rr.height;
      const wr = word.getBoundingClientRect();
      word.parentElement.style.top = (ringTop - G - wr.height / 2) + "px";
      tag.style.top = (ringBot + G) + "px";
    } catch (_) {}
    const ease = "cubic-bezier(.22,1,.36,1)", kf = [{transform: "scale(.3)", opacity: 0}, {transform: "scale(1)", opacity: 1}];
    try {
      word.animate(kf, {duration: 1000, easing: ease, fill: "forwards"});
      ring.animate(kf, {duration: 1000, delay: 250, easing: ease, fill: "forwards"});
      await tag.animate([{transform: "scale(.8)", opacity: 0}, {transform: "scale(1)", opacity: 1}], {duration: 900, delay: 900, easing: ease, fill: "forwards"}).finished;
    } catch (_) { word.style.opacity = ring.style.opacity = tag.style.opacity = 1; }
    await sleep(1200);
    finish();
  });
}
if (nv && nv.type !== "navigate") start();
else runSplash(start);
