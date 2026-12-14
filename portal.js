/* OCTO7 | portal.js - navigation, menu, home, dashboard, small pages */
const NAV = [["portal", "Home"], ["shop", "Shop"], ["wallet", "Wallet"], ["profile", "Profile"]];
/* staff see no member menu: only their tiles and Logout */
const NAV_STAFF = [["fa", "Home"], ["logout", "Logout"]];
const MENU = [["grid", "Home", "portal"], ["shield", "Founder Administration", "fa", 1], ["grid", "Dashboard", "dash"], ["user", "My Profile", "profile"],
  ["share", "Genealogy", "tree"], ["userplus", "New Member Registration", "newreg"], ["package", "Products", "shop"], ["cart", "My Purchases / Orders", "orders"],
  ["wallet", "Wallet & Withdrawals", "wallet"], ["bank", "Bank Details & KYC", "bank"], ["ticket", "My Coupons & Pins", "coupons"], ["users", "Team Members", "team"],
  ["repeat", "Switch ID", "switchid"],
  ["headset", "Help Line & Support", "help"], ["bell", "Notifications", "notes"], ["key", "Change Password", "password"], ["logout", "Logout", "logout"]];
const HIDE = ["Home", "My Profile", "Products", "Wallet & Withdrawals"];

function activeMe() {
  if (typeof window !== "undefined" && window.me) return window.me;
  if (typeof me !== "undefined" && me) return me;
  return {};
}

function go(p, push = true) {
  if (push && page !== p) hist.push(page);
  page = p;
  try {
    sessionStorage.setItem("octo7_last_page", p);
    if (location.hash !== `#${p}`) history.replaceState(null, "", `#${p}`);
  } catch (_) {}
  render();
  window.scrollTo(0, 0);
}
function faTitle() { let l = FA, t = "Founder Administration"; for (const i of faPath) { t = l[i][0]; l = l[i][1]; } return t; }
function render() {
  /* page guard for staff: a page that is not one of his tiles opens the tile list instead, even from a direct link */
  if (staffInfo) { if (!staffCanOpen(page)) { page = "fa"; faPath = []; } staffRecheck(); }
  applyTheme(page);
  const P = PAGES[page], T = page === "fa" ? faTitle() : page === "soon" ? soonT : (P?.t || "");
  const topBar = page === "portal" ? "" : `<div class="tb"><button class="bk" id="bk" aria-label="Back">←</button><b>${esc(T)}</b></div>`;
  app.innerHTML = `${topBar}
  <main id="v"><p class="mut">Loading…</p></main>
  <nav>${(staffInfo ? NAV_STAFF : NAV).map(([k, l]) => `<button data-p="${k}" class="${k === page ? "on" : ""}">${l}</button>`).join("")}</nav>`;
  fitBarTitle();
  if ($("#bk")) $("#bk").onclick = () => { if (page === "fa" && faPath.length) { faPath.pop(); render(); } else go(hist.pop() || (staffInfo ? "fa" : "portal"), false); };
  app.querySelectorAll("nav button").forEach(b => b.onclick = () => {
    if (staffInfo) { if (b.dataset.p === "logout") return logout(); hist = []; faPath = []; return go("fa", false); }
    hist = b.dataset.p === "portal" ? [] : ["portal"]; go(b.dataset.p, false);
  });
  if (!P || typeof P.f !== "function") {
    $("#v").innerHTML = `<div class="card"><p class="mut">Page not found (${esc(page)}).</p></div>`;
    return;
  }
  Promise.resolve().then(() => P.f()).catch(e => {
    console.error(e);
    toast(e?.message || "Could not load page.", true);
  });
}

