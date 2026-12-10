/* OCTO7 | shop.js - products, product page, cart and orders */
const SHOP_TABS = ["All", "Mens", "Womens", "Kids", "Festive", "Clearance"];
const SHOP_TAB_LABEL = {Mens: "Men", Womens: "Women", Festive: "Festive Edits", Clearance: "Stock Clearance"};
const SHOP_MAIN = {Mens: "men", Womens: "women", Kids: "kids", Festive: "festive"};
const SHOP_OFFERS = [["special", "Special Offer"], ["seasonal", "Seasonal Offers"], ["clearance", "Stock Clearance Offer"]];
const SHOP_OFFER_CATS = ["All", "Womens", "Mens", "Kids"];
const SHOP_SORTS = [["new", "What's New"], ["low", "Price: Low to High"], ["high", "Price: High to Low"], ["disc", "Discount"]];
/* offer cards, price chips and age ranges: change the numbers here whenever the rates are decided */
const SHOP_CARDS = [["d", 10, "10% Offer"], ["d", 20, "20% Offer"], ["d", 30, "30% Offer"], ["d", 40, "40% Offer"], ["d", 50, "50% Offer"], ["p", 499, "Below 499"], ["p", 999, "Below 999"]];
const SHOP_CARDS_CLR = [["d", 40, "40% Offer"], ["d", 50, "50% Offer"], ["d", 60, "60% Offer"], ["d", 70, "70% Offer"], ["p", 499, "Below 499"], ["p", 999, "Below 999"]];
const shopCardList = () => shopTab === "Clearance" ? SHOP_CARDS_CLR : SHOP_CARDS;
const SHOP_PRICES = [["Under ₹500", "", 500], ["₹500 - ₹1000", 500, 1000], ["₹1000 - ₹2000", 1000, 2000], ["Above ₹2000", 2000, ""]];
const SHOP_AGES = {Kids: [["0-2", "0 - 2 years"], ["3-5", "3 - 5 years"], ["6-8", "6 - 8 years"], ["9-12", "9 - 12 years"]], Teens: [["13-15", "13 - 15 years"], ["16-19", "16 - 19 years"]]};
const shopFilterNew = () => ({disc: 0, min: "", max: "", sizes: [], colours: [], age: ""});
let shopClr = "Mens", shopTab = "All", shopPath = [], shopOffer = "special", shopOfferCat = "All", shopOpen = null, shopView = "list";
let shopFilter = shopFilterNew(), shopSort = "new";
let shopSel = {size: "", colour: "", qty: 1}, shopLines = [], shopOwner = "";
let shopData = {items: [], orders: [], sw: [], cats: [], links: [], clearanceOn: false};

