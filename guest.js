/* OCTO7 | guest.js - Sell to Guest Customer */
PAGES.guest = {t: "Guest Customer Sale", f: async function guest() {
  const code = activeMe().member_code;
  const o = await call(sb.from("orders").select("id,net_amount,created_at").eq("user_id", code).eq("status", "Pending").order("created_at", {ascending: false}));
  const g = await call(sb.from("guest_orders").select("order_id,name").eq("user_id", code));
  const done = new Map((g || []).map(x => [x.order_id, x.name]));
  const open = (o || []).filter(x => !done.has(x.id));
  $("#v").innerHTML = `<form id="gf" class="card"><h2>Sell to Guest Customer</h2>
    <p class="note">First place the order in Shop, then add the customer's details here. SV counts after the company confirms the order.</p>
    <label>Order<select name="order" required>${open.map(x => `<option value="${x.id}">${day(x.created_at)}, ${inr(x.net_amount)}</option>`).join("")}</select></label>
    <label>Customer name<input name="name" required></label>
    <label>Mobile number<input name="mobile" inputmode="numeric" pattern="[6-9][0-9]{9}" required></label>
    <label>Delivery address<input name="address" minlength="10" required></label>
    <label>PIN code<input name="pin" inputmode="numeric" pattern="[1-9][0-9]{5}" required></label>
    <button class="btn"${open.length ? "" : " disabled"}>Save customer</button></form>
    <div class="card">${[...done.values()].map(n => `<div class="row"><span>${esc(n)}</span></div>`).join("") || '<p class="mut">No guest sales yet.</p>'}</div>`;
  $("#gf").onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    act($(".btn", f), async () => {
      await call(sb.rpc("mark_guest_order", {p_order: f.elements.order.value, p_name: f.elements["name"].value, p_mobile: f.elements.mobile.value, p_address: f.elements.address.value, p_pincode: f.elements.pin.value}));
      toast("Customer saved."); await guest();
    });
  };
}};