/* ---------- colour themes of the pages opened from the home tiles ---------- */
const PAGE_THEME = {ranks: "charcoal", shop: "light", announce: "charcoal"};
const THEME_BAR = {blue: "#082350", light: "#ffffff", green: "#055640", charcoal: "#1c1d21"};
const THEME_PAGE = {blue: "#0a2a5e", light: "#ffffff", green: "#066b4d", charcoal: "#232428"};
const THEME_CSS = `
body[data-theme="blue"]{--tbg:#0a2a5e;--tbar:#082350;--tcard:rgba(255,255,255,.09);--tline:rgba(255,255,255,.18);--tfg:#fff;--tmut:rgba(255,255,255,.74);--tinput:rgba(255,255,255,.1)}
body[data-theme="light"]{--tbg:#ffffff;--tbar:#ffffff;--tcard:#F8F9FA;--tline:#e2e5e9;--tfg:#1b1e23;--tmut:#5b6470;--tinput:#f1f3f5}
body[data-theme="charcoal"]{--tbg:#232428;--tbar:#1c1d21;--tcard:#2c2d33;--tline:rgba(255,255,255,.14);--tfg:#fff;--tmut:rgba(255,255,255,.72);--tinput:rgba(255,255,255,.1)}
body[data-theme="charcoal"] .tb b:not(#idpill){color:#E3CD8B !important}
body[data-theme="charcoal"] #v h2{color:#E3CD8B !important}
html,body{overflow-x:hidden}
body[data-theme="green"]{--tbg:#066b4d;--tbar:#055640;--tcard:rgba(255,255,255,.1);--tline:rgba(255,255,255,.2);--tfg:#fff;--tmut:rgba(255,255,255,.78);--tinput:rgba(255,255,255,.12)}
body[data-theme]{background:var(--tbg) !important}
body[data-theme] #app{background:var(--tbg) !important;color:var(--tfg)}
body[data-theme] .tb{background:var(--tbar) !important}
body[data-theme] .tb *:not(#idpill){color:var(--tfg) !important}
body[data-theme] nav{background:var(--tbar) !important;border-color:var(--tline) !important}
body[data-theme] nav button{color:var(--tmut) !important}
body[data-theme] nav button.on{color:var(--tfg) !important}
body[data-theme] #v{color:var(--tfg)}
body[data-theme] #v :is(h1,h2,h3,b,strong,label,span,p,div,td,th):not(.pos):not(.neg):not(.note):not(.mut):not(.tag){color:inherit}
body[data-theme] #v :is(.note,.mut){color:var(--tmut) !important}
body[data-theme] #v .card{background:var(--tcard) !important;border-color:var(--tline) !important}
body[data-theme] #v .row{border-color:var(--tline) !important}
body[data-theme] #v :is(input,select,textarea){background:var(--tinput) !important;color:var(--tfg) !important;border-color:var(--tline) !important}
body[data-theme="light"] #v .btn{background:#1b1e23 !important;color:#fff !important}
body[data-theme="light"] #v img{background:#e9ecef;border-radius:12px;padding:6px;box-shadow:0 1px 5px rgba(0,0,0,.14)}
#homeTiles{margin-top:14px;width:100%;box-sizing:border-box}
/* rank header: static heading with medal badge at the end of the line, rotating message below, left aligned with "Have a nice day" */
.home-rank{margin:0 0 16px;padding:0;background:none;border:0;text-align:left;box-sizing:border-box}
.home-rank:empty{display:none}
.rk-head{display:flex;align-items:center;justify-content:flex-start;gap:8px;font-weight:700;color:#fff;font-size:1rem}
.rk-head .hrg{color:#D9BE82}
.rk-medal{font-size:1.3rem;line-height:1}
.rk-msg{min-height:2.8em;margin-top:6px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;color:#fff;font-size:.92rem;transition:opacity .45s ease,transform .45s ease}
.rk-msg small{margin-top:3px;font-size:.74rem;color:#A9AEB8}
/* sliding tiles: portrait cards (156 x 260), scrolling horizontally, full screen width, no border except the coloured left border that follows the corner curves */
.ht-wrap{position:relative;display:flex;flex-direction:row;gap:12px;height:260px;width:100vw;margin:0 0 18px calc(50% - 50vw);overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;border-radius:0;box-sizing:border-box;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.ht-wrap::-webkit-scrollbar{display:none}
.ht{flex:0 0 156px;width:156px;height:260px;min-height:240px;margin:0;border:0;border-left:4px solid var(--c);background:#232428;color:#fff;border-radius:18px;padding:16px 14px;box-sizing:border-box;scroll-snap-align:center;display:flex;flex-direction:column;justify-content:space-between;text-align:left;font:inherit;cursor:pointer}
.ht svg{width:40px;height:40px;color:var(--c)}
.ht b{display:block;font-size:1.1rem;margin-bottom:2px;color:#fff}
.ht small{display:block;font-size:.82rem;color:#c9ccd2}
@keyframes htPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(1.12)}}
.ht.unread svg{animation:htPulse 2.6s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.ht.unread svg{animation:none}}
/* header row: logo, name, user ID and Menu button in one row */
#ptBox .pt-brand-row{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box}
#ptBox .pt-left{display:flex;flex-direction:row;align-items:center;gap:10px;flex:1 1 auto;min-width:0;width:auto}
#ptBox .plogo{display:block;width:54px;height:auto;flex:0 0 auto}
#ptBox .pt-name-wrap{display:flex;flex-direction:column;align-items:flex-start;min-width:0;text-align:left}
#ptBox h1.nm{margin:0;font-size:1.35rem;line-height:1.2;font-weight:700;white-space:nowrap;text-align:left}
#ptBox .pt-sub{text-align:left}
#ptBox.settled .wl{display:none}
/* Menu button: compact pill, card colour inside, light blue (#38bdf8) border only on the left side (follows the curve), golden hamburger, white letters */
#ptBox #mn.menu{position:static;flex:0 0 auto;display:inline-flex !important;align-items:center;justify-content:center;gap:6px;box-sizing:border-box !important;width:auto !important;min-width:0 !important;height:48px !important;min-height:0 !important;margin:0 -4px 0 0 !important;padding:0 14px !important;border-radius:999px !important;background:#1c1d21;border:0 !important;border-left:4px solid #38bdf8 !important;box-shadow:none;color:#ffffff;font-size:.95rem !important;font-weight:700;line-height:1 !important;white-space:nowrap}
#ptBox #mn.menu .mi{color:#C9A227;font-size:1.05rem !important;line-height:1}
.pt-greet{display:block;margin-top:8px;font-size:.8rem;font-weight:400;color:#A9AEB8;text-align:left}
/* the home cards: full screen width, dark card, coloured side line, coloured round icon, values split by thin lines */
#homeSum{width:100vw;margin-left:calc(50% - 50vw)}
.dc{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 10px;padding:10px 12px 10px 14px;background:#1c1d21;border:1px solid #2e3036;border-left:4px solid var(--c);border-radius:12px;color:#ffffff;text-align:left;font:inherit;box-sizing:border-box;cursor:pointer}
.dc-ic{flex:0 0 38px;width:38px;height:38px;border-radius:50%;background:var(--c);display:flex;align-items:center;justify-content:center;color:#ffffff}
.dc-ic svg{width:20px;height:20px}
.dc-b{flex:1 1 auto;min-width:0;display:block}
.dc-t{display:block;font-size:.88rem;color:#d7dae0;white-space:nowrap}
.dc-v{display:block;margin-top:2px;font-size:1.3rem;font-weight:700;color:#ffffff}
.dc-g{display:flex;margin-top:5px}
.dc-g>span{flex:1 1 0;min-width:0;padding:0 10px;border-left:1px solid #3d4048}
.dc-g>span:first-child{padding-left:0;border-left:0}
.dc-g small{display:block;font-size:.74rem;color:#a3a9b3}
.dc-g b{display:block;margin-top:1px;font-size:1rem;color:#ffffff}
.dc-ch{flex:0 0 auto;color:#80858f;font-size:1.5rem;line-height:1}
`;
function applyTheme(p) {
  if (!$("#octoThemeCss")) { const st = document.createElement("style"); st.id = "octoThemeCss"; st.textContent = THEME_CSS; document.head.appendChild(st); }
  const t = PAGE_THEME[p] || "";
  if (t) document.body.dataset.theme = t; else document.body.removeAttribute("data-theme");
  /* the whole screen takes the page colour, also the part below a short page */
  document.documentElement.style.background = t ? THEME_PAGE[t] : "";
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", THEME_BAR[t] || "#17171b");
}

