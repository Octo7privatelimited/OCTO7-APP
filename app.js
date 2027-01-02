/* OCTO7 | app.js */
const PAGES = {
  portal: {t: "Member Portal", f: portal}, menu: {t: "Member Menu", f: menu}, dash: {t: "Dashboard", f: home},
  profile: {t: "My Profile", f: profile}, pdetails: {t: "My Profile Details", f: pdetails}, pedit: {t: "Edit Profile Details", f: pedit},
  tree: {t: "Genealogy", f: treePage}, team: {t: "Team Members", f: directTeamView}, newreg: {t: "Genealogy", f: newregEntry}, reg: {t: "New Member Registration", f: newreg},
  shop: {t: "Products", f: shop}, orders: {t: "My Purchases / Orders", f: orders}, wallet: {t: "Wallet & Withdrawals", f: wallet},
  payouts: {t: "Payout Details", f: payouts}, coupons: {t: "My Discount Coupons & Gift Vouchers", f: coupons}, notes: {t: "Notifications", f: notes},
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
  if (!session) {
    /* /login, and devices of Associates / Sales Executives, open at the User ID screen */
    const q = location.search;
    if (/[?&]login=member/.test(q) || (isBusiness() && !/[?&](login|sp)=/.test(q))) authView("login");
    else if (typeof welcomeView === "function") welcomeView();
    return;
  }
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

/* pictures of the app: the logo without the globe (silver ring and gold 7) and the OCTO7 lettering.
   The same logo and the same size are used on the first screen of the app and on the member Welcome page. */
const LOGO_RING = "splash.webp", LOGO_WORD = "wordmark.webp", LOGO_INTRO_W = "min(56vw, 240px)";
/* The "7" reaches out to the right of the silver ring, so the ring is not in the middle of the picture.
   The picture is measured: the ring is the silver part, its left edge plus half of its height is the ring centre.
   Result: how far (as a share of the picture width) the picture must move to the right to put the ring centre in the middle. */
const _ringShift = {};
function ringShiftOf(img) {
  const key = img.currentSrc || img.src;
  if (key in _ringShift) return _ringShift[key];
  try {
    const w = 240, h = Math.max(1, Math.round(w * img.naturalHeight / img.naturalWidth));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const silver = i => d[i + 3] > 200 && d[i] > 140 && d[i + 1] > 140 && d[i + 2] > 140 && Math.abs(d[i] - d[i + 1]) < 22 && Math.abs(d[i + 1] - d[i + 2]) < 30;
    let left = -1, top = -1, bottom = -1;
    for (let px = 0; px < w && left < 0; px++) { let n = 0; for (let py = 0; py < h; py++) if (silver((py * w + px) * 4)) n++; if (n >= 2) left = px; }
    for (let py = 0; py < h; py++) { let n = 0; for (let px = 0; px < w; px++) if (silver((py * w + px) * 4)) n++; if (n >= 2) { if (top < 0) top = py; bottom = py; } }
    if (left < 0 || top < 0) return (_ringShift[key] = 0);
    return (_ringShift[key] = (w / 2 - (left + (bottom - top) / 2)) / w);
  } catch (e) { return 0; }
}
const INTRO_NAME_SIZE = "clamp(1.8rem, 8vw, 2.6rem)";
/* the introduction (first moments after login): Welcome, logo and name are centred and large.
   Each entry is [element, {property: [value while introducing, value afterwards]}]; afterwards = the normal header layout.
   The first entry (.pt-hero) moves the whole group (logo + Welcome + name + greeting) down together: change "10dvh" to move it more or less. */
const INTRO_LAYOUT = [
  [".pt-hero", {position: ["relative", ""], top: ["10dvh", ""]}],
  [".pt-brand-row", {position: ["relative", ""], display: ["flex", ""], flexDirection: ["column", ""], alignItems: ["center", ""], justifyContent: ["center", ""], width: ["100%", ""]}],
  [".pt-left", {display: ["flex", ""], flexDirection: ["column", ""], alignItems: ["center", ""], justifyContent: ["center", ""], gap: ["20px", "10px"], width: ["100%", ""]}],
  [".plogo", {display: ["block", ""], width: [LOGO_INTRO_W, ""], height: ["auto", ""], marginLeft: ["auto", ""], marginRight: ["auto", "0"]}],
  [".pt-name-wrap", {display: ["flex", ""], flexDirection: ["column", ""], alignItems: ["center", ""], gap: ["10px", ""], width: ["100%", ""], textAlign: ["center", ""]}],
  [".wl", {fontSize: ["clamp(2.1rem, 10vw, 3.1rem)", ""], lineHeight: ["1.1", ""], textAlign: ["center", ""]}],
  ["h1.nm", {fontSize: [INTRO_NAME_SIZE, ""], lineHeight: ["1.15", ""], whiteSpace: ["nowrap", ""], textAlign: ["center", ""]}],
  [".pt-sub", {textAlign: ["center", ""]}],
  [".pt-greet", {textAlign: ["center", ""]}],
  ["#mn", {position: ["absolute", ""], top: ["0", ""], right: ["0", ""], opacity: ["0", ""]}]];
function introLayout(box, on) {
  for (const [sel, props] of INTRO_LAYOUT) {
    const el = $(sel, box);
    if (el) for (const k in props) el.style[k] = props[k][on ? 0 : 1];
  }
  /* the silver ring (not the whole picture) is put in the middle of the screen and of the text */
  const lg = $(".plogo", box);
  if (lg) {
    if (on) {
      const put = () => {
        if (box.classList.contains("settled")) return;
        const s = ringMidShift(lg);
        lg.style.translate = ((s !== null ? s : ringShiftOf(lg)) * 100).toFixed(2) + "% 0";
      };
      if (lg.complete && lg.naturalWidth) put(); else lg.addEventListener("load", put, {once: true});
    } else lg.style.translate = "";
  }
  if (on) fitIntroName(box);
}
/* the name must fit the screen width, with the same space on the left and on the right */
function fitIntroName(box) {
  const h = $("h1.nm", box);
  if (!h) return;
  h.style.fontSize = INTRO_NAME_SIZE;
  let fs = parseFloat(getComputedStyle(h).fontSize);
  const max = box.clientWidth - 32;
  while (h.scrollWidth > max && fs > 14) { fs -= 1; h.style.fontSize = fs + "px"; }
}

/* Measures the silver ring itself (left edge + diameter) and returns how far the picture must move
   (as a fraction of its own width) so the middle of the ring sits exactly in the middle of the screen.
   The 7 sticking out on the right is ignored. Returns null if it cannot measure. */
function ringMidShift(img) {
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
        if (d[(y * w + x) * 4 + 3] > 60) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxY < 0 || minX <= 1) return null;
    const cx = minX + (maxY - minY + 1) / 2;   /* middle of the ring */
    return (w / 2 - cx) / w;
  } catch (_) { return null; }
}

