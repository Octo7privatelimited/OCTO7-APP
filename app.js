/* OCTO7 | app.js */
const PAGES = {
  portal: {t: "Member Portal", f: portal}, menu: {t: "Member Menu", f: menu}, dash: {t: "Dashboard", f: home},
  profile: {t: "My Profile", f: profile}, pdetails: {t: "My Profile Details", f: pdetails}, pedit: {t: "Edit Profile Details", f: pedit},
  tree: {t: "Genealogy", f: treePage}, team: {t: "Team Members", f: directTeamView}, newreg: {t: "Genealogy", f: newregEntry}, reg: {t: "New Member Registration", f: newreg},
  shop: {t: "Products & Catalog", f: shop}, orders: {t: "My Purchases / Orders", f: orders}, wallet: {t: "Wallet & Withdrawals", f: wallet},
  payouts: {t: "Payout Details", f: payouts}, coupons: {t: "My Coupons & Pins", f: coupons}, notes: {t: "Notifications", f: notes},
  password: {t: "Change Password", f: password}, soon: {t: "", f: soon}, help: {t: "Help Line & Support", f: async () => help()},
  bank: {t: "Bank Details & KYC", f: bank}, kycdocs: {t: "KYC Documents", f: kycdocs}, fa: {t: "", f: fa},
  cpd: {t: "Coupon & Pin Dashboard", f: cpd}, cpg: {t: "Generate Pin & Distribution", f: cpg}, cph: {t: "Coupon & Pin History", f: cph},
  wdm: {t: "Withdrawal Management", f: wdm}, kycr: {t: "KYC Review", f: kycr}, ords: {t: "Orders & Delivery", f: ords},
  prodm: {t: "Products", f: prodm}, bvrun: {t: "BV Matching & Expiry", f: bvrun}, pubedit: {t: "Website Pages", f: pubedit},
  hrnew: {t: "Add New Staff", f: hrnew}, hrlist: {t: "Staff List", f: hrlist},
  poolfund: {t: "Pool & Lifestyle Fund", f: poolfund}, lfclaims: {t: "Lifestyle Fund Claims", f: lfclaims},
  ranks: {t: "Ranks & Rewards", f: ranksPage}, announce: {t: "Announcements", f: notes},
  taxsales: {t: "Sales & Invoices Report", f: taxsales}, taxcomm: {t: "Commission Earned Report", f: taxcomm}, taxpay: {t: "Payouts Report", f: taxpay}, taxtds: {t: "TDS Summary Report", f: taxtds},
  auditliab: {t: "Wallet Liability Snapshot", f: auditliab}, auditsum: {t: "Period Financial Summary", f: auditsum}
};

const ID_KEY = "octo7_active_member_id";
const PAGE_KEY = "octo7_last_page";

/* one single source for the active ID: the shared variable "me" (core.js) */
activeMe = function () { return (typeof me !== "undefined" && me) ? me : {}; };

function getSavedPage() {
  const h = String(location.hash || "").replace(/^#/, "").trim();
  if (h && PAGES[h]) return h;
  const s = String(sessionStorage.getItem(PAGE_KEY) || "").trim();
  if (s && PAGES[s]) return s;
  return null;
}

function savePage(p) {
  if (!p || !PAGES[p]) return;
  sessionStorage.setItem(PAGE_KEY, p);
  if (location.hash !== `#${p}`) history.replaceState(null, "", `#${p}`);
}

if (typeof window.go === "function" && !window.__octo7Go) {
  const _go = window.go;
  window.go = function (p, push = true) {
    if (PAGES[p]) savePage(p);
    return _go.call(this, p, push);
  };
  window.__octo7Go = true;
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

/* a small pill on every page that shows which ID you are on */
function idPill() {
  if (!me || !me.user_id || !app) return;
  const label = idKind(me);
  const bar = app.querySelector(".tb");
  if (bar) {
    let p = $("#idpill");
    if (!p) {
      p = document.createElement("span");
      p.id = "idpill";
      p.style.cssText = "background:#fff;color:#17171b;border-radius:99px;padding:3px 10px;font-size:.72rem;font-weight:700;white-space:nowrap;flex-shrink:0";
      bar.appendChild(p);
    }
    const t = label + " - " + me.user_id;
    if (p.textContent !== t) p.textContent = t;
  }
  /* Member Portal header: only the member's name and, below it, the User ID */
  const oldSub = app.querySelector(".pt-sub:not(#ptid)");
  if (oldSub) oldSub.remove();
  const nm = app.querySelector(".pt-name-wrap h1.nm");
  if (nm) {
    let idEl = $("#ptid");
    if (!idEl) {
      idEl = document.createElement("span");
      idEl.id = "ptid";
      idEl.className = "pt-sub";
      idEl.style.cssText = "margin-top:3px;margin-bottom:0;font-weight:600;letter-spacing:.02em";
      nm.after(idEl);
    }
    if (idEl.textContent !== me.user_id) idEl.textContent = me.user_id;
  }
}
new MutationObserver(idPill).observe(app, {childList: true, subtree: true});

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

/* First screen when the app is opened: the OCTO7 lettering and the logo (silver ring with the gold 7) zoom in from small
   to full size, stay for a moment, then the app opens (Sign In screen, or the member Welcome page when already logged in). */
function runSplash(done) {
  const old = $("#splash"); if (old) old.remove();
  const ov = document.createElement("div");
  ov.id = "octoSplash";
  ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:#17171b;overflow:hidden";
  const slot = (top, w, src, alt) => `<div style="position:absolute;left:0;right:0;top:${top};display:flex;justify-content:center;transform:translateY(-50%)"><img src="${src}" alt="${alt}" style="display:block;width:${w};height:auto;opacity:0"></div>`;
  ov.innerHTML = slot("19%", "min(58vw, 270px)", LOGO_WORD, "OCTO7") + slot("57%", LOGO_INTRO_W, LOGO_RING, "");
  document.body.appendChild(ov);
  const [word, ring] = [...ov.querySelectorAll("img")];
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
    try { ring.style.translate = (ringShiftOf(ring) * 100).toFixed(2) + "% 0"; } catch (_) {}
    const ease = "cubic-bezier(.22,1,.36,1)", kf = [{transform: "scale(.3)", opacity: 0}, {transform: "scale(1)", opacity: 1}];
    try {
      word.animate(kf, {duration: 1000, easing: ease, fill: "forwards"});
      await ring.animate(kf, {duration: 1000, delay: 250, easing: ease, fill: "forwards"}).finished;
    } catch (_) { word.style.opacity = ring.style.opacity = 1; }
    await sleep(1200);
    finish();
  });
}
if (nv && nv.type !== "navigate") start();
else runSplash(start);