function shopCss() {
  if ($("#shopCss")) return;
  const st = document.createElement("style"); st.id = "shopCss";
  st.textContent = `
.pills{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.pills::-webkit-scrollbar{display:none}
.pill{flex:0 0 auto;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:999px;padding:8px 16px;font:inherit;cursor:pointer;white-space:nowrap}
.pill.on{background:#1b1e23;color:#fff;border-color:#1b1e23}
.mtabs{position:relative;display:flex;width:100vw;margin:0 0 6px calc(50% - 50vw);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.mtabs::-webkit-scrollbar{display:none}
.mfill{flex:0 0 18px}
.mtabs .mtab{flex:1 0 auto;position:relative;z-index:1;box-sizing:border-box;background:none;border:0;border-bottom:1.5px solid transparent;border-radius:0;padding:7px 22px !important;margin:0 !important;min-height:0 !important;height:auto !important;line-height:1.2;box-shadow:none;font:inherit;font-weight:600;font-size:.8rem;letter-spacing:.1em;text-transform:uppercase;color:inherit;cursor:pointer;white-space:nowrap;-webkit-tap-highlight-color:transparent;touch-action:manipulation;outline:none;user-select:none;-webkit-user-select:none}
.mtabs .mtab.on{font-weight:700}
.mline{position:absolute;left:0;top:0;pointer-events:none;overflow:visible;z-index:2}
.mline path{fill:none;stroke:#1b1e23;stroke-width:1.5;stroke-linejoin:round}
#shopBody{min-height:60vh}
.tiles{display:flex;gap:14px;overflow-x:auto;padding:2px 2px 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tiles::-webkit-scrollbar{display:none}
.tile{flex:0 0 auto;width:84px;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer}
.tile .pimg{width:84px;height:92px;aspect-ratio:auto;border-radius:14px;object-fit:cover;background:linear-gradient(180deg,#f6eefe,#fff)}
.tile .tph{background:linear-gradient(180deg,#f6eefe,#fff)}
.tiles .tile{-webkit-tap-highlight-color:transparent;touch-action:manipulation;outline:none;user-select:none;-webkit-user-select:none}
.tiles .tile,.tiles .tile:hover,.tiles .tile:active,.tiles .tile:focus,.tiles .tile:focus-visible{background:none !important;box-shadow:none !important;border:0 !important;transform:none !important;filter:none !important}
.tiles .tile .tn{background:none !important;box-shadow:none !important;border:0 !important;padding:0 !important}
.pills .pill,.chips .chip{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.tile .tn{font-size:.8rem;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tile.on .tn{color:var(--brand,#c2185b);font-weight:700}
.ocs{display:flex;gap:12px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.ocs::-webkit-scrollbar{display:none}
.oc{flex:0 0 calc((100% - 24px) / 2.5);height:var(--oh,150px);box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border:1px solid var(--tline,#e2e5e9);border-radius:14px;background:linear-gradient(180deg,#fff6dd,#fff);color:inherit;font:inherit;text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.oc b{font-size:1.15rem}
.oc span{font-size:.8rem;color:#8a94a0}
.oc.on{border-color:#1b1e23;box-shadow:0 0 0 1px #1b1e23}
.bbar{position:fixed;left:0;right:0;bottom:0;z-index:50;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--tline,#e2e5e9)}
.bbar button{flex:1;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:10px;padding:10px;font:inherit;font-weight:600;cursor:pointer}
.fsb{display:flex;gap:8px;align-items:center;margin:0 0 8px}
.fsb button{flex:0 0 auto;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:8px;padding:4px 12px;font:inherit;font-size:.8rem;cursor:pointer}
.fsb .cartb{margin-left:auto}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pc{display:flex;flex-direction:column;gap:4px;text-align:left;background:var(--tcard,#fff);border:1px solid var(--tline,#e2e5e9);border-radius:14px;padding:8px;font:inherit;color:inherit;cursor:pointer;min-width:0}
.pc .pn{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-weight:700}
.pp .mrp{font-weight:400;color:#8a94a0;font-size:.85rem}
.pp .off{color:#1a8f4a;font-size:.85rem;font-weight:700}
.pc .oos{color:#d64545;font-weight:700;font-size:.85rem}
.pc.out .pimg{opacity:.45}
.pc.ph{cursor:default}
#v img.pimg{padding:0 !important;box-shadow:none !important}
.pimg{width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:10px;display:block}
.pimg.pph{display:flex;align-items:center;justify-content:center;background:#e9ecef;color:#8a94a0}
.pthb{flex:0 0 auto;width:56px;padding:0;border:2px solid transparent;border-radius:10px;background:none;cursor:pointer}
.pthb.on{border-color:#1b1e23}
.sh3{margin:18px 0 8px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}
.chip.on{background:#1b1e23;color:#fff;border-color:#1b1e23}
.bsb{position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;z-index:1000}
.bs{background:var(--bg,#fff);color:var(--ink,#17171b);width:100%;max-height:85vh;overflow-y:auto;border-radius:18px 18px 0 0;padding:16px 16px 24px;box-sizing:border-box;text-align:left}
.srt{display:flex;justify-content:space-between;width:100%;text-align:left;padding:14px 4px;border:0;border-bottom:1px solid var(--tline,#e2e5e9);background:none;color:inherit;font:inherit;cursor:pointer}
.srt.on{font-weight:700}
`;
  document.head.appendChild(st);
}
const shopImgUrl = p => {
  if (!p) return "";
  if (/^https?:/i.test(p)) return p;
  try { return sb.storage.from("product-images").getPublicUrl(p).data.publicUrl; } catch (_) { return ""; }
};
/* a product can have many photos; the first one is the cover */
const shopPhotos = x => x.image_paths || [];
const shopImgOf = (path, name) => {
  const u = shopImgUrl(path);
  return u ? `<img class="pimg" src="${esc(u)}" alt="${esc(name)}" loading="lazy" onerror="this.style.opacity=0">` : `<span class="pimg pph">${ic("package")}</span>`;
};
const shopImg = x => shopImgOf(shopPhotos(x)[0], x.name);
/* discount: the original price (mrp) struck through, the offer price (price) and the percentage worked out from the two */
const shopOff = x => x.mrp && +x.mrp > +x.price ? Math.round((x.mrp - x.price) / x.mrp * 100) : 0;
const shopPriceHtml = x => { const o = shopOff(x); return `<span class="pp">${inr(x.price)}${o ? ` <s class="mrp">${inr(x.mrp)}</s> <span class="off">${o}% OFF</span>` : ""}</span>`; };
const shopCard = x => `<button class="pc${x.in_stock === false ? " out" : ""}" data-open="${x.id}" type="button">${shopImg(x)}<span class="pn">${esc(x.name)}</span>${shopPriceHtml(x)}${x.in_stock === false ? '<span class="oos">Out of Stock</span>' : ""}</button>`;
/* with no products yet, six empty tiles (3 rows of 2) show so the page does not look empty */
const shopGrid = list => `<div class="pg">${list.length ? list.map(shopCard).join("") : Array(6).fill('<div class="pc ph"><span class="pimg pph"></span><span class="pn">&nbsp;</span><span class="pp">&nbsp;</span></div>').join("")}</div>`;