/* ---------- first screen (splash) ----------
   OCTO7 lettering above, silver ring in the exact middle of the screen, light green tagline under the ring.
   - the ring is a circle: its width is its height; the 7 sticking out on the right is not counted
   - the lettering is made as wide as the ring: left of the O in line with the left of the ring, right of the 7 in line with the right of the ring
   Change these three numbers to move things: */
const SPLASH_TAG_GAP = 56;      /* px between the bottom of the ring and the tagline: bigger = lower */
const SPLASH_WORD_GAP = 24;     /* smallest px between the lettering and the ring */
const SPLASH_GREEN = "#90EE90"; /* colour of the tagline */

/* where the visible part of a picture is, as shares (0..1) of its width and height.
   kind "ring": the silver part; kind "word": the bright letters */
const _visCache = {};
function logoBounds(img, kind) {
  const key = (img.currentSrc || img.src) + "|" + kind;
  if (key in _visCache) return _visCache[key];
  let res = {l: 0, r: 1, t: 0, b: 1};
  try {
    const w = 300, h = Math.max(1, Math.round(w * img.naturalHeight / img.naturalWidth));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", {willReadFrequently: true}); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    const hit = kind === "ring"
      ? i => d[i + 3] > 200 && d[i] > 140 && d[i + 1] > 140 && d[i + 2] > 140 && Math.abs(d[i] - d[i + 1]) < 22 && Math.abs(d[i + 1] - d[i + 2]) < 30
      : i => d[i + 3] > 200 && (d[i] + d[i + 1] + d[i + 2]) / 3 > 100;
    const cols = new Array(w).fill(0), rows = new Array(h).fill(0);
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) if (hit((py * w + px) * 4)) { cols[px]++; rows[py]++; }
    const first = a => a.findIndex(n => n >= 2);
    const last = a => { for (let i = a.length - 1; i >= 0; i--) if (a[i] >= 2) return i; return -1; };
    const l = first(cols), r = last(cols), t = first(rows), b = last(rows);
    if (l >= 0 && t >= 0) res = {l: l / w, r: (r + 1) / w, t: t / h, b: (b + 1) / h};
  } catch (_) {}
  return (_visCache[key] = res);
}

