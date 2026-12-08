/* OCTO7 | shop.js - catalog, product page, cart and orders */
const SHOP_TABS = ["All", "Mens", "Womens", "Kids", "Combos", "Offers"];
const SHOP_FIRST = 4;   /* products of each set on the first screen of All */
const SHOP_STEP = 8;    /* products added by every View More */
const SHOP_OFFERS = [["special", "Special Offer"], ["seasonal", "Seasonal Offers"], ["clearance", "Stock Clearance Offer"]];
const SHOP_OFFER_CATS = ["All", "Womens", "Mens", "Kids"];
let shopTab = "All", shopOffer = "special", shopOfferCat = "All", shopMore = 0, shopOpen = null, shopView = "catalog";
let shopSel = {size: "", colour: "", qty: 1}, shopLines = [], shopOwner = "";
let shopData = {items: [], orders: [], sw: [], clearanceOn: false};

function shopCss() {
  if ($("#shopCss")) return;
  const st = document.createElement("style"); st.id = "shopCss";
  st.textContent = `
.shh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.pills{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.pills::-webkit-scrollbar{display:none}
.pill{flex:0 0 auto;border:1px solid var(--tline,#d5d9de);background:transparent;color:inherit;border-radius:999px;padding:8px 16px;font:inherit;cursor:pointer;white-space:nowrap}
.pill.on{background:#1b1e23;color:#fff;border-color:#1b1e23}
.pg{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pc{display:flex;flex-direction:column;gap:4px;text-align:left;background:var(--tcard,#fff);border:1px solid var(--tline,#e2e5e9);border-radius:14px;padding:8px;font:inherit;color:inherit;cursor:pointer;min-width:0}
.pc .pn{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pc .pp{font-weight:700}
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
`;
  document.head.appendChild(st);
}
const shopImgUrl = p => {
  if (!p) return "";
  if (/^https?:/i.test(p)) return p;
  try { return sb.storage.from("product-images").getPublicUrl(p).data.publicUrl; } catch (_) { return ""; }
};
/* a product can have many photos; the first one is the cover */
const shopPhotos = x => (x.image_paths && x.image_paths.length) ? x.image_paths : (x.image_path ? [x.image_path] : []);
const shopImgOf = (path, name) => {
  const u = shopImgUrl(path);
  return u ? `<img class="pimg" src="${esc(u)}" alt="${esc(name)}" loading="lazy" onerror="this.style.opacity=0">` : `<span class="pimg pph">${ic("package")}</span>`;
};
const shopImg = x => shopImgOf(shopPhotos(x)[0], x.name);
const shopCard = x => `<button class="pc${x.in_stock === false ? " out" : ""}" data-open="${x.id}" type="button">${shopImg(x)}<span class="pn">${esc(x.name)}</span><span class="pp">${inr(x.price)}</span>${x.in_stock === false ? '<span class="oos">Out of Stock</span>' : ""}</button>`;
const shopGrid = list => list.length ? `<div class="pg">${list.map(shopCard).join("")}</div>` : '<p class="mut">No products here yet.</p>';

