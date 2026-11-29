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

function getMemberKey(row) {
  return String(row?.user_id || row?.member_code || "");
}

function setActiveMember(row) {
  if (!row) return;
  window.me = row;
  const k = getMemberKey(row);
  if (k) {
    try { sessionStorage.setItem(ID_KEY, k); } catch (_) {}
  }
}

function getSavedPage() {
  try {
    const h = String(location.hash || "").replace(/^#/, "").trim();
    if (h && PAGES[h]) return h;
    const s = String(sessionStorage.getItem(PAGE_KEY) || "").trim();
    if (s && PAGES[s]) return s;
  } catch (_) {}
  return null;
}

function savePage(p) {
  if (!p || !PAGES[p]) return;
  try {
    sessionStorage.setItem(PAGE_KEY, p);
    if (location.hash !== `#${p}`) history.replaceState(null, "", `#${p}`);
  } catch (_) {}
}

if (typeof window.go === "function" && !window.__octo7Go) {
  const _go = window.go;
  window.go = function(p, push = true) {
    if (PAGES[p]) savePage(p);
    return _go.call(this, p, push);
  };
  window.__octo7Go = true;
}

async function fetchFullMemberByKey(key) {
  if (!key || typeof sb === "undefined" || !sb) return null;
  try {
    let { data } = await sb.from("members").select("*").eq("user_id", key).maybeSingle();
    if (!data) {
      const fb = await sb.from("members").select("*").eq("member_code", key).maybeSingle();
      data = fb.data || null;
    }
    return data || null;
  } catch (_) {
    return null;
  }
}

async function fetchLinkedMembers(cur, session) {
  const uid = session?.user?.id;
  const curKey = getMemberKey(cur);
  const rootKey = String(cur?.parent_id || cur?.sponsor_id || curKey || "");
  let allRows = [];

  try {
    if (rootKey) {
      const [q1, q2, q3] = await Promise.all([
        sb.from("members").select("*").eq("user_id", rootKey),
        sb.from("members").select("*").eq("parent_id", rootKey),
        sb.from("members").select("*").eq("sponsor_id", rootKey)
      ]);
      if (q1.data?.length) allRows.push(...q1.data);
      if (q2.data?.length) allRows.push(...q2.data);
      if (q3.data?.length) allRows.push(...q3.data);
    }

    if (!allRows.length && uid) {
      const q4 = await sb.from("members").select("*").eq("auth_user_id", uid);
      if (q4.data?.length) allRows.push(...q4.data);
    }
  } catch (_) {}

  if (!allRows.length && cur) allRows.push(cur);

  const seen = new Set();
  const unique = [];
  for (const r of allRows) {
    const k = getMemberKey(r) || JSON.stringify(r);
    if (!seen.has(k)) { seen.add(k); unique.push(r); }
  }
  return unique;
}

async function openSwitchIdModal() {
  const cur = window.me || null;
  const curKey = getMemberKey(cur);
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

  const { data: sessData } = await sb.auth.getSession();
  const rows = await fetchLinkedMembers(cur, sessData?.session);

  if (!rows?.length) {
    $("#sw_sub", m).textContent = "No linked IDs found.";
    return;
  }

  rows.sort((a, b) => {
    const aChild = (a.id_type === "child" || (a.parent_id && String(a.parent_id) !== getMemberKey(a))) ? 1 : 0;
    const bChild = (b.id_type === "child" || (b.parent_id && String(b.parent_id) !== getMemberKey(b))) ? 1 : 0;
    return aChild - bChild;
  });

  $("#sw_sub", m).textContent = "Select ID:";
  $("#sw_list", m).innerHTML = rows.map(r => {
    const rk = getMemberKey(r);
    const active = rk && curKey && rk === curKey;
    const isChild = r.id_type === "child" || (r.parent_id && String(r.parent_id) !== rk);
    const tag = isChild ? "Child ID" : "Main ID";
    const label = r.member_code || r.user_id || r.full_name || "ID";
    return `<button class="btn ${active ? "gold" : "ghost"} sw-btn" data-k="${esc(rk)}" type="button" style="margin-bottom:8px;text-align:left">${esc(tag)} — ${esc(label)} ${active ? "(Active)" : ""}</button>`;
  }).join("");

  m.querySelectorAll(".sw-btn").forEach(btn => {
    btn.onclick = async () => {
      const targetKey = btn.getAttribute("data-k");
      const fallbackRow = rows.find(x => getMemberKey(x) === targetKey);
      const freshRow = (await fetchFullMemberByKey(targetKey)) || fallbackRow;
      if (!freshRow) return;
      setActiveMember(freshRow);
      m.remove();
      toast(`Switched to ${freshRow.member_code || freshRow.user_id || freshRow.full_name}.`);
      const target = getSavedPage() || (Array.isArray(hist) && hist[hist.length - 1]) || "menu";
      if (typeof go === "function") await go(target, false);
    };
  });
}
window.openSwitchIdModal = openSwitchIdModal;

async function getSavedMember(session) {
  const uid = session?.user?.id;
  if (!uid || typeof sb === "undefined" || !sb) return null;
  let savedId = "";
  try { savedId = String(sessionStorage.getItem(ID_KEY) || ""); } catch (_) {}

  if (savedId) {
    const savedRow = await fetchFullMemberByKey(savedId);
    if (savedRow) return savedRow;
  }

  const { data: rows } = await sb.from("members").select("*").eq("auth_user_id", uid);
  if (!rows?.length) return null;

  const main = rows.find(x => x.id_type !== "child") || rows[0];
  setActiveMember(main);
  return main;
}

async function boot(session) {
  if (!session) {
    if (typeof welcomeView === "function") welcomeView();
    return;
  }
  const m = await getSavedMember(session);
  if (m) setActiveMember(m);
  if (typeof loadMe === "function" && !window.__octo7Booting) {
    window.__octo7Booting = true;
    try {
      await loadMe();
      let savedId = "";
      try { savedId = String(sessionStorage.getItem(ID_KEY) || ""); } catch (_) {}
      const fresh = savedId ? (await fetchFullMemberByKey(savedId)) : m;
      if (fresh) setActiveMember(fresh);
    } finally { window.__octo7Booting = false; }
  }
  const p = getSavedPage();
  if (p && typeof go === "function") await go(p, false);
}

if (typeof sb !== "undefined" && sb && sb.auth && sb.auth.onAuthStateChange) {
  sb.auth.onAuthStateChange(ev => {
    if (ev === "SIGNED_OUT") {
      try {
        sessionStorage.removeItem(ID_KEY);
        sessionStorage.removeItem(PAGE_KEY);
      } catch (_) {}
      if (typeof welcomeView === "function") welcomeView();
    }
  });
}

const start = () => {
  if (typeof sb === "undefined" || !sb || !sb.auth) {
    if (typeof welcomeView === "function") welcomeView();
    return;
  }
  sb.auth.getSession().then(({data}) => boot(data.session)).catch(() => {
    if (typeof welcomeView === "function") welcomeView();
  });
};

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