/* First screen when the app is opened: the OCTO7 lettering and the logo (silver ring with the gold 7) zoom in from small
   to full size, then the tagline appears under the logo, stays for a moment, then the app opens
   (Sign In screen, or the member Welcome page when already logged in). */
function runSplash(done) {
  const old = $("#splash"); if (old) old.remove();
  const ov = document.createElement("div");
  ov.id = "octoSplash";
  ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:#17171b;overflow:hidden";
  const pic = (cls, src, w) => `<img class="${cls}" src="${src}" alt="" style="position:absolute;left:0;top:0;display:block;max-width:none;height:auto;width:${w};opacity:0">`;
  ov.innerHTML = pic("sp-word", LOGO_WORD, "min(58vw, 270px)") + pic("sp-ring", LOGO_RING, LOGO_INTRO_W)
    + `<div class="tagline" style="position:absolute;left:0;right:0;top:0;text-align:center;white-space:nowrap;color:${SPLASH_GREEN};font-size:min(4.8vw,20px);font-weight:600;letter-spacing:.02em;opacity:0">Together For a Better Tomorrow</div>`;
  document.body.appendChild(ov);
  const word = ov.querySelector(".sp-word"), ring = ov.querySelector(".sp-ring"), tag = ov.querySelector(".tagline");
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

  /* put the three parts in their places, in pixels */
  function layout() {
    const VW = ov.clientWidth || window.innerWidth, VH = ov.clientHeight || window.innerHeight;
    const rw = ring.offsetWidth, rh = ring.offsetHeight;
    const rb = logoBounds(ring, "ring"), wb = logoBounds(word, "word");
    /* silver ring: exact middle of the screen, same space above and below */
    const D = (rb.b - rb.t) * rh, inX = rb.l * rw, inY = rb.t * rh;
    const ringLeft = VW / 2 - D / 2, ringTop = VH / 2 - D / 2;
    ring.style.left = (ringLeft - inX) + "px"; ring.style.top = (ringTop - inY) + "px";
    ring.style.transformOrigin = (inX + D / 2) + "px " + (inY + D / 2) + "px";
    /* lettering: the visible letters get the same width as the ring and start at the left of the ring */
    const ww = D / Math.max(wb.r - wb.l, 0.05);
    word.style.width = ww + "px";
    const wh = word.offsetHeight, midY = ((wb.t + wb.b) / 2) * wh;
    let wTop = ringTop / 2 - midY;                                   /* half way between the top of the screen and the ring */
    const over = wTop + wb.b * wh - (ringTop - SPLASH_WORD_GAP);     /* never closer to the ring than SPLASH_WORD_GAP */
    if (over > 0) wTop -= over;
    word.style.left = (ringLeft - wb.l * ww) + "px"; word.style.top = wTop + "px";
    word.style.transformOrigin = (((wb.l + wb.r) / 2) * ww) + "px " + midY + "px";
    /* tagline under the ring */
    tag.style.top = (ringTop + D + SPLASH_TAG_GAP) + "px";
  }
  /* if the pictures could not be measured: simple centred layout */
  function fallbackLayout() {
    ring.style.left = "50%"; ring.style.top = "50%"; ring.style.translate = "-50% -50%";
    word.style.left = "50%"; word.style.top = "19%"; word.style.translate = "-50% -50%";
    tag.style.top = "68%";
  }

  Promise.race([Promise.all([ready(word), ready(ring)]), sleep(2500)]).then(async () => {
    try {
      if (!ring.naturalWidth || !word.naturalWidth) throw new Error("pictures not loaded");
      layout();
    } catch (_) { fallbackLayout(); }
    const ease = "cubic-bezier(.22,1,.36,1)", kf = [{transform: "scale(.3)", opacity: 0}, {transform: "scale(1)", opacity: 1}];
    try {
      word.animate(kf, {duration: 1000, easing: ease, fill: "forwards"});
      ring.animate(kf, {duration: 1000, easing: ease, fill: "forwards"});
      await tag.animate([{transform: "scale(.8)", opacity: 0}, {transform: "scale(1)", opacity: 1}], {duration: 1000, easing: ease, fill: "forwards"}).finished;
    } catch (_) { word.style.opacity = ring.style.opacity = tag.style.opacity = 1; }
    await sleep(2000);   /* same total time on screen as before */
    finish();
  });
}


