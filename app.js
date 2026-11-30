/* OCTO7 | app.js */
const PAGES = {
  portal: {t: "Member Portal", f: portal}, menu: {t: "Member Menu", f: menu}, dash: {t: "Dashboard", f: home},
  profile: {t: "My Profile", f: profile}, pdetails: {t: "My Profile Details", f: pdetails}, pedit: {t: "Edit Profile Details", f: pedit},
  tree: {t: "Genealogy", f: team}, team: {t: "Team Members", f: directTeamView}, newreg: {t: "New Member Registration", f: newreg},
  shop: {t: "Products & Catalog", f: shop}, orders: {t: "My Purchases / Orders", f: orders}, wallet: {t: "Wallet & Withdrawals", f: wallet},
  payouts: {t: "Payout Details", f: payouts}, coupons: {t: "My Coupons & Pins", f: coupons}, notes: {t: "Notifications", f: notes},
  password: {t: "Change Password", f: password}, soon: {t: "", f: soon}, help: {t: "Help Line & Support", f: async () => help()},
  bank: {t: "Bank Details & KYC", f: bank}, kycdocs: {t: "KYC Documents", f: kycdocs}, fa: {t: "", f: fa},
  cpd: {t: "Coupon & Pin Dashboard", f: cpd}, cpg: {t: "Generate Pin & Distribution", f: cpg}, cph: {t: "Coupon & Pin History", f: cph},
  wdm: {t: "Withdrawal Management", f: wdm}, kycr: {t: "KYC Review", f: kycr}, ords: {t: "Orders & Delivery", f: ords},
  prodm: {t: "Products", f: prodm}, bvrun: {t: "BV Matching & Expiry", f: bvrun}, pubedit: {t: "Website Pages", f: pubedit}
};

const ID_KEY = "octo7_active_member_id";
const PAGE_KEY = "octo7_last_page";

/* one single source for the active ID: the shared variable "me" (core.js).
   This replaces the old activeMe() in portal.js, which read a separate window.me copy
   and could show the wrong ID after switching or after a new login. */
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

/* switch to another ID of the same person (Main <-> Child) */
async function switchToId(code, silent) {
  const {data: m, error} = await sb.from("members").select("*").eq("user_id", code).maybeSingle();
  if (error || !m) { if (!silent) toast("Could not switch ID.", true); return false; }
  const {data: p} = await sb.from("member_profiles").select("*").eq("user_id", m.user_id).maybeSingle();
  const st = m.status !== "Active" ? String(m.status).toLowerCase() : (m.is_activated ? "active" : "pending");
  me = {...(p || {}), ...m, id: authUser ? authUser.id : m.auth_uid, member_code: m.user_id, status: st};
  sessionStorage.setItem(ID_KEY, m.user_id);
  /* clear everything that belongs to the previous ID */
  cart = {}; treeRoot = null; regPre = null; faPath = [];
  /* Founder Administration only on the founder's Main ID, never on its Child IDs */
  let adminOk = false;
  try { adminOk = (await sb.rpc("is_admin")).data === true; } catch (_) {}
  isAdmin = adminOk && m.id_type !== "child";
  hist = [];
  if (!silent) {
    toast("Switched to " + m.user_id + ".");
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

  const {data: ids, error} = await sb.rpc("my_ids");
  if (error || !ids || !ids.length) {
    $("#sw_sub", m).textContent = "No linked IDs found.";
    return;
  }
  const list = [...ids].sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0));
  $("#sw_sub", m).textContent = "Select ID:";
  $("#sw_list", m).innerHTML = list.map(r => {
    const active = r.member_code === curKey;
    const tag = r.is_main ? "Main ID" : "Child ID";
    return `<button class="btn ${active ? "gold" : "ghost"} sw-btn" data-k="${esc(r.member_code)}" type="button" style="margin-bottom:8px;text-align:left">${tag} - ${esc(r.member_code)} ${active ? "(Active)" : ""}</button>`;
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
  /* after a reload, return to the ID that was active before */
  const saved = sessionStorage.getItem(ID_KEY);
  if (saved && saved !== me.member_code) await switchToId(saved, true);
  const p = getSavedPage();
  if (p && typeof go === "function") await go(p, false);
}

sb.auth.onAuthStateChange(ev => {
  if (ev === "SIGNED_OUT") {
    sessionStorage.removeItem(ID_KEY);
    sessionStorage.removeItem(PAGE_KEY);
    if (typeof welcomeView === "function") welcomeView();
  }
});

const start = () => sb.auth.getSession().then(({data}) => boot(data.session));
const nv = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
if (nv && nv.type !== "navigate") start();
else {
  const sp = $("#splash"), im = sp ? $("img", sp) : null;
  if (sp && im) {
    sp.hidden = false;
    const run = () => {
      im.classList.add("go");
      setTimeout(() => {
        document.body.classList.add("noenter");
        if (typeof app !== "undefined" && app) app.classList.add("over");
        start();
        setTimeout(() => {
          if (typeof app !== "undefined" && app) app.classList.remove("over");
          document.body.classList.remove("noenter");
          sp.remove();
        }, 650);
      }, 3500);
    };
    im.onerror = () => { sp.remove(); start(); };
    if (im.complete && im.naturalWidth) run(); else im.onload = run;
  } else start();
}