/* the page title in the top bar stays on one line and is never cut: the letters get smaller when the title is long */
function fitBarTitle() {
  const bar = $(".tb"), b = bar && $("b", bar);
  if (!b) return;
  b.style.whiteSpace = "nowrap"; b.style.overflow = "visible"; b.style.textOverflow = "clip"; b.style.fontSize = "";
  let fs = parseFloat(getComputedStyle(b).fontSize);
  const over = () => b.getBoundingClientRect().left + b.scrollWidth > bar.getBoundingClientRect().right - 14 || b.scrollWidth > b.clientWidth + 1;
  while (over() && fs > 11) { fs -= 0.5; b.style.fontSize = fs + "px"; }
}
window.addEventListener("resize", fitBarTitle);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBarTitle);

/* ---------- home: rank header, horizontal sliding tiles and the cards ---------- */
/* every tile has the same style (no border, dark charcoal inside, golden icon),
   each tile has its own colour line on the left side (the fifth value) */
const HOME_TILES = [
  ["ranks", "Ranks & Rewards", "Your path & achievements", "medal", "#E5C168"],
  ["shop", "Products & Offers", "Explore available products & deals", "cart", "#8CE6E6"],
  ["announce", "Announcements", "Latest updates & news", "megaphone", "#EC4899"],
  ["plan", "Business Plan", "Earning structure & plan", "tree", "#8B5CF6"]];
/* the tile row is a loop: a copy of the last tile stands before the first and copies of the first two tiles stand after the last,
   so the tiles can keep moving from right to left without ever running back */
const tileHtml = ([pg, t, sub, ico, col], copy) => `<button class="ht" data-go="${pg}" type="button" style="--c:${col}"${copy ? ' aria-hidden="true" tabindex="-1"' : ""}>${ic(ico)}<span><b>${esc(t)}</b><small>${esc(sub)}</small></span></button>`;
const homeTilesHtml = () => `<section id="homeTiles">
  <div class="home-rank" id="homeRank"></div>
  <div class="ht-wrap">${[tileHtml(HOME_TILES[HOME_TILES.length - 1], true), ...HOME_TILES.map(x => tileHtml(x)), tileHtml(HOME_TILES[0], true), tileHtml(HOME_TILES[1], true)].join("")}</div>
  <div id="homeSum"></div></section>`;
/* the tiles slide by themselves from right to left, always in the same direction: tile 1, 2, 3, 4 and then on to tile 1 again, never back.
   Every tile stays 4.5 seconds. A finger on the tiles stops the sliding, the finger can swipe them, and the automatic sliding
   starts again 4.5 seconds after the finger is lifted. */
function startTileSlider(wrap) {
  if (!wrap) return;
  const tiles = () => [...wrap.children], REAL = HOME_TILES.length;
  const centreOf = t => t.offsetLeft - (wrap.clientWidth - t.offsetWidth) / 2;
  const nearest = () => {
    const ts = tiles(), mid = wrap.scrollLeft + wrap.clientWidth / 2, m = t => t.offsetLeft + t.offsetWidth / 2;
    let k = 0; ts.forEach((t, i) => { if (Math.abs(m(t) - mid) < Math.abs(m(ts[k]) - mid)) k = i; });
    return k;
  };
  /* jump without any movement to the same looking real tile (the copy and the real tile look the same, so nothing is seen) */
  const jump = i => {
    wrap.style.scrollSnapType = "none";
    wrap.scrollLeft = centreOf(tiles()[i]);
    requestAnimationFrame(() => { wrap.style.scrollSnapType = ""; });
  };
  jump(1);
  let touching = false, idle = Date.now(), settleTimer = null;
  const settle = () => {
    if (touching) return;
    const k = nearest();
    if (k === 0) jump(REAL);
    else if (k > REAL) jump(k - REAL);
  };
  wrap.addEventListener("scroll", () => { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 160); }, {passive: true});
  const down = () => { touching = true; }, up = () => { touching = false; idle = Date.now(); };
  wrap.addEventListener("touchstart", down, {passive: true});
  wrap.addEventListener("touchend", up, {passive: true});
  wrap.addEventListener("touchcancel", up, {passive: true});
  wrap.addEventListener("pointerdown", down);
  wrap.addEventListener("pointerup", up);
  wrap.addEventListener("pointercancel", up);
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const timer = setInterval(() => {
    if (!document.body.contains(wrap)) { clearInterval(timer); return; }
    if (touching || Date.now() - idle < 4500) return;
    const ts = tiles(), next = Math.min(nearest() + 1, ts.length - 1);
    wrap.scrollTo({left: centreOf(ts[next]), behavior: "smooth"});
    idle = Date.now() + 900;
  }, 500);
}
/* the heading of the rank box changes with the rank of the ID.
   Each result is [text before the rank name, rank name (soft gold), text after the rank name, second part (not used by the header now)] */