/* entering the shop page always starts at the catalog; the cart is kept for the same member */
async function shop() {
  const code = me.member_code;
  if (shopOwner !== code) { shopLines = []; shopOwner = code; }
  shopOpen = null; shopView = "catalog";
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
  $("#v").innerHTML = `<div class="shh"><h2 style="margin:0">Products</h2><button class="pill" id="goCart" type="button">Cart (${n})</button></div>
  <div class="pills" id="tabs">${SHOP_TABS.map(t => `<button class="pill${t === shopTab ? " on" : ""}" data-tab="${t}" type="button">${t}</button>`).join("")}</div>
  <div id="shopBody"></div>`;
  $("#goCart").onclick = () => { shopView = "cart"; shopRender(); window.scrollTo(0, 0); };
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { shopTab = b.dataset.tab; shopMore = 0; shopPaint(); });
  shopPaint();
}
function shopBodyHtml() {
  /* a product of category All is listed under Womens, Mens and Kids too */
  const I = shopData.items, by = c => I.filter(x => x.catalog_category === c || x.catalog_category === "All");
  if (shopTab === "All") {
    /* first screen: a set of Womens, Mens, Kids and Combos; View More then shows only what has not been shown before */
    const seen = new Set(), sets = [];
    const take = (title, list) => {
      const pick = list.filter(x => !seen.has(x.id)).slice(0, SHOP_FIRST);
      pick.forEach(x => seen.add(x.id));
      if (pick.length) sets.push([title, pick]);
    };
    take("Womens", by("Womens")); take("Mens", by("Mens")); take("Kids", by("Kids")); take("Combos", I.filter(x => x.is_combo));
    const rest = [...by("Womens"), ...by("Mens"), ...by("Kids"), ...I.filter(x => x.is_combo), ...I]
      .filter(x => !seen.has(x.id)).filter((x, i, a) => a.indexOf(x) === i);
    const more = rest.slice(0, shopMore);
    return (I.length ? "" : '<p class="mut">No products are listed yet. Please check back soon.</p>')
      + sets.map(([t, l]) => `<h3 class="sh3">${t}</h3>${shopGrid(l)}`).join("")
      + (more.length ? `<div class="pg" style="margin-top:14px">${more.map(shopCard).join("")}</div>` : "")
      + (rest.length > shopMore ? '<button class="btn" id="vm" type="button" style="margin-top:14px">View More</button>' : "");
  }
  if (["Mens", "Womens", "Kids"].includes(shopTab)) {
    return shopGrid(by(shopTab)) + (I.some(x => x.is_combo) ? '<button class="btn" id="mc" type="button" style="margin-top:14px">More Combos</button>' : "");
  }
  if (shopTab === "Combos") return shopGrid(I.filter(x => x.is_combo));
  /* Offers: Special Offer is the default, Seasonal Offers shows only the headings the admin has turned ON, Stock Clearance only when it is ON;
     the customer can narrow every offer list to Womens, Mens or Kids */
  const tabs = SHOP_OFFERS.filter(([k]) => k !== "clearance" || shopData.clearanceOn);
  if (!tabs.some(([k]) => k === shopOffer)) shopOffer = "special";
  const pills = `<div class="pills">${tabs.map(([k, l]) => `<button class="pill${k === shopOffer ? " on" : ""}" data-off="${k}" type="button">${l}</button>`).join("")}</div>`;
  const catPills = `<div class="pills">${SHOP_OFFER_CATS.map(c => `<button class="pill${c === shopOfferCat ? " on" : ""}" data-ocat="${c}" type="button">${c}</button>`).join("")}</div>`;
  const inCat = list => shopOfferCat === "All" ? list : list.filter(x => x.catalog_category === shopOfferCat || x.catalog_category === "All");
  let body = "";
  if (shopOffer === "special") body = shopGrid(inCat(I.filter(x => x.offer_type === "special")));
  else if (shopOffer === "clearance") body = shopGrid(inCat(I.filter(x => x.offer_type === "clearance")));
  else {
    const on = shopData.sw.filter(s => s.kind === "season" && s.active);
    const secs = on.map(s => [s, inCat(I.filter(x => x.offer_type === "seasonal" && x.season_key === s.key))]).filter(([, l]) => l.length);
    body = secs.length ? secs.map(([s, l]) => `<h3 class="sh3">${esc(s.heading)}</h3>${shopGrid(l)}`).join("") : (on.length ? '<p class="mut">No products here yet.</p>' : '<p class="mut">No seasonal offers right now.</p>');
  }
  return pills + catPills + body;
}
function shopPaint() {
  const body = $("#shopBody");
  body.innerHTML = shopBodyHtml();
  $("#tabs").querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === shopTab));
  body.querySelectorAll("[data-open]").forEach(b => b.onclick = () => {
    const x = shopData.items.find(i => i.id === b.dataset.open);
    if (!x) return;
    shopOpen = x.id;
    shopSel = {size: (x.sizes || []).length === 1 ? x.sizes[0] : "", colour: (x.colours || []).length === 1 ? x.colours[0] : "", qty: 1};
    shopRender(); window.scrollTo(0, 0);
  });
  body.querySelectorAll("[data-off]").forEach(b => b.onclick = () => { shopOffer = b.dataset.off; shopPaint(); });
  body.querySelectorAll("[data-ocat]").forEach(b => b.onclick = () => { shopOfferCat = b.dataset.ocat; shopPaint(); });
  const vm = $("#vm", body); if (vm) vm.onclick = () => { shopMore += SHOP_STEP; shopPaint(); };
  const mc = $("#mc", body); if (mc) mc.onclick = () => { shopTab = "Combos"; shopPaint(); };
}

/* the page of one product: photos, size, colour and quantity are chosen here, then Add to cart or Buy now */
function shopDetailView(x) {
  const sizes = x.sizes || [], colours = x.colours || [], photos = shopPhotos(x), out = x.in_stock === false;
  const chips = (list, key, cur) => `<div class="chips">${list.map(s => `<button class="chip${s === cur ? " on" : ""}" data-${key}="${esc(s)}" type="button">${esc(s)}</button>`).join("")}</div>`;
  $("#v").innerHTML = `<button class="link" id="sb" type="button">← Back to products</button>
  <div class="card" style="margin-top:8px"><div id="mainBox">${shopImg(x)}</div>
    ${photos.length > 1 ? `<div class="pills" id="thumbs" style="padding-top:10px">${photos.map((p, i) => `<button class="pthb${i === 0 ? " on" : ""}" data-ph="${i}" type="button"><img class="pimg" src="${esc(shopImgUrl(p))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
    <h2 style="margin:12px 0 4px">${esc(x.name)}</h2><b>${inr(x.price)}</b>${x.is_combo ? ' <span class="tag">Combo</span>' : ""}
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
  $("#sb").onclick = () => { shopView = "catalog"; shopRender(); window.scrollTo(0, 0); };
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
