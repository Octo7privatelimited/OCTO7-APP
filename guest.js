/* OCTO7 | guest.js - Guest Customer sales */
PAGES.guest = {t: "Guest Customer Sale", f: async function guest() {
  const code = activeMe().member_code;
  const link = new URL("retail.html?ref=" + encodeURIComponent(code), location.href).href;
  const admin = await call(sb.rpc("retail_is_admin"));
  let q = sb.from("retail_orders").select("*").order("created_at", {ascending: false}).limit(30);
  if (!admin) q = q.eq("ref_user", code);
  const o = await call(q);
  $("#v").innerHTML = `<div class="card"><h2>Your retail link</h2><p class="note">The customer verifies their own mobile with OTP and gets a GST invoice.</p><p><a class="link" href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></p></div>
    ${(o || []).map(x => `<div class="card"><div class="row" style="border:0"><span>${esc(x.invoice_no)}, ${esc(x.name)}<br><span class="note">${day(x.created_at)}, ${inr(x.total)}, SV ${+x.sv}</span></span><span class="tag">${esc(x.status)}</span></div>${admin && x.status === "Pending" ? `<button class="btn" data-ok="${x.id}">Payment received, confirm</button>` : ""}</div>`).join("")}`;
  $("#v").querySelectorAll("[data-ok]").forEach(b => b.onclick = () => act(b, async () => {
    await call(sb.rpc("retail_confirm", {p_id: b.dataset.ok})); toast("Confirmed."); await guest();
  }));
}};