async function homeRankText(code) {
  const {data} = await sb.from("members").select("rank_level").eq("user_id", code).maybeSingle();
  const lvl = +(data?.rank_level || 0);
  if (lvl === 0) return ["You are now an ", "ASSOCIATE", "", "Achieve bronze rank to earn your rank bonus."];
  if (lvl === 1) return ["You are now ", "BRONZE RANK", "", "Achieve silver rank to earn your rank bonus."];
  if (lvl === 2) return ["You are now ", "SILVER RANK", "", "Achieve gold rank to earn your rank bonus."];
  const lf = await myLifestyle(code), f = k => lf.find(x => x.key === k);
  const fund = k => `${f(k).label.replace("Accumulated ", "")}: ${inr(f(k).balance)} of ${inr(f(k).target)}`;
  if (lvl === 3) return ["You are now ", "GOLD RANK", "", `Achieve platinum rank to share the monthly pool income and start the Two Wheeler Fund.`];
  if (lvl === 4) return ["You are now ", "PLATINUM RANK", " and share the monthly pool income.", `${fund("two_wheeler")}. Achieve sapphire rank to start the Car Fund.`];
  if (lvl === 5) return ["You are now ", "SAPPHIRE RANK", " and share the monthly pool income.", `${fund("car")}. Achieve emerald rank to start the Home Fund.`];
  if (lvl === 6) return ["You are now ", "EMERALD RANK", " and share the monthly pool income.", `${fund("home")}. Achieve diamond rank, the highest rank.`];
  return ["You are now ", "DIAMOND RANK", ", the highest rank.", "You share the monthly pool income."];
}
/* the messages under the static heading: every 4 seconds one fades out and the next one fades in */
const RANK_MSGS = [
  ["Achieve ranks to earn rank bonus"],
  ["Achieve ranks to earn rank income"],
  ["Achieve ranks to earn lifestyle fund", "Two-Wheeler Fund • Car Fund • Home Fund"],
  ["Achieve ranks to earn monthly pool income"]];
function startRankRotator(el) {
  if (!el) return;
  let i = 0;
  const show = () => { const [a, b] = RANK_MSGS[i]; el.innerHTML = `<span>${esc(a)}</span>${b ? `<small>${esc(b)}</small>` : ""}`; };
  show();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const timer = setInterval(() => {
    if (!document.body.contains(el)) { clearInterval(timer); return; }
    el.style.opacity = "0"; el.style.transform = "translateY(6px)";
    setTimeout(() => { i = (i + 1) % RANK_MSGS.length; show(); el.style.opacity = "1"; el.style.transform = "none"; }, 450);
  }, 4000);
}
/* Ranks & Rewards page (light): the full rank path with what each rank needs and gives */
async function ranksPage() {
  const cur = activeMe();
  const {data} = await sb.from("members").select("rank_level").eq("user_id", cur.member_code).maybeSingle();
  const lvl = +(data?.rank_level || 0);
  const need = String(cfg.rank_directs || "7,14,21,31,45,60,75").split(",").map(x => +x.trim());
  const prev = +cfg.rank_prev_required || 3;
  const gives = [
    "Rank bonus", "Rank bonus", "Rank bonus",
    "Monthly pool income share + Two Wheeler Fund",
    "Monthly pool income share + Car Fund",
    "Monthly pool income share + Home Fund",
    "Monthly pool income share"];
  $("#v").innerHTML = `<p class="note" style="margin:4px 4px 12px">${lvl ? "Your rank: " + esc(RANKS[lvl]) + " Rank" : "You are an Associate member."} Only the direct associates you bring in, and the teams that grow through them, count for a rank.</p>
  ${RANKS.slice(1).map((name, i) => `<div class="card" style="${lvl === i + 1 ? "box-shadow:0 0 0 2px #E3CD8B" : ""}">
    <h2 style="margin:0 0 6px">${esc(name)} Rank${lvl === i + 1 ? ' <span class="note">(your rank)</span>' : ""}</h2>
    <p style="margin:0;font-weight:600">${i === 0 ? `${need[0]} direct associates` : `Total ${need[i]} direct associates + ${prev} ${esc(RANKS[i])} ranks`}</p>
    ${i === 0 ? "" : `<p class="note" style="margin:4px 0 8px">(${prev} ${esc(RANKS[i])} ranks through your direct associates or their team)</p>`}
    <p style="margin:${i === 0 ? "8px" : "0"} 0 0">${esc(gives[i])}</p></div>`).join("")}`;
}

/* Member portal: logo and name zoom in, then glide up into the header (once per login) */
let _ptUser = null;
if (typeof sb !== "undefined" && sb && sb.auth && sb.auth.onAuthStateChange) {
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT") _ptUser = null; });
}
/* shrink the name so it always stays on one line and never goes under the Menu button */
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
function fitPortalName(box) {
  const h = box && $("h1.nm", box);
  if (!h) return;
  if (!box.classList.contains("settled")) { fitIntroName(box); return; }
  const btn = $("#mn", box);
  h.style.whiteSpace = "nowrap";
  h.style.fontSize = "";
  let fs = parseFloat(getComputedStyle(h).fontSize);
  const limit = () => (btn ? btn.getBoundingClientRect().left : window.innerWidth) - 12;
  const over = () => h.getBoundingClientRect().left + h.scrollWidth > limit();
  while (over() && fs > 9) { fs -= 0.5; h.style.fontSize = fs + "px"; }
}
window.addEventListener("resize", () => fitPortalName($("#ptBox")));
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitPortalName($("#ptBox")));

/* team numbers, used by the home screen and by the Team Members page */
async function teamStats(code) {
  /* all numbers come from the counters kept by the database (exact, and fast for any number of members) */
  const {data, error} = await sb.rpc("team_numbers", {p_user: code});
  if (error) throw error;
  const r = (Array.isArray(data) ? data[0] : data) || {}, n = k => +r[k] || 0, m = k => (r[k] == null ? null : +r[k] || 0);
  return {direct: n("direct_members"), directActive: n("direct_active_members"),
    /* direct associates on the left and on the right (the database must give these two numbers; until then they show 0) */
    directLeft: m("direct_left_members"), directRight: m("direct_right_members"),
    /* active direct associates on the left and on the right (the database must give these two numbers; until then they show 0) */
    directActiveLeft: m("direct_active_left_members"), directActiveRight: m("direct_active_right_members"),
    left: n("left_members"), right: n("right_members"), total: n("total_members"),
    activeLeft: n("active_left_members"), activeRight: n("active_right_members"), active: n("active_members"),
    leftIds: n("left_activated_ids"), rightIds: n("right_activated_ids"), totalIds: n("total_activated_ids")};
}

