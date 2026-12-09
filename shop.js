/* OCTO7 | shop.js - products, product page, cart and orders */
const SHOP_TABS = ["All", "Mens", "Womens", "Kids"];
const SHOP_TAB_LABEL = {Mens: "Men", Womens: "Women"};
/* the small swipeable tiles of every tab; "Combo" shows the products marked as a combo, the others match products.item_type */
const SHOP_ITEMS = (() => {
  const w = ["Sarees", "Churidars", "T-Shirts", "Kurtas", "Sports Wear", "Casuals"],
    m = ["Shirts", "T-Shirts", "Jeans", "Sports Wear", "Casuals"],
    k = ["Girls", "Boys", "Infants", "Teens", "Sports Wear", "Casuals"];
  return {Womens: [...w, "Combo"], Mens: [...m, "Combo"], Kids: [...k, "Combo"], All: [...new Set([...w, ...m, ...k])].concat("Combo")};
})();
const SHOP_OFFERS = [["special", "Special Offer"], ["seasonal", "Seasonal Offers"], ["clearance", "Stock Clearance Offer"]];
const SHOP_OFFER_CATS = ["All", "Womens", "Mens", "Kids"];
const SHOP_SORTS = [["", "Recommended"], ["new", "Newest First"], ["low", "Price: Low to High"], ["high", "Price: High to Low"], ["disc", "Discount: High to Low"]];
const shopFilterNew = () => ({disc: 0, min: "", max: "", sizes: [], colours: []});
let shopTab = "All", shopItem = "", shopOffer = "special", shopOfferCat = "All", shopOpen = null, shopView = "list";
let shopFilter = shopFilterNew(), shopSort = "";
let shopSel = {size: "", colour: "", qty: 1}, shopLines = [], shopOwner = "";
let shopData = {items: [], orders: [], sw: [], clearanceOn: false};

