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

/* Holding Tank: the sponsor places new referrals */
PAGES.holding = {t: "Pending Placement", f: async function holding() {
  const code = activeMe().member_code;
  const list = await call(sb.rpc("pending_placements", {p_sponsor: code}));
  $("#v").innerHTML = (list || []).map(m => `<form class="card" data-m="${esc(m.user_id)}"><b>${esc(m.full_name)}</b> <span class="note">${esc(m.user_id)}, ${day(m.created_at)}</span>
    <label>Placement ID<input name="parent" value="${esc(code)}" required></label>
    <label>Side<select name="side"><option>Left</option><option>Right</option></select></label><button class="btn">Place</button></form>`).join("") || '<div class="card"><p class="mut">Nobody is waiting for placement.</p></div>';
  $("#v").querySelectorAll("form[data-m]").forEach(f => f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      await call(sb.rpc("place_member", {p_member: f.dataset.m, p_parent: f.elements.parent.value, p_side: f.elements.side.value}));
      toast("Placed."); await holding();
    });
  });
}};

/* Discount coupons and gift vouchers */
PAGES.rewards = {t: "Coupons and Gift Vouchers", f: async function rewards() {
  const code = activeMe().member_code;
  const r = (await call(sb.rpc("my_rewards", {p_user: code})))?.[0] || {coupon: 0, voucher: 0};
  const o = await call(sb.from("orders").select("id,net_amount,created_at").eq("user_id", code).eq("status", "Pending").order("created_at", {ascending: false}));
  $("#v").innerHTML = `<div class="card"><div class="row"><span>Discount coupon balance</span><b>${inr(+r.coupon)}</b></div><div class="row"><span>Gift voucher balance</span><b>${inr(+r.voucher)}</b></div><p class="note">Coupon: ₹50 for every ₹1,000 of an order. Use before you pay.</p></div>
    ${(o || []).map(x => `<div class="card">${day(x.created_at)}, <b>${inr(x.net_amount)}</b><button class="btn" data-o="${x.id}" data-k="coupon">Use coupon</button><button class="btn" data-o="${x.id}" data-k="voucher">Use voucher</button></div>`).join("") || '<div class="card"><p class="mut">No unpaid orders.</p></div>'}`;
  $("#v").querySelectorAll("[data-o]").forEach(b => b.onclick = () => act(b, async () => {
    const v = await call(sb.rpc("use_reward", {p_order: b.dataset.o, p_kind: b.dataset.k}));
    toast(inr(+v) + " applied."); await rewards();
  }));
}};

/* My Orders: tracking and return requests. The admin also updates the delivery stage */
PAGES.track = {t: "My Orders and Tracking", f: async function track() {
  const admin = await call(sb.rpc("retail_is_admin"));
  const list = await call(sb.rpc("order_rows", {p_user: admin ? null : activeMe().member_code}));
  const stages = ["Ordered", "Packed", "Shipped", "Out for Delivery", "Delivered"];
  $("#v").innerHTML = (list || []).map(x => `<div class="card">${esc(x.invoice_no || day(x.created_at))}, <b>${inr(+x.total)}</b><div class="note">${esc(x.status)}, ${esc(x.stage)}${x.request ? "<br>" + esc(x.request) : ""}</div>
    ${admin ? `<select data-s="${x.id}">${stages.map(s => `<option${s === x.stage ? " selected" : ""}>${s}</option>`).join("")}</select>` : ""}
    ${x.can_return ? `<button class="btn" data-r="${x.id}" data-k="Return">Return</button><button class="btn" data-r="${x.id}" data-k="Exchange">Exchange</button>` : ""}</div>`).join("") || '<div class="card"><p class="mut">No orders yet.</p></div>';
  $("#v").querySelectorAll("[data-s]").forEach(e => e.onchange = async () => {
    try { await call(sb.rpc("set_order_stage", {p_id: e.dataset.s, p_stage: e.value})); toast("Updated."); } catch (x) { toast(x.message); }
  });
  $("#v").querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
    const why = prompt("Reason for " + b.dataset.k.toLowerCase());
    if (why) act(b, async () => { await call(sb.rpc("request_return", {p_id: b.dataset.r, p_kind: b.dataset.k, p_reason: why})); toast("Request sent."); await track(); });
  });
}};

