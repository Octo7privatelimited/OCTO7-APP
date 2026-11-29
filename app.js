/* OCTO7 | app.js - page table, ID switcher, reload state persistence, and start-up (must load last) */
const PAGES = {
  portal: {t: "Member Portal", f: portal},
  menu: {t: "Member Menu", f: menu},
  dash: {t: "Dashboard", f: home},
  profile: {t: "My Profile", f: profile},
  pdetails: {t: "My Profile Details", f: pdetails},
  pedit: {t: "Edit Profile Details", f: pedit},
  tree: {t: "Genealogy", f: team},
  team: {t: "Team Members", f: directTeamView},
  newreg: {t: "New Member Registration", f: newreg},
  shop: {t: "Products & Catalog", f: shop},
  orders: {t: "My Purchases / Orders", f: orders},
  wallet: {t: "Wallet & Withdrawals", f: wallet},
  payouts: {t: "Payout Details", f: payouts},
  coupons: {t: "My Coupons & Pins", f: coupons},
  notes: {t: "Notifications", f: notes},
  password: {t: "Change Password", f: password},
  soon: {t: "", f: soon},
  help: {t: "Help Line & Support", f: async () => help()},
  bank: {t: "Bank Details & KYC", f: bank},
  kycdocs: {t: "KYC Documents", f: kycdocs},
  fa: {t: "", f: fa},
  cpd: {t: "Coupon & Pin Dashboard", f: cpd},
  cpg: {t: "Generate Pin & Distribution", f: cpg},
  cph: {t: "Coupon & Pin History", f: cph},
  wdm: {t: "Withdrawal Management", f: wdm},
  kycr: {t: "KYC Review", f: kycr},
  ords: {t: "Orders & Delivery", f: ords},
  prodm: {t: "Products", f: prodm},
  bvrun: {t: "BV Matching & Expiry", f: bvrun},
  pubedit: {t: "Website Pages", f: pubedit}
};

const ACTIVE_ID_KEY = "octo7_active_member_id";
const LAST_PAGE_KEY = "octo7_last_page";