/* ---------- home cards (the cards under the sliding tiles) ---------- */
/* income keys as stored in my_income_wallets.income_type: check these match your database.
   A value the database does not give yet is shown as 0. */
async function homeSummary(code) {
  const el = $("#homeSum");
  if (!el) return;
  const [it, b, t] = await Promise.all([sb.rpc("my_income_totals", {p_user: code}), sb.rpc("my_bv_today"), teamStats(code)]);
  /* today and total income of every income type, from the database; if the database cannot give them they show a dash, never a wrong 0 */
  if (it.error) console.error("my_income_totals", it.error);
  const tot = it.error ? null : Object.fromEntries((it.data || []).map(r => [r.income_type, {today: +r.today_income || 0, total: +r.total_income || 0}]));
  const two = k => [["Today's Income", tot ? inr(tot[k]?.today || 0) : "—"], ["Total Income", tot ? inr(tot[k]?.total || 0) : "—"]];
  const bv = (Array.isArray(b.data) ? b.data[0] : b.data) || {};
  const card = (pg, c, ico, title, sub, value, ...groups) => `<button class="dc" type="button" data-go="${pg}" style="--c:${c}">
    <span class="dc-ic">${ic(ico)}</span>
    <span class="dc-b"><span class="dc-t">${esc(title)}</span>${value != null ? `<span class="dc-v">${value}</span>` : ""}${sub ? `<span class="dc-s">${esc(sub)}</span>` : ""}${groups.map(g => `<span class="dc-g">${g.map(([l, v]) => `<span><small>${esc(l)}</small><b>${v}</b></span>`).join("")}</span>`).join("")}</span>
    <span class="dc-ch" aria-hidden="true">›</span></button>`;
  el.innerHTML = [
    card("wallet", "#22C55E", "tree", "Binary Income", "", null, two("binary_income")),
    card("wallet", "#8B5CF6", "cart", "First Purchase Income", "", null, two("commission_first_purchase")),
    card("wallet", "#D4AF37", "repeat", "Repurchase Income", "", null, two("commission_repurchase")),
    card("dash", "#14B8A6", "chart", "Today's Business Volume", "", null, [["Today's LBV", treeBv(bv.day_left) || 0], ["Today's RBV", treeBv(bv.day_right) || 0]]),
    card("team", "#F97316", "usercheck", "Total Active Direct Associates", "", null, [["Left", t.directActiveLeft ?? "—"], ["Right", t.directActiveRight ?? "—"], ["Total", t.directActive]]),
    card("team", "#3B82F6", "usercheck", "Total Active Members", "", null, [["Left", t.activeLeft], ["Right", t.activeRight], ["Total", t.active]]),
    card("team", "#D946EF", "card", "Total Active ID", "", null, [["Left", t.leftIds], ["Right", t.rightIds], ["Total", t.totalIds]])].join("");
  el.querySelectorAll("[data-go]").forEach(x => x.onclick = () => go(x.dataset.go));
}

/* unread notifications: the time of the newest notification the member has opened is kept on this device */
const notesKey = c => "octo7_notes_seen_" + c;
async function notesUnread(code) {
  const {data} = await sb.from("notifications").select("created_at").or(`user_id.eq.${code},user_id.is.null`).order("created_at", {ascending: false}).limit(1);
  const last = data?.[0]?.created_at;
  if (!last) return false;
  let seen = "";
  try { seen = localStorage.getItem(notesKey(code)) || ""; } catch (_) {}
  return !seen || new Date(last) > new Date(seen);
}