/* member Welcome page (portal): the logo and the name zoom in, then glide up into the header.
   portal() in portal.js calls this once per login; markSettled() tells portal() that it is done. */
function playPortalIntro(box, home, markSettled) {
  const logo = box && $(".plogo", box), nameWrap = box && $(".pt-name-wrap", box);
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!box || !logo || !nameWrap || reduced) {
    if (box) { box.classList.remove("entering"); box.classList.add("settled"); }
    markSettled();
    fitPortalName(box);
    startTileSlider($(".ht-wrap", home));
    return;
  }
  introLayout(box, true);
  home.style.display = "none";   /* the rank box and tiles appear after the logo has moved to its place */
  /* zoom in: the logo first, then Welcome and the name, from small to full size */
  const ease = "cubic-bezier(.22,1,.36,1)";
  try {
    logo.animate([{transform: "scale(.3)", opacity: 0}, {transform: "scale(1)", opacity: 1}], {duration: 1000, easing: ease, fill: "backwards"});
    nameWrap.animate([{transform: "scale(.8)", opacity: 0}, {transform: "scale(1)", opacity: 1}], {duration: 1000, easing: ease, fill: "backwards"});
  } catch (_) {}

  setTimeout(() => {
    if (!document.body.contains(box)) return;
    box.classList.remove("entering");

    // FIRST: where the centred welcome sits now
    const logoFirst = logo.getBoundingClientRect(), nameFirst = nameWrap.getBoundingClientRect();
    const hEl = $("h1.nm", box), hFirst = hEl.getBoundingClientRect();
    const wl = $(".wl", box);
    if (wl) { wl.style.opacity = "0"; wl.style.maxHeight = "0"; wl.style.marginBottom = "0"; }

    // LAST: leave the introduction layout and switch to the header layout
    introLayout(box, false);
    box.classList.add("settled");
    fitPortalName(box);
    markSettled();
    const logoLast = logo.getBoundingClientRect(), nameLast = nameWrap.getBoundingClientRect();
    const dxL = (logoFirst.left + logoFirst.width / 2) - (logoLast.left + logoLast.width / 2);
    const dyL = (logoFirst.top + logoFirst.height / 2) - (logoLast.top + logoLast.height / 2);
    const sc = logoLast.width ? logoFirst.width / logoLast.width : 1;
    const hLast = hEl.getBoundingClientRect();
    const sN = hLast.width ? hFirst.width / hLast.width : 1;
    const ox = hLast.left - nameLast.left, oy = hLast.top - nameLast.top;
    const dxN = hFirst.left - nameLast.left - sN * ox, dyN = hFirst.top - nameLast.top - sN * oy;

    // INVERT: hold the logo and name at the old spot
    logo.style.transition = "none"; nameWrap.style.transition = "none";
    logo.style.transformOrigin = "center center"; nameWrap.style.transformOrigin = "top left";
    logo.style.transform = `translate3d(${dxL}px, ${dyL}px, 0) scale(${sc})`;
    nameWrap.style.transform = `translate3d(${dxN}px, ${dyN}px, 0) scale(${sN})`;

    home.style.display = "";
    startTileSlider($(".ht-wrap", home));
    try { home.animate([{opacity: 0, transform: "translateY(14px)"}, {opacity: 1, transform: "none"}], {duration: 700, delay: 700, easing: "ease", fill: "backwards"}); } catch (_) {}
    // PLAY: glide into the header (the Menu button fades in)
    const mn = $("#mn", box);
    try { if (mn) mn.animate([{opacity: 0}, {opacity: 1}], {duration: 600, delay: 500, easing: "ease", fill: "backwards"}); } catch (_) {}
    requestAnimationFrame(() => requestAnimationFrame(() => {
      box.classList.add("animating");
      logo.style.transition = "transform 1.15s cubic-bezier(.22,1,.36,1)";
      nameWrap.style.transition = "transform 1.15s cubic-bezier(.22,1,.36,1)";
      logo.style.transform = "translate3d(0, 0, 0) scale(1)";
      nameWrap.style.transform = "translate3d(0, 0, 0) scale(1)";
      setTimeout(() => {
        box.classList.remove("animating");
        [logo, nameWrap].forEach(el => { el.style.transition = ""; el.style.transform = ""; el.style.transformOrigin = ""; });
      }, 1200);
    }));
  }, 2700);
}

if (nv && nv.type !== "navigate") start();
else runSplash(start);