/* ---- filter and sort ---- */
const shopSorters = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  disc: (a, b) => shopOff(b) - shopOff(a) || a.price - b.price,
  new: (a, b) => String(b.created_at).localeCompare(String(a.created_at))
};
function shopApply(list) {
  const f = shopFilter, min = f.min === "" ? 0 : +f.min, max = f.max === "" ? Infinity : +f.max;
  const r = list.filter(x => {
    const p = +x.price;
    if (p < min || p > max) return false;
    if (f.disc && shopOff(x) < f.disc) return false;
    if (f.age) { const [a, b] = f.age.split("-").map(Number); if (x.age_min == null || x.age_max == null || +x.age_max < a || +x.age_min > b) return false; }
    if (f.sizes.length && !(x.sizes || []).some(s => f.sizes.includes(s))) return false;
    if (f.colours.length && !(x.colours || []).some(c => f.colours.includes(c))) return false;
    return true;
  });
  const s = shopSorters[shopSort];
  return s ? r.slice().sort(s) : r;
}
const shopFilterCount = () => { const f = shopFilter; return (f.disc ? 1 : 0) + (f.min !== "" || f.max !== "" ? 1 : 0) + (f.sizes.length ? 1 : 0) + (f.colours.length ? 1 : 0); };
const shopBar = (full = true) => `<div class="fsb">${full ? `<button id="fbtn" type="button">Filter${shopFilterCount() ? " (" + shopFilterCount() + ")" : ""}</button><button id="sbtn" type="button">Sort</button>` : ""}<button class="cartb" id="goCart" type="button">Cart (${shopLines.reduce((t, l) => t + l.qty, 0)})</button></div>`;
function shopSheet() {
  const m = document.createElement("div"); m.className = "bsb";
  m.innerHTML = '<div class="bs"></div>';
  m.onclick = e => { if (e.target === m) m.remove(); };
  document.body.appendChild(m);
  return m;
}
function shopSortSheet() {
  const m = shopSheet(), box = m.firstChild;
  box.innerHTML = `<h2 style="margin:0 0 6px">Sort by</h2>${SHOP_SORTS.map(([k, l]) => `<button class="srt${k === shopSort ? " on" : ""}" data-s="${k}" type="button"><span>${l}</span><span>${k === shopSort ? "✓" : ""}</span></button>`).join("")}`;
  box.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { shopSort = b.dataset.s; m.remove(); shopPaintBody(); });
}
function shopFilterSheet() {
  const base = shopTab === "Offers" ? shopData.items : shopTabList();
  const sizes = [...new Set(base.flatMap(x => x.sizes || []))], colours = [...new Set(base.flatMap(x => x.colours || []))];
  const d = {disc: shopFilter.disc, min: shopFilter.min, max: shopFilter.max, sizes: [...shopFilter.sizes], colours: [...shopFilter.colours], age: shopFilter.age};
  const m = shopSheet(), box = m.firstChild;
  const chip = (k, v) => `<button class="chip${d[k].includes(v) ? " on" : ""}" data-k="${k}" data-v="${esc(v)}" type="button">${esc(v)}</button>`;
  const sync = () => { d.min = $("#fmin", box).value.trim(); d.max = $("#fmax", box).value.trim(); };
  const paint = () => {
    box.innerHTML = `<h2 style="margin:0 0 6px">Filter</h2>
    <h3 class="sh3">Discount / Offer</h3><div class="chips">${[[0, "Any"], [10, "10% & above"], [25, "25% & above"], [50, "50% & above"], [70, "70% & above"]].map(([v, l]) => `<button class="chip${d.disc === v ? " on" : ""}" data-disc="${v}" type="button">${l}</button>`).join("")}</div>
    <h3 class="sh3">Price range (₹)</h3><div style="display:flex;gap:10px"><input id="fmin" type="number" min="0" inputmode="numeric" placeholder="Min" value="${esc(d.min)}"><input id="fmax" type="number" min="0" inputmode="numeric" placeholder="Max" value="${esc(d.max)}"></div>
    ${sizes.length ? `<h3 class="sh3">Size</h3><div class="chips">${sizes.map(s => chip("sizes", s)).join("")}</div>` : ""}
    ${colours.length ? `<h3 class="sh3">Colour</h3><div class="chips">${colours.map(c => chip("colours", c)).join("")}</div>` : ""}
    <div style="display:flex;gap:10px;margin-top:18px"><button class="btn ghost" id="fclr" type="button">Clear</button><button class="btn" id="fdone" type="button">Apply</button></div>`;
    box.querySelectorAll("[data-disc]").forEach(b => b.onclick = () => { sync(); d.disc = +b.dataset.disc; paint(); });
    box.querySelectorAll("[data-k]").forEach(b => b.onclick = () => {
      sync(); const a = d[b.dataset.k], v = b.dataset.v, i = a.indexOf(v);
      if (i < 0) a.push(v); else a.splice(i, 1);
      paint();
    });
    $("#fclr", box).onclick = () => { shopFilter = shopFilterNew(); m.remove(); shopPaintBody(); };
    $("#fdone", box).onclick = () => { sync(); shopFilter = d; m.remove(); shopPaintBody(); };
  };
  paint();
}

/* entering the shop page always starts at the product list; the cart is kept for the same member */
async function shop() {
  const code = me.member_code;
  if (shopOwner !== code) { shopLines = []; shopOwner = code; }
  shopOpen = null; shopView = "list";
  await shopLoad();
}
async function shopLoad() {
  const [p, o, s, cc, pl] = await Promise.all([
    sb.from("products").select("*").eq("active", true).order("created_at"),
    sb.from("orders").select("*").eq("user_id", me.member_code).order("created_at", {ascending: false}).limit(10),
    sb.from("catalog_switches").select("*").order("sort"),
    sb.from("categories").select("*").order("sort"),
    sb.from("product_categories").select("product_id,category_id")]);
  const sw = s.data || [];
  shopData = {items: p.data || [], orders: o.data || [], sw, cats: cc.data || [], links: pl.data || [], clearanceOn: sw.some(x => x.kind === "clearance" && x.active)};
  shopLines = shopLines.filter(l => { const x = shopData.items.find(i => i.id === l.product_id); return x && x.in_stock !== false; });
  shopRender();
}
function shopRender() {
  shopCss();
  if (!shopTabs().includes(shopTab)) { shopTab = "All"; shopPath = []; }
  if (shopView === "cart") return shopCartView();
  if (shopOpen) {
    const x = shopData.items.find(i => i.id === shopOpen);
    if (x) return shopDetailView(x);
    shopOpen = null;
  }
  $("#v").innerHTML = `<div class="mtabs" id="tabs"><span class="mfill"></span>${shopTabs().map(t => `<button class="mtab${t === shopTab ? " on" : ""}" data-tab="${t}"${t === "Festive" ? '' : ""} type="button">${SHOP_TAB_LABEL[t] || t}</button>`).join("")}<span class="mfill"></span></div>
  <div id="tileBox"></div>
  <div id="shopBody"></div>`;
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { if (shopTab === b.dataset.tab) return; shopTab = b.dataset.tab; shopPath = []; shopFilter = shopFilterNew(); shopPaint(); });
  shopPaint();
}
/* tabs: All always; Men, Women, Kids and Festive Edits only while the admin has them ON */
const shopRow = k => shopData.cats.find(c => c.main_key === k);
const shopKids = id => shopData.cats.filter(c => c.parent_id === id && c.is_active).sort((a, b) => a.sort - b.sort);
const shopTabs = () => SHOP_TABS.filter(t => t === "All" || (t === "Clearance" ? shopData.clearanceOn : shopRow(SHOP_MAIN[t]) && shopRow(SHOP_MAIN[t]).is_active));
const shopNode = () => shopPath.length ? shopData.cats.find(c => c.id === shopPath[shopPath.length - 1]) : shopRow(SHOP_MAIN[shopTab]);
/* All shows every product. Any other tab or tile shows the products of its own tile and of every tile inside it (each product once),
   and below the tiles inside it, so the customer can go deeper step by step */