async function portal() {
  const cur = activeMe();
  const who = String(cur.member_code || cur.user_id || cur.id || "");
  const settled = _ptUser === who;
  $("#v").innerHTML = `<div class="pt${settled ? " settled" : ""}" id="ptBox">
    <div class="pt-hero">
      <div class="pt-brand-row">
        <div class="pt-left">
          <img class="plogo" src="${LOGO_RING}" alt="" onerror="this.remove()">
          <div class="pt-name-wrap">
            <span class="wl">Welcome</span>
            <h1 class="nm">${esc(cur.full_name || "Member")}</h1>
            <span class="pt-sub" id="ptid" style="margin-top:3px;font-weight:600;letter-spacing:.02em">${esc(cur.member_code || cur.user_id || "")}</span>
          </div>
        </div>
        <button class="menu" id="mn"><span class="mi">&#9776;</span> Menu</button>
      </div>
      <span class="pt-greet">Have a nice day</span>
      ${cur.full_name ? "" : '<p class="note">Add your name in My Profile.</p>'}
    </div>
  </div>`;
  $("#mn").onclick = () => go("menu");
  /* the rank box, the sliding tiles and the cards */
  $("#v").insertAdjacentHTML("beforeend", homeTilesHtml());
  const home = $("#homeTiles");
  home.querySelectorAll(".ht[data-go]").forEach(b => b.onclick = () => {
    /* no Business Plan page exists yet: it opens the "coming soon" page until you add one */
    if (b.dataset.go === "plan") { soonT = "Business Plan"; return go("soon"); }
    go(b.dataset.go);
  });
  homeRankText(cur.member_code).then(t => {
    const el = $("#homeRank");
    if (!el) return;
    el.innerHTML = `<div class="rk-head"><span>${esc(t[0])}<span class="hrg">${esc(t[1])}</span>${esc(t[2])}</span><span class="rk-medal" aria-hidden="true">🎖️</span></div><div class="rk-msg"></div>`;
    startRankRotator($(".rk-msg", el));
  }).catch(() => {});
  homeSummary(cur.member_code).catch(() => {});
  notesUnread(cur.member_code).then(u => { if (u) home.querySelectorAll('[data-go="announce"]').forEach(b => b.classList.add("unread")); }).catch(() => {});
  /* bring the name close to the logo so that a long name gets more room */
  const pl = $(".pt-left", $("#ptBox")), nw0 = $(".pt-name-wrap", $("#ptBox")), lg0 = $(".plogo", $("#ptBox"));
  if (pl) pl.style.gap = "10px";
  if (lg0) lg0.style.marginRight = "0";
  if (nw0) nw0.style.marginLeft = "0";
  /* the logo decides where the name starts: fit again when it has loaded */
  const lg = $(".plogo", $("#ptBox"));
  if (lg && !lg.complete) lg.addEventListener("load", () => fitPortalName($("#ptBox")));
  if (settled) { fitPortalName($("#ptBox")); startTileSlider($(".ht-wrap", home)); return; }

  const box = $("#ptBox"), logo = $(".plogo", box), nameWrap = $(".pt-name-wrap", box);
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!box || !logo || !nameWrap || reduced) {
    if (box) { box.classList.remove("entering"); box.classList.add("settled"); }
    _ptUser = who;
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
    nameWrap.animate([{transform: "scale(.8)", opacity: 0}, {transform: "scale(1)", opacity: 1}], {duration: 900, delay: 450, easing: ease, fill: "backwards"});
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
    _ptUser = who;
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

const ICO = {
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  grid: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  tree: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
  usercheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M17 11l2 2 4-4"/>',
  cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  bank: '<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7z"/>',
  ticket: '<path d="M3 9a3 3 0 0 1 0 6v3h18v-3a3 3 0 0 1 0-6V6H3z"/><path d="M13 6v2M13 11v2M13 16v2"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  repeat: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  headset: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3L21 2M17 6l3 3M14 9l2 2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  wallet: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5M3 12c0 1.7 4 3 9 3s9-1.3 9-3"/>',
  trend: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
  megaphone: '<path d="M11 5L6 9H2v6h4l5 4zM19 5a10 10 0 0 1 0 14M15.5 8.5a5 5 0 0 1 0 7"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  package: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7zM3.3 7L12 12l8.7-5M12 22V12"/>',
  clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
  archive: '<path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>',
  truck: '<rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  scale: '<path d="M12 3v18M5 7h14M5 7l-3 8a3 3 0 0 0 6 0zM19 7l-3 8a3 3 0 0 0 6 0z"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  card: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
  ribbon: '<path d="M6 2h12v20l-6-4.5L6 22z"/>',
  medal: '<path d="M8 2l4 7 4-7M7 2h10"/><circle cx="12" cy="15" r="6"/><path d="M12 12l1 2 2 .3-1.5 1.5.4 2.2-1.9-1-1.9 1 .4-2.2L9 14.3l2-.3z"/>'};
const ic = n => `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[n] || ICO.file}</svg>`;
function tiles(items, click) {
  $("#v").innerHTML = `<div class="grid">${items.map(([n, l], i) => `<button class="tile" data-i="${i}"><span>${ic(n)}</span>${esc(l)}</button>`).join("")}</div>`;
  $("#v").querySelectorAll(".tile").forEach(b => b.onclick = () => click(+b.dataset.i));
}
async function menu() {
  const items = MENU.filter(m => (!m[3] || isAdmin) && !HIDE.includes(m[1]));
  tiles(items.map(m => [m[0], m[1]]), i => {
    const m = items[i];
    if (m[2] === "logout") return logout();
    if (m[2] === "switchid") {
      if (typeof openSwitchIdModal === "function") return openSwitchIdModal();
      return toast("Switch ID not ready.", true);
    }
    soonT = m[1]; if (m[2] === "fa") faPath = []; go(m[2]);
  });
}
async function soon() { $("#v").innerHTML = `<div class="card"><h2>${esc(soonT)}</h2><p class="mut">This section is being built and will be added in the next update.</p></div>`; }

/* Team Members page: Team Summary (counts from the database counters) and the list of direct associates */
async function directTeamView() {
  const cur = activeMe();
  $("#v").innerHTML = `<div class="card"><p class="mut">Loading…</p></div>`;
  try {
    const t = await teamStats(cur.member_code);
    /* numbers in lakh format (1,25,000) */
    const num = v => (v == null ? "—" : (+v || 0).toLocaleString("en-IN"));
    /* a heading with Left | Right | Total columns under it (same look as the home cards) */
    const grp = (title, l, r, tot) => `<div style="padding:12px 0 4px;border-top:1px solid rgba(127,127,127,.28)"><div style="font-weight:700;margin-bottom:8px">${title}</div><div style="display:flex">${[["Left", l], ["Right", r], ["Total", tot]].map(([k, v], i) => `<div style="flex:1 1 0;min-width:0;padding:0 12px;${i ? "border-left:1px solid rgba(127,127,127,.35)" : "padding-left:0"}"><small style="display:block;font-size:.85rem;opacity:.7">${k}</small><b style="display:block;margin-top:2px;font-size:1.3rem">${num(v)}</b></div>`).join("")}</div></div>`;
    $("#v").innerHTML = `<div class="card"><h2>Team Summary</h2>
      ${grp("Direct Associates", t.directLeft, t.directRight, t.direct)}
      ${grp("Active Direct Associates", t.directActiveLeft, t.directActiveRight, t.directActive)}
      ${grp("Members", t.left, t.right, t.total)}
      ${grp("Active Members", t.activeLeft, t.activeRight, t.active)}
      ${grp("Active ID", t.leftIds, t.rightIds, t.totalIds)}</div>
    <div class="card"><h2>My Direct Associates</h2><div id="dml"></div><button class="btn" id="dmore" hidden>Load more</button></div>`;
    let off = 0;
    const PAGE = 50;
    const more = async () => {
      const {data, error} = await sb.rpc("my_direct_members", {p_user: cur.member_code, p_limit: PAGE, p_offset: off});
      if (error) throw error;
      const rows = data || [];
      $("#dml").insertAdjacentHTML("beforeend", rows.map(x => `<div class="row"><div><b>${esc(x.full_name || "")}</b><br><span class="note">${esc(x.member_code)}</span></div></div>`).join(""));
      off += rows.length;
      if (!off) $("#dml").innerHTML = '<p class="mut">No direct members yet.</p>';
      $("#dmore").hidden = rows.length < PAGE;
    };
    $("#dmore").onclick = () => more().catch(e => toast(e?.message || "Could not load.", true));
    await more();
  } catch (e) { toast(e?.message || "Could not load team summary.", true); }
}

async function orders() {
  const cur = activeMe();
  const o = await call(sb.from("orders").select("*").eq("user_id", cur.member_code).order("created_at", {ascending: false}).limit(30));
  $("#v").innerHTML = `<div class="card">${o.map(x => `<div class="row"><span>${day(x.created_at)}</span><span class="tag">${STATUS[x.status] || x.status}</span><b>${inr(x.net_amount)}</b></div>`).join("") || '<p class="mut">You have not placed an order yet.</p>'}</div>`;
}
async function payouts() {
  const cur = activeMe();
  const [d, t] = await Promise.all([
    sb.from("withdrawals").select("*").eq("user_id", cur.member_code).order("created_at", {ascending: false}).limit(20),
    sb.from("wallet_ledger").select("*").eq("user_id", cur.member_code).order("created_at", {ascending: false}).limit(50)]);
  $("#v").innerHTML = `<div class="card"><h2>Withdrawal requests</h2>${(d.data || []).map(x => `<div class="row"><span>${day(x.created_at)}<br><span class="note">You receive ${inr(x.net_amount)}</span></span><span class="tag">${esc(x.status)}</span><b>${inr(x.amount)}</b></div>`).join("") || '<p class="mut">No withdrawal requests yet.</p>'}</div>
  <div class="card"><h2>Transactions</h2>${(t.data || []).map(x => `<div class="row"><span>${esc(KIND[x.type] || x.type)}<br><span class="note">${day(x.created_at)}</span></span><span class="${x.amount < 0 ? "neg" : "pos"}">${x.amount < 0 ? "−" : "+"}${inr(Math.abs(x.amount))}</span></div>`).join("") || '<p class="mut">Your earnings and withdrawals will be listed here.</p>'}</div>`;
}
async function notes() {
  const cur = activeMe();
  const n = await call(sb.from("notifications").select("*").or(`user_id.eq.${cur.member_code},user_id.is.null`).order("created_at", {ascending: false}).limit(50));
  /* viewing Notifications or Announcements stops the blinking icon on the home tile */
  if (n[0]) try { localStorage.setItem(notesKey(cur.member_code), n[0].created_at); } catch (_) {}
  $("#v").innerHTML = `<div class="card">${n.map(x => `<div class="row"><div><b>${esc(x.title)}</b><br><span class="note">${esc(x.body)}</span></div><span class="note">${day(x.created_at)}</span></div>`).join("") || '<p class="mut">Nothing new yet.</p>'}</div>`;
}
/* coupons: pin numbers are never shown, only R***** (Redeem) or D***** (Discount) */
const COUPON_IMG = {Redeem: "coupon-redeem.webp", Discount: "coupon-discount.webp"};
const couponImg = t => COUPON_IMG[t] ? `<img src="${COUPON_IMG[t]}" alt="${esc(t)} coupon" style="display:block;width:100%;height:auto">` : "";
const couponMask = t => `${String(t || "?")[0]}*****`;
async function coupons() {
  const cur = activeMe();
  const [c, stock] = await Promise.all([
    call(sb.from("member_coupons").select("*").eq("user_id", cur.member_code).order("used_at", {ascending: false}).limit(1)),
    call(sb.rpc("my_coupon_stock"))]);
  const used = c[0], qty = stock.reduce((n, x) => n + x.out_qty, 0);
  let h = "";
  if (!used) {
    h = stock.map(x => `<div class="card"><div class="row" style="border:0"><span><b>${esc(cur.member_code)}</b><br><span class="note">${couponMask(x.out_type)}${x.out_qty > 1 ? " x " + x.out_qty : ""}</span></span><button class="btn" data-t="${esc(x.out_type)}">Activate</button></div></div>`).join("")
      || '<div class="card"><p class="mut">Your coupon appears here after the company transfers it to your ID.</p></div>';
  } else {
    h = `<div class="card">${couponImg(used.coupon_type) || '<p class="mut">This ID was activated with a coupon.</p>'}</div>`;
    if (qty) h += `<div class="card"><h2>Coupons you can transfer</h2>${stock.map(x => `<div class="row"><span>${couponMask(x.out_type)}</span><b>${x.out_qty}</b></div>`).join("")}</div>
    <form id="tf" class="card">
      <label>Member User ID<input name="u" autocapitalize="characters" autocomplete="off" required></label>
      <label>Discount coupon quantity<input name="d" type="number" min="0" value="0" inputmode="numeric" required></label>
      <label>Redeem coupon quantity<input name="r" type="number" min="0" value="0" inputmode="numeric" required></label>
      <button class="btn">Transfer coupons</button></form>`;
  }
  $("#v").innerHTML = h;
  $("#v").querySelectorAll("[data-t]").forEach(b => b.onclick = () => act(b, async () => {
    await call(sb.rpc("activate_with_coupon", {p_type: b.dataset.t}));
    toast("Your ID is now active.");
    await switchToId(cur.member_code, true);
    go("coupons", false);
  }));
  if ($("#tf")) $("#tf").onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    act($("#tf .btn"), async () => {
      await call(sb.rpc("transfer_pins", {p_user: String(f.get("u")).trim().toUpperCase(), p_discount_qty: +f.get("d"), p_redeem_qty: +f.get("r")}));
      toast("Coupons transferred.");
      await coupons();
    });
  };
}
function help() {
  const ph = cfg.help_phone, em = cfg.help_email, hr = cfg.help_hours;
  $("#v").innerHTML = `<div class="card"><h2>We are here to help</h2>${ph ? `<div class="row"><span>Phone</span><a class="link" href="tel:${esc(ph)}">${esc(ph)}</a></div>` : ""}${em ? `<div class="row"><span>Email</span><a class="link" href="mailto:${esc(em)}">${esc(em)}</a></div>` : ""}${hr ? `<div class="row"><span>Hours</span><b>${esc(hr)}</b></div>` : ""}${ph || em || hr ? "" : '<p class="mut">The company will add its help line details here.</p>'}</div>
  ${isAdmin ? `<form id="hf" class="card"><h2>Help line details (founder only)</h2><label>Phone<input name="help_phone" value="${esc(ph)}"></label><label>Email<input name="help_email" type="email" value="${esc(em)}"></label><label>Hours<input name="help_hours" value="${esc(hr)}"></label><button class="btn">Save</button></form>` : ""}`;
  if (isAdmin) $("#hf").onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    act($(".btn"), async () => { for (const [k, v] of Object.entries(d)) await call(sb.rpc("set_setting", {p_key: k, p_value: v.trim()})); Object.assign(cfg, d); toast("Saved."); help(); });
  };
}
function password() {
  $("#v").innerHTML = `<form id="pw" class="card">${pwf("p", "New password", "new-password")}${pwf("p2", "Confirm password", "new-password")}<button class="btn">Update password</button></form>`;
  $("#pw").onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    if (f.get("p") !== f.get("p2")) { toast("The two passwords do not match.", true); return; }
    act($(".btn"), async () => { await call(sb.auth.updateUser({password: f.get("p")})); e.target.reset(); toast("Password updated."); });
  };
}

