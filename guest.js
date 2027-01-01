/* OCTO7 | guest.js - Guest Customer sales */
PAGES.guest = {t: "Guest Customer Sale", f: async function guest() {
  const code = activeMe().member_code;
  const link = new URL("retail.html?ref=" + encodeURIComponent(code), location.href).href;
  const admin = await call(sb.rpc("retail_is_admin"));
  let q = sb.from("retail_orders").select("*").order("created_at", {ascending: false}).limit(30);
  if (!admin) q = q.eq("ref_user", code);
  const o = await call(q);
  $("#v").innerHTML = `<div class="card"><h2>Your retail link</h2><p class="note">The customer verifies their own mobile with OTP and gets a GST invoice.</p><p><a class="link" href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></p></div>
    ${(o || []).map(x => `<div class="card"><div class="row" style="border:0"><span>${esc(x.invoice_no)}, ${esc(x.name)}<br><span class="note">${day(x.created_at)}, ${inr(x.total)}, SV ${+x.sv}</span></span><span class="tag">${esc(x.status)}</span></div>${admin && x.status === "Pending" ? `<button class="btn" data-ok="${x.id}">Payment received, confirm</button>` : ""}${admin && (x.status === "Pending" || x.status === "Confirmed") ? `<button class="btn" data-ret="${x.id}">Cancel / return</button>` : ""}</div>`).join("")}`;
  $("#v").querySelectorAll("[data-ok]").forEach(b => b.onclick = () => act(b, async () => {
    await call(sb.rpc("retail_confirm", {p_id: b.dataset.ok})); toast("Confirmed."); await guest();
  }));
  $("#v").querySelectorAll("[data-ret]").forEach(b => b.onclick = () => act(b, async () => {
    if (!confirm("Cancel or return this order?")) return;
    await call(sb.rpc("retail_return", {p_id: b.dataset.ret})); toast("Done."); await guest();
  }));
  if (!admin) return;
  const ps = (await call(sb.from("products").select("id,name,sizes").order("name"))).filter(p => p.sizes?.length);
  const st = await call(sb.from("size_stock").select("*"));
  $("#v").insertAdjacentHTML("beforeend", `<form id="sf" class="card"><h2>Stock by size</h2>
    <p class="note">Enter every size of a product. Sizes left out cannot be sold.</p>
    <label>Product and size<select name="k">${ps.flatMap(p => p.sizes.map(z => `<option value="${p.id}|${esc(z)}">${esc(p.name)}, ${esc(z)} (${st.find(s => s.product_id === p.id && s.size === z)?.qty ?? "-"})</option>`)).join("")}</select></label>
    <label>Quantity<input name="qty" type="number" min="0" step="1" required></label><button class="btn">Save stock</button></form>`);
  $("#sf").onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    act($(".btn", f), async () => {
      const [id, size] = f.elements.k.value.split("|");
      await call(sb.rpc("set_size_stock", {p_product: id, p_size: size, p_qty: +f.elements.qty.value}));
      toast("Stock saved."); await guest();
    });
  };
}};