const shopSub = id => [id, ...shopKids(id).flatMap(k => shopSub(k.id))];
/* which of Mens, Womens, Kids or Teens a product belongs to, from the tiles it is linked to */
const shopRootOf = x => {
  const cats = shopData.cats, MAP = {men: "Mens", women: "Womens", kids: "Kids"};
  for (const l of shopData.links.filter(l => l.product_id === x.id)) {
    let c = cats.find(z => z.id === l.category_id), teen = false, root = null;
    for (; c; c = cats.find(z => z.id === c.parent_id)) { if (c.name === "Teens" && c.parent_id) teen = true; if (!c.parent_id) root = c; }
    if (root && MAP[root.main_key]) return teen && root.main_key === "kids" ? "Teens" : MAP[root.main_key];
  }
  return ["Mens", "Womens", "Kids"].includes(x.catalog_category) ? x.catalog_category : "";
};
const shopTabList = () => {
  if (shopTab === "All") return shopData.items;
  if (shopTab === "Clearance") return shopData.items.filter(x => x.offer_type === "clearance" && shopRootOf(x) === shopClr);
  const n = shopNode();
  if (!n) return [];
  const ids = new Set(shopSub(n.id)), pids = new Set(shopData.links.filter(l => ids.has(l.category_id)).map(l => l.product_id));
  return shopData.items.filter(x => pids.has(x.id));
};
/* a simple picture for every tile; the admin's own picture (Tile pictures) comes first */
const SHOP_ART = {
  "T-Shirts": '<path d="M28 20L40 14Q50 22 60 14L72 20L86 38L75 46L68 39V92H32V39L25 46L14 38Z" fill="#f2a65a"/><path d="M40 14Q50 22 60 14" fill="none" stroke="#d98833" stroke-width="3"/>',
  "Shirts": '<path d="M28 20L40 14Q50 22 60 14L72 20L86 38L75 46L68 39V92H32V39L25 46L14 38Z" fill="#6fa8dc"/><path d="M40 14L50 30L60 14Q50 22 40 14Z" fill="#fff"/><path d="M50 30V92" stroke="#3d78b3" stroke-width="2"/><circle cx="50" cy="48" r="2" fill="#fff"/><circle cx="50" cy="64" r="2" fill="#fff"/><circle cx="50" cy="80" r="2" fill="#fff"/>',
  "Jeans": '<path d="M30 12H70L77 100H55L50 46L45 100H23Z" fill="#4a76b8"/><path d="M30 20H70" stroke="#2f5a94" stroke-width="3"/><path d="M50 22V46" stroke="#2f5a94" stroke-width="2"/>',
  "Kurtas": '<path d="M34 12Q50 24 66 12L80 28L72 38L69 32L73 100H27L31 32L28 38L20 28Z" fill="#e0b030"/><path d="M50 20V50" stroke="#b88a10" stroke-width="3"/><path d="M31 64H69" stroke="#b88a10" stroke-width="2" stroke-dasharray="3 3"/>',
  "Sarees": '<path d="M40 12Q50 8 60 12L63 40L80 102H20L37 40Z" fill="#c2185b"/><path d="M38 16L64 56L72 102" fill="none" stroke="#f5c542" stroke-width="6" stroke-linecap="round"/><path d="M24 98H78" stroke="#f5c542" stroke-width="3"/>',
  "Churidars": '<path d="M30 10Q50 20 70 10L82 26L72 34L69 58H31L28 34L18 26Z" fill="#8e5bd0"/><path d="M33 58H48L46 100H37Z M52 58H67L63 100H54Z" fill="#b48ee6"/><path d="M36 84Q42 88 47 84M55 84Q60 88 64 84" stroke="#8e5bd0" stroke-width="2" fill="none"/>',
  "Sports Wear": '<path d="M28 20L40 14L50 24L60 14L72 20L86 38L75 46L68 39V92H32V39L25 46L14 38Z" fill="#2fb170"/><path d="M32 40V92M68 40V92" stroke="#fff" stroke-width="4"/><path d="M40 14L50 24L60 14" fill="none" stroke="#fff" stroke-width="3"/>',
  "Casuals": '<path d="M28 24L40 16Q50 28 60 16L72 24L88 52L78 58L70 48V94H30V48L22 58L12 52Z" fill="#b0825a"/><path d="M40 16Q50 6 60 16Q50 30 40 16Z" fill="#8a6240"/><path d="M38 70H62V84H38Z" fill="none" stroke="#8a6240" stroke-width="3"/>',
  "Formal Shirts": '<path d="M28 20L40 14Q50 22 60 14L72 20L86 38L75 46L68 39V92H32V39L25 46L14 38Z" fill="#e8edf3"/><path d="M40 14L50 30L60 14Q50 22 40 14Z" fill="#fff" stroke="#9aa7b5" stroke-width="1.5"/><path d="M50 30V92" stroke="#9aa7b5" stroke-width="2"/><path d="M50 30L46 44L50 52L54 44Z" fill="#1b1e23"/>',
  "Shorts": '<path d="M26 26H74L80 70H55L50 50L45 70H20Z" fill="#26a69a"/><path d="M26 32H74" stroke="#17766d" stroke-width="3"/><path d="M50 34V50" stroke="#17766d" stroke-width="2"/>',
  "Track Pants": '<path d="M32 12H68L74 100H56L50 46L44 100H26Z" fill="#455a64"/><path d="M32 20H68" stroke="#263238" stroke-width="3"/><path d="M33 22L29 98M67 22L71 98" stroke="#fff" stroke-width="2.5"/>',
  "Festive Edits": '<path d="M24 44H76V92H24Z" fill="#d81b60"/><path d="M20 34H80V46H20Z" fill="#f06292"/><path d="M50 34V92" stroke="#f5c542" stroke-width="7"/><path d="M50 34Q34 14 30 28Q32 38 50 34Q68 38 70 28Q66 14 50 34Z" fill="#f5c542"/>',
  "Combo": '<g transform="translate(-6 8) scale(.62)"><path d="M28 20L40 14Q50 22 60 14L72 20L86 38L75 46L68 39V92H32V39L25 46L14 38Z" fill="#f2a65a"/></g><g transform="translate(40 14) scale(.62)"><path d="M30 12H70L77 100H55L50 46L45 100H23Z" fill="#4a76b8"/></g><path d="M50 8V22M43 15H57" stroke="#c2185b" stroke-width="4" stroke-linecap="round"/>',
  "Girls": '<path d="M38 12H62L60 36L82 100H18L40 36Z" fill="#f06292"/><path d="M38 12Q50 24 62 12" fill="none" stroke="#c2185b" stroke-width="3"/><path d="M34 64H66" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"/>',
  "Boys": '<path d="M30 12L40 8Q50 16 60 8L70 12L80 28L71 34L68 28V54H32V28L29 34L20 28Z" fill="#42a5f5"/><path d="M32 54H68L72 94H54L50 70L46 94H28Z" fill="#1e5aa8"/>',
  "Infants": '<path d="M32 20Q50 30 68 20L82 32L72 42L68 38V74Q68 92 50 92Q32 92 32 74V38L28 42L18 32Z" fill="#ffd54f"/><circle cx="42" cy="82" r="2" fill="#f9a825"/><circle cx="50" cy="84" r="2" fill="#f9a825"/><circle cx="58" cy="82" r="2" fill="#f9a825"/>',
  "Teens": '<path d="M30 14Q50 22 70 14L88 30L80 70H70V94H30V70H20L12 30Z" fill="#5c6bc0"/><path d="M50 20V94" stroke="#fff" stroke-width="2"/><path d="M12 30L20 70M88 30L80 70" stroke="#e8eaf6" stroke-width="5"/>'
};
const shopArtUrl = n => SHOP_ART[n] ? "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110">${SHOP_ART[n]}</svg>`) : "";
const shopTileKey = (cat, name) => `tiles/${cat}_${String(name).replace(/[^A-Za-z0-9]/g, "")}.webp`;
/* tile pictures: the built-in picture shows at once; the admin's own picture (Tile pictures) replaces it as soon as it is known to exist.
   What is known is remembered, so a tab change never shows a blank or a changing picture. */
const shopTilePics = {};
const shopTileUrls = n => (shopTab === "All" ? ["Womens", "Mens", "Kids"] : shopTab === "Festive" ? [] : [shopTab]).map(c => shopImgUrl(shopTileKey(c, n))).filter(Boolean);
const shopTileBest = n => shopTileUrls(n).find(u => shopTilePics[u] === true) || shopArtUrl(n);
function shopTileProbe(n) {
  shopTileUrls(n).forEach(u => {
    if (u in shopTilePics) return;
    shopTilePics[u] = "p";
    const im = new Image();
    im.onload = () => { shopTilePics[u] = true; shopTileRefresh(); };
    im.onerror = () => { shopTilePics[u] = false; };
    im.src = u;
  });
}
function shopTileRefresh() {
  document.querySelectorAll("#tileBox img[data-n]").forEach(im => {
    const u = shopTileBest(im.dataset.n);
    if (u && im.getAttribute("src") !== u) im.src = u;
  });
}
function shopTilesHtml() {
  if (shopTab === "All") return "";
  const n = shopNode(); if (!n) return "";
  const tn = shopTeen();
  if (tn) {
    /* Teens: Boys / Girls tabs, then Ethnic / Western, then a row of small cards that go deeper step by step */
    const i = shopPath.indexOf(tn.id), gen = shopPath[i + 1], grp = shopPath[i + 2];
    const pills = (list, sel, attr) => `<div class="pills">${list.map(g => `<button class="pill${g.id === sel ? " on" : ""}" ${attr}="${g.id}" type="button">${esc(g.name)}</button>`).join("")}</div>`;
    let h = `<div class="fsb" style="margin-bottom:6px"><button id="tback" type="button">← Back</button><b>Teens</b></div>` + pills(shopKids(tn.id), gen, "data-gen");
    if (gen) h += pills(shopKids(gen), grp, "data-grp");
    if (grp) {
      const bl = shopMiniLen(), base = shopPath[bl - 1];
      h += `<div class="tiles">${shopKids(base).map(k => shopTileBtn(k, `data-mini="${k.id}"`, shopPath[bl] === k.id)).join("")}</div>`;
    }
    return h;
  }
  const kids = shopKids(n.id);
  const head = shopTab === "Festive" && !shopPath.length && n.heading ? `<h2 class="sh3" style="margin-top:4px">${esc(n.heading)}</h2>` : "";
  const back = shopPath.length ? `<div class="fsb" style="margin-bottom:6px"><button id="tback" type="button">← Back</button><b>${esc(n.name)}</b></div>` : "";
  if (!kids.length) return head + back;
  return head + back + `<div class="tiles">${kids.map(k => shopTileBtn(k, `data-cat="${k.id}"`, false)).join("")}</div>`;
}
/* how much of the path is the base of the small cards: the chosen group, or the last chosen card when it has cards inside */
const shopMiniLen = () => { const t = shopTeen(), i = shopPath.indexOf(t.id), last = shopPath[shopPath.length - 1]; return shopPath.length > i + 3 && !shopKids(last).length ? shopPath.length - 1 : shopPath.length; };
const shopTeen = () => shopTab === "Kids" ? shopPath.map(id => shopData.cats.find(c => c.id === id)).find(c => c && c.name === "Teens") : null;
function shopTileBtn(k, attr, on) {
  shopTileProbe(k.name);
  const u = shopTileBest(k.name);
  const pic = u ? `<img class="pimg" data-n="${esc(k.name)}" src="${esc(u)}" alt="">` : '<span class="pimg tph"></span>';
  return `<button class="tile${on ? " on" : ""}" ${attr} type="button">${pic}<span class="tn">${esc(k.name)}</span></button>`;
}
/* one sideways row of offer cards (2 and a half show at once), then price chips */
function shopCardsHtml() {
  const f = shopFilter, pOn = (a, b) => f.min === a && f.max === b;
  return `<div class="ocs">${shopCardList().map(([k, v, t], i) => `<button class="oc${(k === "d" ? f.disc === v : (f.min === "" && +f.max === v)) ? " on" : ""}" data-oc="${i}" type="button"><b>${t}</b><span>${k === "d" ? "and above" : "pay less"}</span></button>`).join("")}</div>
  <div class="pills"><button class="pill" data-cats="1" type="button">Categories</button>${SHOP_PRICES.map(([l, a, b], i) => `<button class="pill${pOn(a, b) ? " on" : ""}" data-pr="${i}" type="button">${l}</button>`).join("")}</div>`;
}
/* Kids and Teens: Age and Sort sit at the bottom of the screen; the page has room under the last cards */
const shopAgeList = () => SHOP_AGES[(shopTab === "Clearance" ? shopClr === "Teens" : shopTeen()) ? "Teens" : "Kids"];
const shopAgeBar = () => { const a = shopAgeList().find(z => z[0] === shopFilter.age); return `<div style="height:70px"></div><div class="bbar"><button id="agebtn" type="button">Age${a ? ": " + a[1] : ""}</button><button id="sbtn2" type="button">Sort</button></div>`; };
function shopAgeSheet() {
  const m = shopSheet(), box = m.firstChild;
  box.innerHTML = `<h2 style="margin:0 0 6px">Age</h2>${[["", "All ages"], ...shopAgeList()].map(([k, l]) => `<button class="srt${k === shopFilter.age ? " on" : ""}" data-a="${k}" type="button"><span>${l}</span><span>${k === shopFilter.age ? "✓" : ""}</span></button>`).join("")}`;
  box.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { shopFilter.age = b.dataset.a; m.remove(); shopPaintBody(); });
}
function shopBodyHtml() {
  const I = shopData.items;
  if (shopTab !== "Offers") {
    const list = shopApply(shopTabList());
    const top = ["Mens", "Womens", "Kids", "Clearance"].includes(shopTab) ? shopCardsHtml() : "";
    const bottom = shopTab === "Kids" || (shopTab === "Clearance" && (shopClr === "Kids" || shopClr === "Teens")) ? shopAgeBar() : "";
    const clr = shopTab === "Clearance" ? `<div class="pills">${[["Mens", "Men"], ["Womens", "Women"], ["Kids", "Kids"], ["Teens", "Teens"]].map(([k, l]) => `<button class="pill${k === shopClr ? " on" : ""}" data-clr="${k}" type="button">${l}</button>`).join("")}</div>` : "";
    return clr + top + shopBar() + shopGrid(list) + bottom;
  }
  /* Offers: Special Offer is the default, Seasonal Offers shows only the headings the admin has turned ON, Stock Clearance only when it is ON;
     the customer can narrow every offer list to Womens, Mens or Kids */
  const tabs = SHOP_OFFERS.filter(([k]) => k !== "clearance" || shopData.clearanceOn);
  if (!tabs.some(([k]) => k === shopOffer)) shopOffer = "special";
  const pills = `<div class="pills">${tabs.map(([k, l]) => `<button class="pill${k === shopOffer ? " on" : ""}" data-off="${k}" type="button">${l}</button>`).join("")}</div>`;
  const catPills = `<div class="pills">${SHOP_OFFER_CATS.map(c => `<button class="pill${c === shopOfferCat ? " on" : ""}" data-ocat="${c}" type="button">${SHOP_TAB_LABEL[c] || c}</button>`).join("")}</div>`;
  const inCat = list => shopApply(shopOfferCat === "All" ? list : list.filter(x => x.catalog_category === shopOfferCat || x.catalog_category === "All"));
  let body = "";
  if (shopOffer === "special") body = shopGrid(inCat(I.filter(x => x.offer_type === "special")));
  else if (shopOffer === "clearance") body = shopGrid(inCat(I.filter(x => x.offer_type === "clearance")));
  else {
    const on = shopData.sw.filter(s => s.kind === "season" && s.active);
    const secs = on.map(s => [s, inCat(I.filter(x => x.offer_type === "seasonal" && x.season_key === s.key))]).filter(([, l]) => l.length);
    body = secs.length ? secs.map(([s, l]) => `<h3 class="sh3">${esc(s.heading)}</h3>${shopGrid(l)}`).join("") : (on.length ? '<p class="mut">No products here yet.</p>' : '<p class="mut">No seasonal offers right now.</p>');
  }
  return pills + catPills + shopBar() + body;
}
/* the tiles are painted apart from the list so that a tile tap does not reset their sideways scroll */
function shopPaintTiles(keep) {
  const box = $("#tileBox"), old = $(".tiles", box), sl = old ? old.scrollLeft : 0;
  box.innerHTML = shopTilesHtml();
  if (keep && $(".tiles", box)) $(".tiles", box).scrollLeft = sl;
  const tn = shopTeen(), ti = tn ? shopPath.indexOf(tn.id) : -1, again = () => { shopFilter = shopFilterNew(); shopPaintTiles(true); shopPaintBody(); };
  box.querySelectorAll("[data-gen]").forEach(b => b.onclick = () => { shopPath = shopPath[ti + 1] === b.dataset.gen ? shopPath.slice(0, ti + 1) : [...shopPath.slice(0, ti + 1), b.dataset.gen]; shopFilter = shopFilterNew(); shopPaintTiles(); shopPaintBody(); });
  box.querySelectorAll("[data-grp]").forEach(b => b.onclick = () => { shopPath = shopPath[ti + 2] === b.dataset.grp ? shopPath.slice(0, ti + 2) : [...shopPath.slice(0, ti + 2), b.dataset.grp]; shopFilter = shopFilterNew(); shopPaintTiles(); shopPaintBody(); });
  box.querySelectorAll("[data-mini]").forEach(b => b.onclick = () => { const bl = shopMiniLen(); shopPath = shopPath[bl] === b.dataset.mini ? shopPath.slice(0, bl) : [...shopPath.slice(0, bl), b.dataset.mini]; again(); });
  box.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => { shopPath.push(b.dataset.cat); shopFilter = shopFilterNew(); shopPaintTiles(); shopPaintBody(); });
  const tb = $("#tback", box);
  if (tb) tb.onclick = () => { if (tn) shopPath = shopPath.slice(0, ti); else shopPath.pop(); shopFilter = shopFilterNew(); shopPaintTiles(); shopPaintBody(); };
}
/* the line under the tabs is one single smooth path: along the bottom, an S-curve up, along the top of the chosen tab, an S-curve down, and on along the bottom */
function shopDrawTabs(slide) {
  const bar = $("#tabs"), on = bar && bar.querySelector(".mtab.on");
  if (!bar || !on) return;
  const NS = "http://www.w3.org/2000/svg";
  let svg = bar.querySelector(".mline");
  if (!svg) { svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "mline"); svg.setAttribute("aria-hidden", "true"); svg.appendChild(document.createElementNS(NS, "path")); bar.appendChild(svg); }
  const w = Math.max(bar.scrollWidth, bar.clientWidth), h = bar.clientHeight, l = on.offsetLeft, r = l + on.offsetWidth, W = 18, c = W / 2, yt = 0.75, yb = h - 0.75;
  svg.style.width = w + "px"; svg.style.height = h + "px";
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.firstChild.setAttribute("d", `M0 ${yb}H${l - W}C${l - c} ${yb} ${l - c} ${yt} ${l} ${yt}H${r}C${r + c} ${yt} ${r + c} ${yb} ${r + W} ${yb}H${w}`);
  /* the chosen tab slides to the middle when the bar is wider than the screen */
  if (slide) bar.scrollTo({left: Math.max(0, l - (bar.clientWidth - on.offsetWidth) / 2), behavior: "smooth"});
}
window.addEventListener("resize", () => shopDrawTabs());
function shopPaint() {
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === shopTab));
  shopDrawTabs(true);
  shopPaintTiles();
  shopPaintBody();
}
function shopPaintBody() {
  const body = $("#shopBody");
  body.innerHTML = shopBodyHtml();
  body.querySelectorAll("[data-open]").forEach(b => b.onclick = () => {
    const x = shopData.items.find(i => i.id === b.dataset.open);
    if (!x) return;
    shopOpen = x.id;
    shopSel = {size: (x.sizes || []).length === 1 ? x.sizes[0] : "", colour: (x.colours || []).length === 1 ? x.colours[0] : "", qty: 1};
    shopRender(); window.scrollTo(0, 0);
  });
  body.querySelectorAll("[data-off]").forEach(b => b.onclick = () => { shopOffer = b.dataset.off; shopPaintBody(); });
  body.querySelectorAll("[data-ocat]").forEach(b => b.onclick = () => { shopOfferCat = b.dataset.ocat; shopPaintBody(); });
  body.querySelectorAll("[data-clr]").forEach(b => b.onclick = () => { shopClr = b.dataset.clr; shopFilter = shopFilterNew(); shopPaintBody(); });
  body.querySelectorAll("[data-oc]").forEach(b => b.onclick = () => {
    const [k, v] = shopCardList()[+b.dataset.oc];
    if (k === "d") shopFilter.disc = shopFilter.disc === v ? 0 : v;
    else if (shopFilter.min === "" && +shopFilter.max === v) shopFilter.max = ""; else { shopFilter.min = ""; shopFilter.max = v; }
    shopPaintBody();
  });
  body.querySelectorAll("[data-pr]").forEach(b => b.onclick = () => {
    const [, a, z] = SHOP_PRICES[+b.dataset.pr];
    if (shopFilter.min === a && shopFilter.max === z) { shopFilter.min = ""; shopFilter.max = ""; } else { shopFilter.min = a; shopFilter.max = z; }
    shopPaintBody();
  });
  const cb = $("[data-cats]", body); if (cb) cb.onclick = () => $("#tileBox").scrollIntoView({behavior: "smooth", block: "start"});
  const ab = $("#agebtn", body); if (ab) ab.onclick = shopAgeSheet;
  const s2 = $("#sbtn2", body); if (s2) s2.onclick = shopSortSheet;
  const oc = $(".ocs", body), pc = $(".pc", body); if (oc && pc) oc.style.setProperty("--oh", pc.offsetHeight + "px");
  const fb = $("#fbtn", body); if (fb) fb.onclick = shopFilterSheet;
  const so = $("#sbtn", body); if (so) so.onclick = shopSortSheet;
  const gc = $("#goCart", body); if (gc) gc.onclick = () => { shopView = "cart"; shopRender(); window.scrollTo(0, 0); };
}

/* the page of one product: photos, size, colour and quantity are chosen here, then Add to cart or Buy now */
function shopDetailView(x) {
  const sizes = x.sizes || [], colours = x.colours || [], photos = shopPhotos(x), out = x.in_stock === false;
  const chips = (list, key, cur) => `<div class="chips">${list.map(s => `<button class="chip${s === cur ? " on" : ""}" data-${key}="${esc(s)}" type="button">${esc(s)}</button>`).join("")}</div>`;
  $("#v").innerHTML = `<button class="link" id="sb" type="button">← Back to products</button>
  <div class="card" style="margin-top:8px"><div id="mainBox">${shopImg(x)}</div>
    ${photos.length > 1 ? `<div class="pills" id="thumbs" style="padding-top:10px">${photos.map((p, i) => `<button class="pthb${i === 0 ? " on" : ""}" data-ph="${i}" type="button"><img class="pimg" src="${esc(shopImgUrl(p))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
    <h2 style="margin:12px 0 4px">${esc(x.name)}</h2><div style="font-size:1.1rem">${shopPriceHtml(x)}</div>${x.is_combo ? '<span class="tag">Combo</span>' : ""}
    ${x.description ? `<p class="note" style="margin:8px 0 0">${esc(x.description)}</p>` : ""}
    ${x.is_combo && x.combo_items ? `<p style="margin:10px 0 0"><b>This combo includes</b><br><span class="note">${esc(x.combo_items)}</span></p>` : ""}
    ${out ? '<p style="margin:14px 0 0;color:#d64545;font-weight:700">Out of Stock</p><button class="btn" type="button" disabled style="margin-top:12px">Out of Stock</button>' : `
    ${sizes.length ? `<p class="note" style="margin:14px 0 6px">Size</p>${chips(sizes, "size", shopSel.size)}` : ""}
    ${colours.length ? `<p class="note" style="margin:14px 0 6px">Colour</p>${chips(colours, "colour", shopSel.colour)}` : ""}
    <div class="row" style="border:0;padding:14px 0 0"><span>Quantity</span><div class="qty"><button data-d="-1" type="button" aria-label="Less">−</button><span id="dq">${shopSel.qty}</span><button data-d="1" type="button" aria-label="More">+</button></div></div>
    <button class="btn" id="ac" type="button" style="margin-top:12px">Add to cart</button>
    <button class="btn" id="bn" type="button" style="margin-top:8px">Buy now</button>`}</div>`;
  $("#sb").onclick = () => { shopOpen = null; shopRender(); window.scrollTo(0, 0); };
  $("#v").querySelectorAll("[data-ph]").forEach(b => b.onclick = () => {
    $("#mainBox").innerHTML = shopImgOf(photos[+b.dataset.ph], x.name);
    $("#v").querySelectorAll("[data-ph]").forEach(c => c.classList.toggle("on", c === b));
  });
  if (out) return;
  const pick = (key, field) => $("#v").querySelectorAll(`[data-${key}]`).forEach(b => b.onclick = () => {
    shopSel[field] = b.dataset[key];
    $("#v").querySelectorAll(`[data-${key}]`).forEach(c => c.classList.toggle("on", c === b));
  });
  pick("size", "size"); pick("colour", "colour");
  $("#v").querySelectorAll(".qty button").forEach(b => b.onclick = () => {
    shopSel.qty = Math.max(1, Math.min(100, shopSel.qty + +b.dataset.d));
    $("#dq").textContent = shopSel.qty;
  });
  const addLine = () => {
    if (sizes.length && !shopSel.size) { toast("Choose a size.", true); return false; }
    if (colours.length && !shopSel.colour) { toast("Choose a colour.", true); return false; }
    const size = sizes.length ? shopSel.size : "", colour = colours.length ? shopSel.colour : "";
    const l = shopLines.find(z => z.product_id === x.id && z.size === size && z.colour === colour);
    if (l) l.qty = Math.min(100, l.qty + shopSel.qty); else shopLines.push({product_id: x.id, size, colour, qty: shopSel.qty});
    return true;
  };
  $("#ac").onclick = () => { if (addLine()) toast("Added to cart."); };
  $("#bn").onclick = () => { if (addLine()) { shopOpen = null; shopView = "cart"; shopRender(); window.scrollTo(0, 0); } };
}

/* the cart: every line keeps its own size and colour; Place order sends all lines together */
function shopCartView() {
  const find = id => shopData.items.find(i => i.id === id);
  const total = shopLines.reduce((s, l) => s + l.qty * (+find(l.product_id)?.price || 0), 0);
  $("#v").innerHTML = `<button class="link" id="sb" type="button">← Back to products</button><h2>My cart</h2>
  ${shopLines.map((l, i) => {
    const x = find(l.product_id), opt = [l.size && "Size " + l.size, l.colour].filter(Boolean).map(esc).join(", ");
    return `<div class="card"><div class="row" style="border:0;padding:0"><div><b>${esc(x.name)}</b>${opt ? `<br><span class="note">${opt}</span>` : ""}<br><b>${inr(x.price * l.qty)}</b></div>
      <div class="qty"><button data-i="${i}" data-d="-1" type="button" aria-label="Less">−</button><span>${l.qty}</span><button data-i="${i}" data-d="1" type="button" aria-label="More">+</button></div></div>
      <button class="link" data-rm="${i}" type="button">Remove</button></div>`;
  }).join("") || '<p class="mut">Your cart is empty.</p>'}
  ${shopLines.length ? `<div class="card"><div class="row" style="border:0"><span>Order total</span><b>${inr(total)}</b></div><button class="btn" id="po" type="button">Place order</button>
  <p class="note" style="margin-top:8px">The company confirms your order after payment and updates its status here.</p></div>` : ""}
  <h2>My orders</h2><div class="card">${shopData.orders.map(x => `<div class="row"><span>${day(x.created_at)}</span><span class="tag">${STATUS[x.status] || x.status}</span><b>${inr(x.net_amount)}</b></div>`).join("") || '<p class="mut">You have not placed an order yet.</p>'}</div>`;
  $("#sb").onclick = () => { shopView = "list"; shopRender(); window.scrollTo(0, 0); };
  $("#v").querySelectorAll(".qty button").forEach(b => b.onclick = () => {
    const l = shopLines[+b.dataset.i]; if (!l) return;
    l.qty = Math.min(100, l.qty + +b.dataset.d);
    if (l.qty < 1) shopLines.splice(+b.dataset.i, 1);
    shopCartView();
  });
  $("#v").querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { shopLines.splice(+b.dataset.rm, 1); shopCartView(); });
  const po = $("#po");
  if (po) po.onclick = () => act(po, async () => {
    if (!shopLines.length) { toast("Choose at least one product.", true); return; }
    const items = shopLines.map(l => ({product_id: l.product_id, qty: l.qty, size: l.size || null, colour: l.colour || null}));
    await call(sb.rpc("place_cart_order", {p_items: items}));
    shopLines = []; toast("Order placed."); await shopLoad();
  });
}