/* ---------- Dashboard: Business Volume card ---------- */
/* small styles used only by this card; they work on every colour theme */
const BV_CSS = `
.bvb{padding:12px 0;border-top:1px solid rgba(127,127,127,.28)}
.bvb:first-of-type{border-top:0;padding-top:4px}
.bvt{font-weight:700;margin-bottom:8px}
.bvg{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.bvg>div{min-width:0}
.bvg small{display:block;font-size:.8rem;opacity:.72;margin-bottom:2px}
.bvg b{display:block;font-size:1.15rem}
.bvbar{display:flex;gap:4px;height:14px;margin:0 0 12px}
.bvbar i{display:block;min-width:12px;border-radius:999px}
`;
function bvCss() {
  if ($("#octoBvCss")) return;
  const st = document.createElement("style"); st.id = "octoBvCss"; st.textContent = BV_CSS; document.head.appendChild(st);
}
/* one block: a title, then two columns, each a label with its BV count under it */
/* bar = [left, right]: a blue (left) and yellow (right) bar under the title, each part as wide as its share; a side with 0 still shows a small piece */
const bvBar = (l, r) => { l = Math.max(+l || 0, 0); r = Math.max(+r || 0, 0); if (!l && !r) l = r = 1; return `<div class="bvbar"><i style="flex:${l} 1 0;background:#6C8CFF"></i><i style="flex:${r} 1 0;background:#FFC312"></i></div>`; };
const bvBlock = (title, l1, l2, a, b, bar) => `<div class="bvb"><div class="bvt">${title}</div>${bar ? bvBar(a, b) : ""}<div class="bvg"><div><small>${l1}</small><b>${a}</b></div><div><small>${l2}</small><b>${b}</b></div></div></div>`;