function getSavedPage() {
  const hashPage = String(location.hash || "").replace(/^#/, "").trim();
  if (hashPage && PAGES[hashPage]) return hashPage;
  const storPage = String(sessionStorage.getItem(LAST_PAGE_KEY) || "").trim();
  if (storPage && PAGES[storPage]) return storPage;
  return null;
}

function persistCurrentPage(page) {
  if (!page || !PAGES[page]) return;
  sessionStorage.setItem(LAST_PAGE_KEY, page);
  if (location.hash !== `#${page}`) {
    history.replaceState(null, "", `#${page}`);
  }
}

if (typeof window.go === "function" && !window.__octo7GoWrapped) {
  const _origGo = window.go;
  window.go = function(page, push = true) {
    if (PAGES[page]) persistCurrentPage(page);
    return _origGo.call(this, page, push);
  };
  window.__octo7GoWrapped = true;
}

async function resolveActiveMember(session) {
  const savedId = sessionStorage.getItem(ACTIVE_ID_KEY);
  const uid = session?.user?.id;
  if (!uid) return null;

  let { data: rows, error } = await sb
    .from("members")
    .select("*")
    .or(`auth_user_id.eq.${uid},id.eq.${savedId || uid}`);

  if (error || !rows || !rows.length) {
    const fallback = await sb.from("members").select("*").eq("auth_user_id", uid);
    rows = fallback.data || [];
  }

  if (!rows.length) return null;

  if (savedId) {
    const matched = rows.find(r => String(r.id) === String(savedId));
    if (matched) return matched;
  }

  const mainRow = rows.find(r => r.id_type !== "child") || rows[0];
  if (mainRow?.id) sessionStorage.setItem(ACTIVE_ID_KEY, mainRow.id);
  return mainRow;
}

async function openSwitchIdModal() {
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `<div class="sheet" style="text-align:left">
    <h2>Switch ID</h2>
    <p class="mut" id="sw_sub">Loading linked accounts...</p>
    <div id="sw_list"></div>
    <button class="link" id="sw_close" type="button">Cancel</button>
  </div>`;
  document.body.appendChild(m);
  $("#sw_close", m).onclick = () => m.remove();

  const mainId = me?.id_type === "child" ? (me.parent_id || me.id) : me?.id;
  const { data: rows, error } = await sb
    .from("members")
    .select("*")
    .or(`id.eq.${mainId},parent_id.eq.${mainId}`)
    .order("id_type", { ascending: false });

  if (error || !rows?.length) {
    $("#sw_sub", m).textContent = error?.message || "No linked IDs found.";
    return;
  }

  $("#sw_sub", m).textContent = "Select an ID to switch:";
  const listEl = $("#sw_list", m);

  listEl.innerHTML = rows.map(item => {
    const active = String(item.id) === String(me?.id);
    const roleLabel = item.id_type === "child" ? "Child ID" : "Main ID";
    return `<button class="btn ${active ? "gold" : "ghost"} sw-item" data-id="${esc(item.id)}" type="button" style="margin-bottom:8px;text-align:left">
      ${esc(roleLabel)} — ${esc(item.member_code || item.full_name || "ID")} ${active ? "(Active)" : ""}
    </button>`;
  }).join("");

  listEl.querySelectorAll(".sw-item").forEach(btn => {
    btn.onclick = async () => {
      const targetId = btn.getAttribute("data-id");
      const chosen = rows.find(r => String(r.id) === String(targetId));
      if (!chosen) return;
      window.me = chosen;
      me = chosen;
      sessionStorage.setItem(ACTIVE_ID_KEY, chosen.id);
      m.remove();
      toast(`Switched to ${chosen.member_code || chosen.full_name}.`);
      const curPage = getSavedPage() || (Array.isArray(hist) && hist[hist.length - 1]) || "menu";
      await go(curPage, false);
    };
  });
}

window.openSwitchIdModal = openSwitchIdModal;

async function bootSession(session) {
  if (!session) {
    welcomeView();
    return;
  }

  const activeMember = await resolveActiveMember(session);
  if (activeMember) {
    window.me = activeMember;
    me = activeMember;
  }

  if (typeof loadMe === "function" && !window.__octo7InLoadMe) {
    window.__octo7InLoadMe = true;
    try {
      await loadMe();
      if (activeMember && String(me?.id) !== String(activeMember.id)) {
        window.me = activeMember;
        me = activeMember;
      }
    } finally {
      window.__octo7InLoadMe = false;
    }
  }

  const targetPage = getSavedPage();
  if (targetPage && typeof go === "function") {
    await go(targetPage, false);
  }
}

sb.auth.onAuthStateChange(ev => {
  if (ev === "SIGNED_OUT") {
    sessionStorage.removeItem(ACTIVE_ID_KEY);
    sessionStorage.removeItem(LAST_PAGE_KEY);
    welcomeView();
  }
});

const start = () => sb.auth.getSession().then(({data}) => bootSession(data.session));

const nv = performance.getEntriesByType ? performance.getEntriesByType("navigation")[0] : null;
if (nv && nv.type !== "navigate") {
  start();
} else {
  const sp = $("#splash"), im = $("img", sp);
  if (sp && im) {
    sp.hidden = false;
    const run = () => {
      im.classList.add("go");
      setTimeout(() => {
        document.body.classList.add("noenter");
        app.classList.add("over");
        start();
        setTimeout(() => {
          app.classList.remove("over");
          document.body.classList.remove("noenter");
          sp.remove();
        }, 650);
      }, 3500);
    };
    im.onerror = () => { sp.remove(); start(); };
    if (im.complete && im.naturalWidth) run();
    else im.onload = run;
  } else {
    start();
  }
}