/* SV dashboard, and shop settings for the admin */
PAGES.svdash = {t: "SV Dashboard", f: async function svdash() {
  const d = await call(sb.rpc("my_dashboard", {p_user: activeMe().member_code}));
  const row = (a, b) => `<div class="row"><span>${a}</span><b>${b}</b></div>`;
  const leg = k => d.legs[k] || {l: 0, r: 0};
  let html = ["ISV", "RSV"].map(k => `<div class="card"><h2>${k} carry forward</h2>${row("Left", +leg(k).l)}${row("Right", +leg(k).r)}</div>`).join("")
    + `<div class="card">${row("7 day buffer per side", d.buffer + " SV")}</div>
    <div class="card"><h2>Today's slots</h2>${[["06", "06:00 AM"], ["12", "12:00 PM"], ["18", "06:00 PM"], ["23", "11:59 PM"]].map(([k, t]) => row(t, inr(+(d.slots[k] || 0)))).join("")}</div>
    <div class="card"><h2>Lifestyle fund</h2>${[["Two-Wheeler", 15000], ["Car", 100000], ["Home", 300000]].map(([f, t]) => row(f, inr(+(d.funds[f] || 0)) + " / " + inr(t)) + `<progress style="width:100%" max="${t}" value="${+(d.funds[f] || 0)}"></progress>`).join("")}</div>`;
  const admin = (await sb.rpc("is_admin")).data === true;
  const keys = {company_name: "Company name", company_gstin: "GSTIN", company_address: "Company address", company_sponsor_id: "Company Sponsor ID", company_upi_id: "Company UPI ID", delivery_charge: "Delivery charge", free_shipping_above: "Free delivery above"};
  if (admin) {
    const s = await call(sb.from("app_settings").select("key,value").in("key", Object.keys(keys)));
    html += `<form id="st" class="card"><h2>Shop settings</h2>${Object.entries(keys).map(([k, l]) => `<label>${l}<input name="${k}" value="${esc(s.find(x => x.key === k)?.value || "")}"></label>`).join("")}<button class="btn">Save</button></form>`;
  }
  $("#v").innerHTML = html;
  const f = $("#st");
  if (f) f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      for (const k of Object.keys(keys)) {
        const v = f.elements[k].value.trim();
        if (v) await call(sb.rpc("set_shop_setting", {p_key: k, p_value: v}));
      }
      toast("Saved."); await svdash();
    });
  };
}};

/* Profile > Settings > Notification Preferences */
PAGES.settings = {t: "Settings", f: async function settings() {
  $("#v").innerHTML = '<div class="card"><button class="btn ghost" id="np">Notification Preferences</button></div>';
  $("#np").onclick = () => go("notifprefs");
}};
PAGES.notifprefs = {t: "Notification Preferences", f: async function notifprefs() {
  const p = await call(sb.rpc("get_my_prefs"));
  const sw = (k, t) => `<label class="row" style="margin:0;color:inherit;font-size:1rem">${t}<input type="checkbox" role="switch" name="${k}"${p[k] ? " checked" : ""} style="width:24px;height:24px;margin:0"></label>`;
  $("#v").innerHTML = `<form id="npf" class="card">${sw("whatsapp_updates", "WhatsApp Updates")}${sw("sms_alerts", "SMS Alerts")}${sw("email_notifications", "Email Notifications")}</form>
    <p class="note">Note: Turning these off will stop promotional offers and general updates. Essential transactional alerts (OTPs, order updates, and wallet/withdrawal alerts) will still be sent.</p>`;
  const f = $("#npf");
  f.onchange = async e => {
    const el = f.elements;
    el.whatsapp_updates.disabled = el.sms_alerts.disabled = el.email_notifications.disabled = true;
    try {
      await call(sb.rpc("set_my_prefs", {p_whatsapp: el.whatsapp_updates.checked, p_sms: el.sms_alerts.checked, p_email: el.email_notifications.checked}));
      toast("Saved.");
    } catch (_) { e.target.checked = !e.target.checked; }
    el.whatsapp_updates.disabled = el.sms_alerts.disabled = el.email_notifications.disabled = false;
  };
}};