async function home() {
  const cur = activeMe();
  bvCss();
  const [w, n, dc, iw, lf, sm] = await Promise.all([
    sb.from("members").select("wallet_balance,rank_level").eq("user_id", cur.member_code).maybeSingle(),
    sb.from("notifications").select("*").or(`user_id.eq.${cur.member_code},user_id.is.null`).order("created_at", {ascending: false}).limit(5),
    sb.rpc("my_direct_count"),
    sb.rpc("my_income_wallets", {p_user: cur.member_code}),
    myLifestyle(cur.member_code),
    sb.rpc("my_bv_summary")]);
  if (sm.error) console.error("my_bv_summary", sm.error);
  const bv = (Array.isArray(sm.data) ? sm.data[0] : sm.data) || {};
  const n2 = v => { v = +v || 0; return Number.isInteger(v) ? String(v) : v.toFixed(2); };
  const incBal = Object.fromEntries((iw.data || []).map(r => [r.income_type, +r.balance]));
  $("#v").innerHTML = `<section class="hero"><p>Wallet balance</p><div class="bal">${inr(w.data?.wallet_balance)}</div></section>
  ${incomeCard(incBal, 0, false)}
  <section class="card"><h2>Business Volume</h2>
    ${bvBlock("Today's Business Volume", "Left side", "Right side", n2(bv.today_left), n2(bv.today_right))}
    ${bvBlock("Total Business Volume", "Left side", "Right side", n2(bv.total_left), n2(bv.total_right), true)}
    <p class="note">The new day count starts at 12:00 AM and the day closes at 11:59 PM.</p></section>
  ${lifestyleCard(lf, false)}
  ${royaltyCard(incBal, 0, false)}
  <div style="height:18px"></div>
  <section class="card"><h2>My business</h2>
    <div class="row"><span>Direct associates</span><b>${dc.data ?? 0}</b></div>
    <div class="row"><span>Rank</span><b>${esc(RANKS[w.data?.rank_level || 0])}</b></div></section>
  <section class="card"><h2>Notifications</h2>${(n.data || []).map(x => `<div class="row"><div><b>${esc(x.title)}</b><br><span class="note">${esc(x.body)}</span></div><span class="note">${day(x.created_at)}</span></div>`).join("") || '<p class="mut">Nothing new. Updates about orders, pins and payouts appear here.</p>'}</section>`;
}