function shopCss() {
  if ($("#shopCss")) return;
  const st = document.createElement("style"); st.id = "shopCss";
  st.textContent = `
.shh{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-bottom:4px}
.pills{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.pills::-webkit-scrollbar{display:none}
.pill{flex:0 0 auto;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:999px;padding:8px 16px;font:inherit;cursor:pointer;white-space:nowrap}
.pill.on{background:#1b1e23;color:#fff;border-color:#1b1e23}
.mtabs{display:flex;margin:0 0 12px}
.mtab{flex:1;background:none;border:0;border-bottom:1.5px solid #1b1e23;padding:12px 2px;font:inherit;font-weight:600;font-size:.9rem;letter-spacing:.12em;text-transform:uppercase;color:inherit;cursor:pointer}
.mtab.on{border:1.5px solid #1b1e23;border-bottom:0;border-radius:18px 18px 0 0;padding-bottom:13.5px;font-weight:700}
.tiles{display:flex;gap:14px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.tiles::-webkit-scrollbar{display:none}
.tile{flex:0 0 auto;width:84px;display:flex;flex-direction:column;align-items:center;gap:6px;background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer}
.tile .pimg{width:84px;height:92px;aspect-ratio:auto;border-radius:14px;object-fit:cover;background:transparent}
.tile .tph{background:linear-gradient(180deg,#f6eefe,#fff)}
.tile .tn{font-size:.8rem;max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tile.on .tn{color:var(--brand,#c2185b);font-weight:700}
.fsb{display:flex;gap:10px;margin:2px 0 12px}
.fsb button{flex:1;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:10px;padding:10px;font:inherit;cursor:pointer}
.cnt{font-size:.85rem;opacity:.7;margin:0 0 8px}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pc{display:flex;flex-direction:column;gap:4px;text-align:left;background:var(--tcard,#fff);border:1px solid var(--tline,#e2e5e9);border-radius:14px;padding:8px;font:inherit;color:inherit;cursor:pointer;min-width:0}
.pc .pn{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pp{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;font-weight:700}
.pp .mrp{font-weight:400;color:#8a94a0;font-size:.85rem}
.pp .off{color:#1a8f4a;font-size:.85rem;font-weight:700}
.pc .oos{color:#d64545;font-weight:700;font-size:.85rem}
.pc.out .pimg{opacity:.45}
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
const shopGrid = list => list.length ? `<div class="pg">${list.map(shopCard).join("")}</div>` : '<p class="mut">No products here yet.</p>';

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
    if (f.sizes.length && !(x.sizes || []).some(s => f.sizes.includes(s))) return false;
    if (f.colours.length && !(x.colours || []).some(c => f.colours.includes(c))) return false;
    return true;
  });
  const s = shopSorters[shopSort];
  return s ? r.slice().sort(s) : r;
}
const shopFilterCount = () => { const f = shopFilter; return (f.disc ? 1 : 0) + (f.min !== "" || f.max !== "" ? 1 : 0) + (f.sizes.length ? 1 : 0) + (f.colours.length ? 1 : 0); };
const shopBar = () => `<div class="fsb"><button id="fbtn" type="button">Filter${shopFilterCount() ? " (" + shopFilterCount() + ")" : ""}</button><button id="sbtn" type="button">Sort${shopSort ? ": " + esc(SHOP_SORTS.find(s => s[0] === shopSort)[1]) : ""}</button></div>`;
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
  const d = {disc: shopFilter.disc, min: shopFilter.min, max: shopFilter.max, sizes: [...shopFilter.sizes], colours: [...shopFilter.colours]};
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
  const [p, o, s] = await Promise.all([
    sb.from("products").select("*").eq("active", true).order("created_at"),
    sb.from("orders").select("*").eq("user_id", me.member_code).order("created_at", {ascending: false}).limit(10),
    sb.from("catalog_switches").select("*").order("sort")]);
  const sw = s.data || [];
  shopData = {items: p.data || [], orders: o.data || [], sw, clearanceOn: sw.some(x => x.kind === "clearance" && x.active)};
  shopLines = shopLines.filter(l => { const x = shopData.items.find(i => i.id === l.product_id); return x && x.in_stock !== false; });
  shopRender();
}
function shopRender() {
  shopCss();
  if (shopView === "cart") return shopCartView();
  if (shopOpen) {
    const x = shopData.items.find(i => i.id === shopOpen);
    if (x) return shopDetailView(x);
    shopOpen = null;
  }
  const n = shopLines.reduce((s, l) => s + l.qty, 0);
  $("#v").innerHTML = `<div class="shh"><button class="link" id="goCart" type="button">Cart (${n})</button></div>
  <div class="mtabs" id="tabs">${SHOP_TABS.map(t => `<button class="mtab${t === shopTab ? " on" : ""}" data-tab="${t}" type="button">${SHOP_TAB_LABEL[t] || t}</button>`).join("")}</div>
  <div id="tileBox"></div>
  <div id="shopBody"></div>`;
  $("#goCart").onclick = () => { shopView = "cart"; shopRender(); window.scrollTo(0, 0); };
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { shopTab = b.dataset.tab; shopItem = ""; shopFilter = shopFilterNew(); shopPaint(); });
  shopPaint();
}
/* the products of the chosen main tab; a product of category All is listed under Womens, Mens and Kids too */
const shopTabList = () => shopTab === "All" ? shopData.items : shopData.items.filter(x => x.catalog_category === shopTab || x.catalog_category === "All");
const shopMatchItem = (x, n) => n === "Combo" ? !!x.is_combo : x.item_type === n;
const shopTileKey = (cat, name) => `tiles/${cat}_${String(name).replace(/[^A-Za-z0-9]/g, "")}.webp`;
function shopTileNext(img) {
  const a = JSON.parse(img.dataset.srcs || "[]"), i = +(img.dataset.i || 0) + 1;
  if (i < a.length) { img.dataset.i = i; img.src = a[i]; return; }
  const s = document.createElement("span"); s.className = "pimg tph"; img.replaceWith(s);
}
function shopTilesHtml() {
  const names = SHOP_ITEMS[shopTab];
  if (!names) return "";
  const list = shopTabList();
  return `<div class="tiles">${names.map(n => {
    const p = list.find(x => shopMatchItem(x, n) && shopPhotos(x).length);
    const cats = shopTab === "All" ? ["Womens", "Mens", "Kids"] : [shopTab];
    const srcs = cats.map(c => shopImgUrl(shopTileKey(c, n))).concat(p ? [shopImgUrl(shopPhotos(p)[0])] : []).filter(Boolean);
    const pic = srcs.length ? `<img class="pimg" data-srcs="${esc(JSON.stringify(srcs))}" src="${esc(srcs[0])}" alt="" loading="lazy" onerror="shopTileNext(this)">` : '<span class="pimg tph"></span>';
    return `<button class="tile${n === shopItem ? " on" : ""}" data-item="${esc(n)}" type="button">${pic}<span class="tn">${esc(n)}</span></button>`;
  }).join("")}</div>`;
}
function shopBodyHtml() {
  const I = shopData.items;
  if (shopTab !== "Offers") {
    /* each product is listed once; a tile only narrows the same list to that item */
    if (!I.length) return '<p class="mut">No products are listed yet. Please check back soon.</p>';
    const list = shopApply(shopTabList().filter(x => !shopItem || shopMatchItem(x, shopItem)));
    return shopBar() + `<p class="cnt">${list.length} item${list.length === 1 ? "" : "s"}</p>` + shopGrid(list);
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
function shopPaintTiles() {
  const box = $("#tileBox");
  box.innerHTML = shopTilesHtml();
  box.querySelectorAll("[data-item]").forEach(b => b.onclick = () => {
    shopItem = shopItem === b.dataset.item ? "" : b.dataset.item;
    box.querySelectorAll("[data-item]").forEach(c => c.classList.toggle("on", c.dataset.item === shopItem));
    shopPaintBody();
  });
}
function shopPaint() {
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === shopTab));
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
  const fb = $("#fbtn", body); if (fb) fb.onclick = shopFilterSheet;
  const so = $("#sbtn", body); if (so) so.onclick = shopSortSheet;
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
