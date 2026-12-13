/* OCTO7 | admin.js - Founder Administration */
const FA = [["Human Resource (HR)", [["Add New Staff", "hrnew"], ["Staff List", "hrlist"]]], ["Administration", [["Website Pages", "pubedit"]]],
  ["System & Security", [["Settings & Rules", "syssettings"], ["Login History", "loginlog"], ["Audit Log", "auditlog"], ["Send Notification", "notifysend"]]],
  ["Accounts & Finance", [["Member Joining Accounts"],
    ["BV Calculation & Matching", [["All Members BV Summary"], ["BV Matching & Expiry", "bvrun"], ["Left BV & Right BV"], ["First Match 2:1 / 1:2"], ["Subsequent Matching 1:1"], ["Matched BV"], ["Unmatched BV"], ["Carry Forward BV"], ["Forfeited BV"], ["Daily Capping"], ["Eligible BV For Commission"]]],
    ["Payment Verification"], ["Bank Transfer Management"], ["Member Wallet"], ["Commission Calculation"], ["Withdrawal Management", "wdm"], ["Pool & Lifestyle Fund", "poolfund"], ["Lifestyle Fund Claims", "lfclaims"], ["Child ID to Main ID Transfers"],
    ["Refund Management"], ["Daily Accounts"], ["Financial Reports"], ["Tax & Compliance Accounts", [["Sales & Invoices Report", "taxsales"], ["Commission Earned Report", "taxcomm"], ["Payouts Report", "taxpay"], ["TDS Summary Report", "taxtds"], ["GST Sales Report (HSN-wise)", "gstsales"], ["TDS Deposit Report", "tdsdeposit"], ["Record TDS Challan", "tdschallan"]]],
    ["Audit & Reconciliation", [["Wallet Liability Snapshot", "auditliab"], ["Period Financial Summary", "auditsum"]]]]],
  ["CA Reports", [["Sales & Invoices Report", "taxsales"], ["Commission Earned Report", "taxcomm"], ["Payouts Report", "taxpay"], ["TDS Summary Report", "taxtds"], ["GST Sales Report (HSN-wise)", "gstsales"], ["TDS Deposit Report", "tdsdeposit"], ["Wallet Liability Snapshot", "auditliab"], ["Period Financial Summary", "auditsum"]]],
  ["Coupons & Pins Management", [["Coupon & Pin Dashboard", "cpd"], ["Generate Pin & Distribution", "cpg"], ["Coupon & Pin History", "cph"]]],
  ["Sales Department", [["Orders & Delivery", "ords"]]], ["Marketing Department"], ["Member Relations", [["KYC Review", "kycr"]]], ["Network Department"], ["Customer Support"], ["IT & Software"],
  ["Product Management", [["Products", "prodm"], ["Category Tiles", "catm"]]], ["Purchase & Procurement"], ["Inventory & Warehouse"], ["Logistics & Distribution"], ["Legal & Compliance"], ["Quality Control"], ["Training & Development"]];
const FAI = {"Human Resource (HR)": "briefcase", "Administration": "tool", "System & Security": "shield", "Accounts & Finance": "wallet", "CA Reports": "chart", "Coupons & Pins Management": "ticket", "Sales Department": "trend", "Marketing Department": "megaphone",
  "Member Relations": "smile", "Network Department": "globe", "Customer Support": "headset", "IT & Software": "monitor", "Product Management": "package", "Purchase & Procurement": "clipboard",
  "Inventory & Warehouse": "archive", "Logistics & Distribution": "truck", "Legal & Compliance": "scale", "Quality Control": "search", "Training & Development": "book",
  "BV Calculation & Matching": "chart", "Withdrawal Management": "card", "Member Wallet": "wallet"};

/* tile permission keys: the same keys as staff_departments.tile in the database */
const FA_TILE_KEY = {"Human Resource (HR)": "hr", "Administration": "administration", "System & Security": "system", "Accounts & Finance": "accounts_finance", "CA Reports": "ca_reports", "Coupons & Pins Management": "coupons_pins",
  "Sales Department": "sales", "Marketing Department": "marketing", "Member Relations": "member_relations", "Network Department": "network", "Customer Support": "customer_support",
  "IT & Software": "it_software", "Product Management": "product_management", "Purchase & Procurement": "purchase", "Inventory & Warehouse": "inventory",
  "Logistics & Distribution": "logistics", "Legal & Compliance": "legal", "Quality Control": "quality", "Training & Development": "training"};
/* tiles that only the founder can open: staff never get them */
const FOUNDER_TILES = ["hr", "system"];
/* page key -> the tiles it belongs to (the report pages are in Accounts & Finance and in CA Reports) */
const PAGE_TILE = {};
(function walk(list, tile) {
  for (const m of list) {
    const t = tile || FA_TILE_KEY[m[0]];
    if (Array.isArray(m[1])) walk(m[1], t); else if (m[1]) (PAGE_TILE[m[1]] = PAGE_TILE[m[1]] || []).push(t);
  }
})(FA, null);
/* a staff may open a page only when its tile was given to him (the Human Resource tile is for the founder only) */
function staffCanOpen(p) {
  if (p === "fa" || p === "soon") return true;
  const t = PAGE_TILE[p];
  return !!t && !!staffInfo && t.some(x => !FOUNDER_TILES.includes(x) && staffInfo.tiles.includes(x));
}
const adm = () => {
  const t = PAGE_TILE[page] || [];
  const ok = isAdmin || (!!staffInfo && t.some(x => !FOUNDER_TILES.includes(x) && staffInfo.tiles.includes(x)));
  if (!ok) { go(staffInfo ? "fa" : "portal", false); throw new Error("not allowed"); }
};
async function mmap(ids) {
  const u = [...new Set(ids)].filter(Boolean); if (!u.length) return {};
  const {data} = await sb.rpc("member_names", {p_ids: u});
  return Object.fromEntries((data || []).map(m => [m.user_id, m]));
}
const mc = (m, id) => m ? `${esc(m.user_id)} ${esc(m.full_name || "")}` : esc(id || "");
const ctype = x => x.coupon_type ? `${esc(x.coupon_type)}, ` : "";
const pmask = x => `${x.coupon_type ? x.coupon_type[0] : "?"}*****`;
const btns = (id, list) => list.map(([a, l]) => `<button class="btn" data-id="${id}" data-a="${a}">${l}</button>`).join("");
function bindAct(reload, run) {
  $("#v").querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b, async () => {
    if (/reject|cancel/i.test(b.dataset.a) && !confirm("Are you sure?")) return;
    await run(b.dataset.id, b.dataset.a); toast("Updated."); await reload();
  }));
}
async function fa() {
  let list = FA; for (const i of faPath) list = list[i][1];
  /* a staff sees only the tiles he was given; the original index is kept so that the path stays correct */
  const idx = list.map((m, i) => i).filter(i => !staffInfo || faPath.length || (!FOUNDER_TILES.includes(FA_TILE_KEY[list[i][0]]) && staffInfo.tiles.includes(FA_TILE_KEY[list[i][0]])));
  if (!isAdmin && !staffInfo) { go("portal", false); return; }
  tiles(idx.map(i => [FAI[list[i][0]] || (Array.isArray(list[i][1]) ? "folder" : "file"), list[i][0]]), k => {
    const m = list[idx[k]];
    if (Array.isArray(m[1])) { faPath.push(idx[k]); render(); }
    else { soonT = m[0]; hist.push("fa"); go(m[1] || "soon", false); }
  });
  if (staffInfo && !idx.length) $("#v").innerHTML = '<div class="card"><p class="mut">No tile has been given to you yet. Please contact the company.</p></div>';
}

/* ---- human resource: staff ---- */
async function hrnew() {
  adm();
  const deps = await call(sb.rpc("list_staff_departments"));
  const tl = deps.filter(d => d.tile !== "hr");
  $("#v").innerHTML = `<form id="sf" class="card"><h2>Add new staff</h2>
    <label>Full name<input name="name" required autocomplete="off"></label>
    <label>Phone number<input name="phone" inputmode="tel" required autocomplete="off"></label>
    <label>Department<select name="dept" required>${deps.map(d => `<option value="${esc(d.code)}">${esc(d.name)} (OCTO7${esc(d.code)}1, 2, 3 ...)</option>`).join("")}</select></label>
    ${pwf("pw", "Password for this staff", "new-password")}
    <p class="note" style="margin:12px 0 4px">Tiles this staff may use</p>
    ${tl.map(d => `<label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="tile" value="${esc(d.tile)}" style="width:auto;flex:none"><span>${esc(d.name)}</span></label>`).join("")}
    <button class="btn">Create staff</button></form><div id="out"></div>`;
  $("#sf").onsubmit = e => {
    e.preventDefault();
    const f = e.target, picked = [...f.querySelectorAll('input[name="tile"]:checked')].map(x => x.value);
    if (!picked.length) { toast("Tick at least one tile.", true); return; }
    act($(".btn", f), async () => {
      const id = await call(sb.rpc("create_staff", {p_name: f.elements["name"].value, p_phone: f.elements["phone"].value, p_dept: f.elements["dept"].value, p_password: f.elements["pw"].value, p_tiles: picked}));
      toast("Staff created.");
      $("#out").innerHTML = `<div class="card ctr"><h2 class="pos">Staff created</h2><p class="note">Staff ID</p><p class="id" style="font-size:1.6rem">${esc(id)}</p><p class="note">The staff logs in with this ID and the password you set, on the normal Sign In screen.</p></div>`;
      f.reset();
    });
  };
}
async function hrlist() {
  adm();
  const [list, deps] = await Promise.all([call(sb.rpc("list_staff")), call(sb.rpc("list_staff_departments"))]);
  const tname = Object.fromEntries(deps.map(d => [d.tile, d.name])), dname = Object.fromEntries(deps.map(d => [d.code, d.name]));
  $("#v").innerHTML = list.map(s => `<div class="card"><div class="row" style="border:0"><span><b>${esc(s.full_name)}</b><br><span class="note">${esc(s.staff_id)}, ${esc(dname[s.department] || s.department)}<br>${esc(s.phone)}</span></span><span class="tag">${s.is_active ? "Active" : "Inactive"}</span></div>
    <p class="note">Tiles: ${(s.tiles || []).map(t => esc(tname[t] || t)).join(", ") || "none"}</p>
    <button class="btn" data-s="${esc(s.staff_id)}" data-a="${s.is_active ? "off" : "on"}">${s.is_active ? "Make Inactive" : "Make Active"}</button>
    <button class="btn" data-s="${esc(s.staff_id)}" data-a="tiles">Change tiles</button>
    <button class="btn" data-s="${esc(s.staff_id)}" data-a="pw">Set new password</button></div>`).join("") || '<p class="mut">No staff has been added yet.</p>';
  $("#v").querySelectorAll("[data-s]").forEach(b => b.onclick = () => act(b, async () => {
    const id = b.dataset.s, a = b.dataset.a, s = list.find(x => x.staff_id === id);
    if (a === "off" || a === "on") {
      if (a === "off" && !confirm("Make " + id + " Inactive? The login will be blocked at once.")) return;
      await call(sb.rpc("set_staff_active", {p_staff: id, p_active: a === "on"}));
      toast("Updated."); await hrlist();
    } else if (a === "pw") {
      const pw = prompt("New password for " + id + " (at least 6 characters)");
      if (!pw) return;
      await call(sb.rpc("reset_staff_password", {p_staff: id, p_password: pw}));
      toast("Password changed.");
    } else {
      const m = document.createElement("div"); m.className = "modal";
      m.innerHTML = `<div class="sheet" style="text-align:left"><h2>Tiles for ${esc(id)}</h2><form id="tf2">${deps.filter(d => d.tile !== "hr").map(d => `<label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="tile" value="${esc(d.tile)}" style="width:auto;flex:none"${(s.tiles || []).includes(d.tile) ? " checked" : ""}><span>${esc(d.name)}</span></label>`).join("")}<button class="btn">Save tiles</button></form><button class="link" id="tc" type="button">Cancel</button></div>`;
      document.body.appendChild(m);
      $("#tc", m).onclick = () => m.remove();
      $("#tf2", m).onsubmit = e => {
        e.preventDefault();
        const picked = [...e.target.querySelectorAll('input[name="tile"]:checked')].map(x => x.value);
        if (!picked.length) { toast("Tick at least one tile.", true); return; }
        act($(".btn", m), async () => { await call(sb.rpc("set_staff_tiles", {p_staff: id, p_tiles: picked})); m.remove(); toast("Tiles saved."); await hrlist(); });
      };
    }
  }));
}

/* ---- pool fund, lifestyle fund ---- */
const POOL_BUCKETS = [["pool_hold", "Pool hold"], ["pool_platinum", "Pool for Platinum"], ["pool_sapphire", "Pool for Sapphire"], ["pool_emerald", "Pool for Emerald"], ["pool_diamond", "Pool for Diamond"]];
async function poolfund() {
  adm();
  const rows = await call(sb.rpc("fund_overview"));
  const B = Object.fromEntries(rows.map(x => [x.bucket, +x.balance]));
  const opt = POOL_BUCKETS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
  $("#v").innerHTML = `<div class="card"><h2>Pool fund</h2>${POOL_BUCKETS.map(([k, l]) => `<div class="row"><span>${l}</span><b>${inr(B[k])}</b></div>`).join("")}
    <p class="note">The hold is kept as a buffer. The rank amounts are paid out once a month.</p></div>
  <div class="card"><h2>Lifestyle fund hold</h2><div class="row"><span>Hold balance</span><b>${inr(B.lifestyle_hold)}</b></div></div>
  ${isAdmin ? `<div class="card"><h2>Monthly pool payout</h2><p class="note">Each rank amount is shared equally among the IDs that hold that rank now and is credited to their Pool Income. A rank with nobody in it keeps its amount.</p><button class="btn" id="dp">Distribute this month's pool</button></div>
  <form id="mf" class="card"><h2>Increase or decrease a rank amount</h2><p class="note">Moves money between the hold and a rank. For example, move money from the hold to a rank in a month with low sales.</p>
    <label>Take from<select name="from">${opt}</select></label><label>Give to<select name="to">${opt}</select></label>
    <label>Amount (₹)<input name="amt" type="number" min="1" step="0.01" inputmode="decimal" required></label><label>Reason<input name="why" required></label><button class="btn">Move amount</button></form>
  <form id="rf2" class="card"><h2>Release lifestyle hold</h2><p class="note">Shares an amount from the lifestyle hold equally among the IDs of the rank that belongs to the chosen fund.</p>
    <label>Fund<select name="fund">${LIFESTYLE_FUNDS.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("")}</select></label>
    <label>Amount (₹)<input name="amt" type="number" min="1" step="0.01" inputmode="decimal" required></label><label>Reason<input name="why" required></label><button class="btn">Release amount</button></form>` : ""}`;
  if (!isAdmin) return;
  $("#dp").onclick = e => act(e.target, async () => {
    if (!confirm("Distribute this month's pool to the rank holders now?")) return;
    await call(sb.rpc("distribute_monthly_pool"));
    toast("Pool distributed."); await poolfund();
  });
  $("#mf").onsubmit = e => {
    e.preventDefault(); const f = e.target;
    act($(".btn", f), async () => {
      await call(sb.rpc("move_company_fund", {p_from: f.from.value, p_to: f.to.value, p_amount: +f.amt.value, p_reason: f.why.value}));
      toast("Amount moved."); await poolfund();
    });
  };
  $("#rf2").onsubmit = e => {
    e.preventDefault(); const f = e.target;
    act($(".btn", f), async () => {
      await call(sb.rpc("release_lifestyle_hold", {p_fund: f.fund.value, p_amount: +f.amt.value, p_reason: f.why.value}));
      toast("Amount released."); await poolfund();
    });
  };
}
async function lfclaims() {
  adm();
  const c = await call(sb.rpc("list_lifestyle_claims"));
  const flabel = Object.fromEntries(LIFESTYLE_FUNDS);
  $("#v").innerHTML = c.map(x => `<div class="card"><div class="row" style="border:0"><span>${esc(x.user_id)} ${esc(x.full_name || "")}<br><span class="note">${esc(flabel[x.fund_key] || x.fund_key)}, ${day(x.created_at)}</span></span><span><b>${inr(x.amount)}</b><br><span class="tag">${esc(x.status)}</span></span></div>${x.status === "Pending" ? btns(x.id, [["approve", "Approve and send to main wallet"], ["reject", "Reject and return to fund"]]) : ""}</div>`).join("") || '<p class="mut">No claim requests yet.</p>';
  bindAct(lfclaims, (id, a) => call(sb.rpc("review_lifestyle_claim", {p_claim: id, p_approve: a === "approve"})));
}

/* ---- coupons and pins ---- */
async function cpd() {
  adm();
  const p = await call(sb.from("coupon_pins").select("*").order("created_at", {ascending: false}).limit(1000));
  const M = await mmap(p.map(x => x.used_by));
  $("#v").innerHTML = `<div class="card"><h2>Pin overview</h2><div class="row"><span>Pins created</span><b>${p.length}</b></div><div class="row"><span>Unused</span><b>${p.filter(x => x.status === "Unused").length}</b></div><div class="row"><span>Used</span><b>${p.filter(x => x.status === "Used").length}</b></div></div>
  <div class="card"><h2>Recently used</h2>${p.filter(x => x.used_by).slice(0, 10).map(x => `<div class="row"><span>Activated: ${mc(M[x.used_by], x.used_by)}<br><span class="note">${pmask(x)}, ${ctype(x)}${inr(x.value)}</span></span><span class="note">${x.used_at ? day(x.used_at) : ""}</span></div>`).join("") || '<p class="mut">No pin has been used yet.</p>'}</div>`;
}
async function cpg() {
  adm();
  $("#v").innerHTML = `<form id="gf" class="card">
  <label>Member User ID<input name="u" autocapitalize="characters" autocomplete="off" required></label>
  <label>Discount coupon quantity<input name="d" type="number" min="0" value="0" inputmode="numeric" required></label>
  <label>Redeem coupon quantity<input name="r" type="number" min="0" value="0" inputmode="numeric" required></label>
  <button class="btn">Generate pin and transfer</button></form><div id="out"></div>`;
  $("#gf").onsubmit = e => {
    e.preventDefault(); const f = new FormData(e.target);
    const u = String(f.get("u")).trim().toUpperCase();
    act($(".btn"), async () => {
      const rows = await call(sb.rpc("generate_and_transfer_pins", {p_user: u, p_discount_qty: +f.get("d"), p_redeem_qty: +f.get("r")}));
      $("#out").innerHTML = `<div class="card"><h2>Transferred to ${esc(u)}</h2>${rows.map(x => `<div class="row"><span>${esc(x.out_type)} coupon</span><b>${x.out_qty}</b></div>`).join("")}</div>`;
      toast("Pins generated and transferred.");
    });
  };
}
async function cph() {
  adm();
  const p = await call(sb.from("coupon_pins").select("*").order("created_at", {ascending: false}).limit(200));
  const M = await mmap(p.map(x => x.used_by));
  $("#v").innerHTML = `<div class="card">${p.map(x => `<div class="row"><span><b>${pmask(x)}</b><br><span class="note">${ctype(x)}${inr(x.value)}, ${day(x.created_at)}${x.status === "Unused" && x.transferred_to ? ", held by " + esc(x.transferred_to) : ""}${x.used_by ? ", activated " + mc(M[x.used_by], x.used_by) : ""}</span></span><span class="tag">${x.status}</span></div>`).join("") || '<p class="mut">No pins have been created yet.</p>'}</div>`;
}

/* ---- withdrawals, orders, KYC ---- */
async function wdm() {
  adm();
  const w = await call(sb.from("withdrawals").select("*").order("created_at", {ascending: false}).limit(100));
  const M = await mmap(w.map(x => x.user_id));
  $("#v").innerHTML = w.map(x => `<div class="card"><div class="row" style="border:0"><span>${mc(M[x.user_id], x.user_id)}<br><span class="note">${day(x.created_at)}, pay ${inr(x.net_amount)} of ${inr(x.amount)}<br>Admin charge ${inr(x.admin_charge)}, TDS ${inr(x.tds)}${x.utr ? "<br>UTR " + esc(x.utr) : ""}</span></span><span class="tag">${x.status}</span></div>${x.status === "Pending" ? btns(x.id, [["Paid", "Mark as paid"], ["Rejected", "Reject and refund"]]) : ""}</div>`).join("") || '<p class="mut">No withdrawal requests.</p>';
  bindAct(wdm, (id, a) => {
    if (a === "Paid") {
      const utr = (prompt("UTR / bank reference number of the payment") || "").trim();
      if (!utr) { toast("UTR / bank reference number is required.", true); throw new Error("cancelled"); }
      return call(sb.rpc("process_withdrawal", {p_id: id, p_status: a, p_utr: utr, p_mode: "Bank Transfer"}));
    }
    return call(sb.rpc("process_withdrawal", {p_id: id, p_status: a}));
  });
}
/* orders: every order also lists its items with the size and colour the customer chose, so that the right dress is delivered */
async function ords() {
  adm();
  const o = await call(sb.from("orders").select("*").order("created_at", {ascending: false}).limit(50));
  const M = await mmap(o.map(x => x.user_id));
  let items = [];
  if (o.length) {
    const r = await sb.from("order_items").select("order_id,product_name,qty,size,colour").in("order_id", o.map(x => x.id));
    items = r.data || [];
  }
  const lines = id => items.filter(i => i.order_id === id).map(i => `<br>${esc(i.product_name)} x ${i.qty}${i.size ? ", size " + esc(i.size) : ""}${i.colour ? ", " + esc(i.colour) : ""}`).join("");
  $("#v").innerHTML = o.map(x => `<div class="card"><div class="row" style="border:0"><span>${mc(M[x.user_id], x.user_id)}<br><span class="note">${day(x.created_at)}, ${x.kind === "first" ? "first purchase" : "repurchase"}, ${inr(x.net_amount)}${lines(x.id)}</span></span><span class="tag">${STATUS[x.status] || x.status}</span></div>${x.status === "Pending" ? btns(x.id, [["confirm", "Confirm order"], ["cancel", "Cancel order"]]) : ""}</div>`).join("") || '<p class="mut">No orders yet.</p>';
  bindAct(ords, (id, a) => {
    if (a === "confirm") {
      const method = prompt("Payment method (Bank Transfer, UPI, Cash, Other)", "Bank Transfer");
      if (method === null) throw new Error("cancelled");
      const ref = prompt("Payment reference (UTR or receipt number). Leave empty if there is none.");
      if (ref === null) throw new Error("cancelled");
      return call(sb.rpc("confirm_order", {p_order: id, p_method: method, p_ref: ref}));
    }
    return call(sb.rpc("cancel_order", {p_order: id}));
  });
}
async function kycr() {
  adm();
  const k = await call(sb.from("kyc").select("*").order("updated_at", {ascending: false}).limit(30));
  const M = await mmap(k.map(x => x.user_id)), L = {};
  for (const x of k) for (const f of ["passbook", "aadhaar", "pan"]) if (x[f + "_path"]) L[x.user_id + f] = (await sb.storage.from("kyc").createSignedUrl(x[f + "_path"], 600)).data?.signedUrl;
  $("#v").innerHTML = k.map(x => `<div class="card"><div class="row" style="border:0"><span>${mc(M[x.user_id], x.user_id)}<br><span class="note">${esc(x.bank_name || "")} ${esc(x.account_number || "")} ${esc(x.ifsc || "")}<br>PAN ${esc(x.pan || "")}</span></span><span class="tag">${x.status}</span></div>
    <p>${["passbook", "aadhaar", "pan"].map(f => L[x.user_id + f] ? `<a class="link" target="_blank" rel="noopener" href="${esc(L[x.user_id + f])}">${f}</a> ` : "").join("")}</p>
    ${btns(x.user_id, [["Approved", "Approve"], ["Rejected", "Reject"]].filter(([s]) => s !== x.status))}</div>`).join("") || '<p class="mut">No KYC submissions yet.</p>';
  bindAct(kycr, (id, a) => call(sb.rpc("review_kyc", {p_user: id, p_status: a})));
}

/* ---- products, BV, website pages ---- */
const POOL_CATS = [50, 100, 150, 200, 250];
const CAT_NAMES = ["Womens", "Mens", "Kids", "All"];
const OFFER_NAMES = [["", "Normal Product"], ["special", "Special Offer"], ["seasonal", "Seasonal Offer"], ["clearance", "Stock Clearance Offer"]];
const SIZE_CHOICES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const csvList = s => [...new Set(String(s || "").split(",").map(x => x.trim()).filter(Boolean))];
let prodFilter = "all";
const newUuid = () => crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
const prodPhotos = x => x.image_paths || [];
const prodImgUrl = p => {
  if (/^https?:/i.test(p)) return p;
  try { return sb.storage.from("product-images").getPublicUrl(p).data.publicUrl; } catch (_) { return ""; }
};
const chipStyle = on => `padding:8px 14px;border-radius:10px;border:1px solid var(--line);font:inherit;background:${on ? "var(--brand)" : "var(--bg)"};color:${on ? "var(--on)" : "var(--ink)"}`;

/* item types per category: the same names as the tiles in shop.js ("Combo" is the combo tick, not an item type) */
const ITEM_TYPES = (() => {
  const w = ["Sarees", "Churidars", "T-Shirts", "Kurtas", "Sports Wear"], m = ["Shirts", "Formal Shirts", "T-Shirts", "Jeans", "Shorts", "Track Pants", "Sports Wear", "Casuals"], k = ["Girls", "Boys", "Infants", "Teens"];
  return {Womens: w, Mens: m, Kids: k, All: [...new Set([...w, ...m, ...k])]};
})();
const adminOff = x => x.mrp && +x.mrp > +x.price ? Math.round((x.mrp - x.price) / x.mrp * 100) : 0;
const adminPrice = x => (adminOff(x) ? `<s>${inr(x.mrp)}</s> ` : "") + inr(x.price) + (adminOff(x) ? ` (${adminOff(x)}% OFF)` : "");

/* every picture is made smaller on the phone and saved as WebP before it is uploaded; a picture that cannot be read is refused, it is never uploaded as it is.
   opts.transparent: the background is removed (AI, inside the phone) and the picture is saved as a transparent WebP, never as PNG.
   opts.fit = [width, height]: the picture is made exactly that size (a cut-out is shown whole, a normal picture keeps its top); otherwise max is the longest side */
async function readPicture(file) {
  try { return await createImageBitmap(file); } catch (_) { throw new Error("This picture cannot be read. Use a JPG, PNG or WebP picture."); }
}
const canvasBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
/* background removal runs inside the phone: the IS-Net model (DIS, Apache-2.0) with onnxruntime-web (MIT), both kept next to the website's own files: nothing is taken from any other server. No fee, no key.
   The model (about 46 MB) is kept next to the website's own files in small pieces (GitHub accepts files up to 25 MB); the phone downloads it once and keeps it. It is never taken from anybody else's server. */
const ORT_JS = "ort.wasm.min.js", ORT_DIR = "./";
const BG_PARTS = ["isnet-1.bin", "isnet-2.bin", "isnet-3.bin", "isnet-4.bin", "isnet-5.bin", "isnet-6.bin"], WASM_PARTS = ["ortwasm-1.bin", "ortwasm-2.bin"];
let bgSess = null;
const bgLoadScript = u => new Promise((ok, no) => { const s = document.createElement("script"); s.src = u; s.onload = ok; s.onerror = () => no(new Error("script")); document.head.appendChild(s); });
/* a big file is kept in small pieces (GitHub on a phone refuses big files); the pieces are joined here and kept by the browser */
async function bgJoin(list) {
  let c = null; const parts = [];
  try { c = await caches.open("octo7-models"); } catch (_) { c = null; }
  for (const name of list) {
    const u = new URL(name, document.baseURI).href; let r = null;
    if (c) { try { r = await c.match(u); } catch (_) {} }
    if (!r) {
      r = await fetch(u);
      if (!r.ok) throw new Error("A background removal file is not uploaded yet: " + name + ". Upload the picture without removing the background, or ask for help.");
      if (c) { try { await c.put(u, r.clone()); } catch (_) {} }
    }
    parts.push(new Uint8Array(await r.arrayBuffer()));
  }
  const all = new Uint8Array(parts.reduce((t, x) => t + x.length, 0)); let o = 0;
  for (const x of parts) { all.set(x, o); o += x.length; }
  return all;
}
async function bgSession() {
  if (bgSess) return bgSess;
  if (!window.ort) { try { await bgLoadScript(new URL(ORT_JS, document.baseURI).href); } catch (_) {} }
  if (!window.ort) throw new Error("Background removal could not start: its files are not next to admin.js in GitHub. Upload the picture with the background, or ask for help.");
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = new URL(ORT_DIR, document.baseURI).href;
  ort.env.wasm.wasmBinary = await bgJoin(WASM_PARTS);
  const bytes = await bgJoin(BG_PARTS);
  bgSess = await ort.InferenceSession.create(bytes, {executionProviders: ["wasm"], graphOptimizationLevel: "all"});
  return bgSess;
}
/* the mask is cleaned: faint specks go, small pieces away from the person (a pot, a leaf) go, the person and everything joined to her stays whole */
function bgCleanMask(a, N) {
  const size = N * N;
  for (let i = 0; i < size; i++) { const v = (a[i] - 0.12) / 0.76; a[i] = v < 0 ? 0 : v > 1 ? 1 : v; }
  const lab = new Int32Array(size), stack = new Int32Array(size), area = [0];
  let n = 0;
  for (let s = 0; s < size; s++) {
    if (a[s] < 0.5 || lab[s]) continue;
    n++; let top = 0, cnt = 0; stack[top++] = s; lab[s] = n;
    while (top) {
      const p = stack[--top]; cnt++; const x = p % N, y = (p - x) / N;
      if (x > 0 && !lab[p - 1] && a[p - 1] >= 0.5) { lab[p - 1] = n; stack[top++] = p - 1; }
      if (x < N - 1 && !lab[p + 1] && a[p + 1] >= 0.5) { lab[p + 1] = n; stack[top++] = p + 1; }
      if (y > 0 && !lab[p - N] && a[p - N] >= 0.5) { lab[p - N] = n; stack[top++] = p - N; }
      if (y < N - 1 && !lab[p + N] && a[p + N] >= 0.5) { lab[p + N] = n; stack[top++] = p + N; }
    }
    area[n] = cnt;
  }
  const big = Math.max(0, ...area), keepId = new Uint8Array(n + 1);
  for (let k = 1; k <= n; k++) keepId[k] = area[k] >= big * 0.06 ? 1 : 0;
  let keep = new Uint8Array(size);
  for (let i = 0; i < size; i++) keep[i] = lab[i] && keepId[lab[i]] ? 1 : 0;
  /* spread the kept area by 8 px so the soft edges of the person are not cut */
  const R = 8, tmp = new Uint8Array(size);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let d = -R; d <= R && !v; d++) { const xx = x + d; if (xx >= 0 && xx < N && keep[y * N + xx]) v = 1; } tmp[y * N + x] = v; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (let d = -R; d <= R && !v; d++) { const yy = y + d; if (yy >= 0 && yy < N && tmp[yy * N + x]) v = 1; } keep[y * N + x] = v; }
  for (let i = 0; i < size; i++) if (!keep[i]) a[i] = 0;
}
async function removeBackgroundOf(blob) {
  const sess = await bgSession();
  const bmp = await readPicture(blob), W = bmp.width, H = bmp.height, N = 1024, size = N * N;
  const c = document.createElement("canvas"); c.width = N; c.height = N;
  const g = c.getContext("2d", {willReadFrequently: true}); g.imageSmoothingQuality = "high"; g.drawImage(bmp, 0, 0, N, N);
  const px = g.getImageData(0, 0, N, N).data, inp = new Float32Array(3 * size);
  let mx = 1; for (let i = 0; i < px.length; i += 4) { if (px[i] > mx) mx = px[i]; if (px[i + 1] > mx) mx = px[i + 1]; if (px[i + 2] > mx) mx = px[i + 2]; }
  for (let i = 0, j = 0; i < size; i++, j += 4) { inp[i] = px[j] / mx - 0.485; inp[size + i] = px[j + 1] / mx - 0.456; inp[2 * size + i] = px[j + 2] / mx - 0.406; }
  const out = await sess.run({[sess.inputNames[0]]: new ort.Tensor("float32", inp, [1, 3, N, N])});
  const p = out[sess.outputNames[0]].data;
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < size; i++) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; }
  const a = new Float32Array(size), range = hi - lo || 1; for (let i = 0; i < size; i++) a[i] = (p[i] - lo) / range;
  bgCleanMask(a, N);
  const m = document.createElement("canvas"); m.width = N; m.height = N;
  const mg = m.getContext("2d"), md = mg.createImageData(N, N);
  for (let i = 0; i < size; i++) md.data[i * 4 + 3] = Math.round(a[i] * 255);
  mg.putImageData(md, 0, 0);
  const o = document.createElement("canvas"); o.width = W; o.height = H;
  const og = o.getContext("2d"); og.imageSmoothingQuality = "high"; og.drawImage(bmp, 0, 0);
  og.globalCompositeOperation = "destination-in"; og.drawImage(m, 0, 0, W, H);
  return await canvasBlob(o, "image/png");
}
/* the smallest box that holds everything that is not transparent, so nothing of the person or product is cut */
function opaqueBox(c) {
  const w = c.width, h = c.height, d = c.getContext("2d").getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? {x: 0, y: 0, w, h} : {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1};
}
async function shrinkImage(file, max = 900, opts = {}) {
  const bmp = await readPicture(file);
  let src = bmp, sx = 0, sy = 0, sw = bmp.width, sh = bmp.height;
  if (opts.transparent) {
    toast("Removing the background... the first time takes longer.");
    const k0 = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c0 = document.createElement("canvas"); c0.width = Math.round(bmp.width * k0); c0.height = Math.round(bmp.height * k0);
    c0.getContext("2d").drawImage(bmp, 0, 0, c0.width, c0.height);
    const cut = await readPicture(await removeBackgroundOf(await canvasBlob(c0, "image/png")));
    const c1 = document.createElement("canvas"); c1.width = cut.width; c1.height = cut.height;
    c1.getContext("2d").drawImage(cut, 0, 0);
    const box = opaqueBox(c1);
    src = c1; sx = box.x; sy = box.y; sw = box.w; sh = box.h;
  }
  let cw, ch, dx = 0, dy = 0, dw, dh;
  if (opts.fit) {
    [cw, ch] = opts.fit;
    if (opts.transparent) { const k = Math.min(cw * 0.94 / sw, ch * 0.94 / sh); dw = sw * k; dh = sh * k; dx = (cw - dw) / 2; dy = ch * 0.97 - dh; }
    else { const k = Math.max(cw / sw, ch / sh); dw = sw * k; dh = sh * k; dx = (cw - dw) / 2; }
  } else {
    const k = Math.min(1, max / Math.max(sw, sh));
    cw = Math.round(sw * k); ch = Math.round(sh * k); dw = cw; dh = ch;
  }
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  if (!opts.transparent) { g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch); }
  g.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
  const w = await canvasBlob(c, "image/webp", opts.q || 0.8);
  if (w && w.type === "image/webp") return w;
  /* a phone that cannot make WebP: a cut-out stays transparent (PNG), a normal picture becomes JPEG */
  return opts.transparent ? await canvasBlob(c, "image/png") : await canvasBlob(c, "image/jpeg", 0.82);
}
async function uploadProductImage(id, file, noBg = false) {
  const blob = await shrinkImage(file, 900, {transparent: noBg}), ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const path = `${id}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const {error} = await sb.storage.from("product-images").upload(path, blob, {contentType: blob.type || "image/jpeg", upsert: false});
  if (error) throw new Error(error.message);
  return path;
}
const removeProductFiles = async paths => {
  const list = (paths || []).filter(p => p && !/^https?:/i.test(p));
  if (list.length) await sb.storage.from("product-images").remove(list);
};

/* category tiles: a flat, ordered list of the tree (parents first), each with its depth */
function catFlat(list, parent = null, depth = 0) {
  return list.filter(c => (c.parent_id || null) === parent).sort((a, b) => a.sort - b.sort)
    .flatMap(c => [{c, depth}, ...catFlat(list, c.id, depth + 1)]);
}
/* the names of the tiles above a tile, for example "Women, Ethnic Wear" */
function catPath(list, c) {
  const p = [];
  for (let x = list.find(z => z.id === c.parent_id); x; x = list.find(z => z.id === x.parent_id)) p.unshift(x.name);
  return p.join(", ");
}
let catSel = "", catSub = "";
async function catm() {
  adm();
  const list = await call(sb.from("categories").select("*").order("sort"));
  /* All needs no tile of its own: it shows every product */
  const skip = new Set(list.filter(c => c.main_key === "all").map(c => c.id));
  for (let more = true; more;) { more = false; for (const c of list) if (c.parent_id && skip.has(c.parent_id) && !skip.has(c.id)) { skip.add(c.id); more = true; } }
  const vis = list.filter(c => !skip.has(c.id));
  /* one chip row for the main tiles (swipe sideways); Festive Edits and Stock Clearance get a second row for the tiles inside them */
  const flat = catFlat(vis), roots = flat.filter(r => r.depth === 0).map(r => r.c);
  if (!roots.find(z => z.id === catSel)) { catSel = roots.length ? roots[0].id : ""; catSub = ""; }
  const selRow = roots.find(z => z.id === catSel), two = !!selRow && (selRow.main_key === "festive" || selRow.main_key === "clearance");
  const subs = two ? vis.filter(c => c.parent_id === catSel).sort((a, b) => a.sort - b.sort) : [];
  if (!subs.find(z => z.id === catSub)) catSub = "";
  const i0 = Math.max(0, flat.findIndex(r => r.c.id === catSel));
  let j0 = i0 + 1; while (j0 < flat.length && flat[j0].depth > 0) j0++;
  let shown = flat.slice(i0, j0);
  if (two && catSub) { const k = shown.findIndex(r => r.c.id === catSub); let e = k + 1; while (e < shown.length && shown[e].depth > shown[k].depth) e++; shown = [shown[0], ...shown.slice(k, e)]; }
  else if (two) shown = shown.filter(r => r.depth <= 1);
  const chip = (on, attr, label) => `<button type="button" ${attr} style="flex:none;white-space:nowrap;padding:8px 16px;border-radius:999px;border:1px solid ${on ? "#f3d98b" : "var(--line)"};background:${on ? "#f3d98b" : "transparent"};color:${on ? "#17171b" : "var(--mut)"};font:inherit;font-weight:700">${esc(label)}</button>`;
  const chips = `<div style="display:flex;gap:8px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none">${roots.map(z => chip(z.id === catSel, `data-cs="${z.id}"`, z.name)).join("")}</div>`
    + (two ? `<div style="display:flex;gap:8px;overflow-x:auto;padding:0 0 10px;scrollbar-width:none">${chip(!catSub, 'data-css=""', "All")}${subs.map(z => chip(z.id === catSub, `data-css="${z.id}"`, z.name)).join("")}</div>` : "");
  const pill = on => `padding:7px 16px;border-radius:999px;border:1px solid ${on ? "#7ddc9a" : "var(--line)"};background:${on ? "#7ddc9a" : "transparent"};color:${on ? "#17171b" : "var(--mut)"};font:inherit;font-weight:700`;
  $("#v").innerHTML = `<div class="card"><p class="note">Tap ON or OFF to show or hide a tile for customers. Tap Edit to add or change the picture of a tile, rename it, add a tile inside it, or delete it. The heading inside the Festive Edits tile (Christmas Edit, Diwali Edit...) is changed from its Edit. Stock Clearance works the same way: ON shows the Stock Clearance tab to customers.</p></div>` +
    chips + `<div class="card" style="padding:4px 14px">` + shown.map(({c, depth}) => `<div class="row" style="padding:10px 0"><span style="min-width:0"><b style="color:${["#f3d98b", "#f3d98b", "#7dd3fc", "#f1f2f6"][Math.min(depth, 3)]}">${esc(depth < 2 ? c.name.toUpperCase() : c.name)}</b>${depth ? `<br><span style="color:#9aa0ad;font-size:.78rem">${esc(catPath(list, c))}</span>` : ""}${c.main_key === "festive" ? `<br><span class="note">Heading inside: ${esc(c.heading || "not set")}</span>` : ""}</span>
      <span style="display:flex;gap:8px;align-items:center;flex:none"><button type="button" data-ct="${c.id}" data-a="tog" style="${pill(c.is_active)}">${c.is_active ? "ON" : "OFF"}</button><button class="link" type="button" data-ct="${c.id}" data-a="edit" style="padding:7px 4px">Edit</button></span></div>`).join("")
    + "</div>";
  const done = async () => { toast("Updated."); await catm(); };
  $("#v").querySelectorAll("[data-cs]").forEach(b => b.onclick = () => { catSel = b.dataset.cs; catSub = ""; catm(); });
  $("#v").querySelectorAll("[data-css]").forEach(b => b.onclick = () => { catSub = b.dataset.css; catm(); });
  $("#v").querySelectorAll("[data-ct]").forEach(b => b.onclick = () => act(b, async () => {
    const c = list.find(z => z.id === b.dataset.ct);
    if (b.dataset.a === "tog") { await call(sb.from("categories").update({is_active: !c.is_active}).eq("id", c.id)); return done(); }
    const main = !!c.main_key, fest = c.main_key === "festive", hasKids = list.some(z => z.parent_id === c.id);
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="sheet" style="text-align:left"><h2>${esc(c.name)}</h2>
      <div style="display:flex;align-items:center;gap:12px;margin:6px 0 12px"><img id="tpv" src="${esc(tileUrl(c.id))}" alt="" style="width:64px;height:80px;object-fit:cover;border-radius:10px;background:#eef0f3;flex:none" onerror="this.style.opacity=0.15"><span style="display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0"><button class="btn" data-p="up" type="button">Upload tile picture</button><button class="link" data-p="rm" type="button">Remove picture</button></span></div>
      <label style="display:flex;align-items:center;gap:10px;margin:0 0 12px"><input type="checkbox" id="tbg" style="width:auto;flex:none"><span>Remove background (transparent WebP)</span></label>
      <input type="file" accept="image/*" id="tpf" hidden>
      ${fest ? '<button class="btn" data-m="head" type="button">Edit heading</button>' : ""}
      ${main ? "" : '<button class="btn" data-m="ren" type="button">Rename</button>'}
      <button class="btn" data-m="add" type="button">Add a tile inside ${esc(c.name)}</button>
      ${main ? "" : '<button class="btn ghost" data-m="del" type="button">Delete this tile</button>'}
      <button class="link" data-m="x" type="button">Cancel</button></div>`;
    document.body.appendChild(m);
    const tpf = m.querySelector("#tpf"), tpv = m.querySelector("#tpv"), tbg = m.querySelector("#tbg");
    try { tbg.checked = localStorage.getItem("tileBg") !== "0"; } catch (_) { tbg.checked = true; }
    m.querySelector('[data-p="up"]').onclick = () => tpf.click();
    tpf.onchange = () => act(tpf, async () => {
      const file = tpf.files[0]; if (!file) return;
      try { localStorage.setItem("tileBg", tbg.checked ? "1" : "0"); } catch (_) {}
      const blob = await shrinkImage(file, 450, {fit: [360, 450], transparent: tbg.checked, q: 0.74});
      const {error} = await sb.storage.from("product-images").upload(tilePath(c.id), blob, {contentType: blob.type || "image/webp", upsert: true, cacheControl: "60"});
      if (error) throw new Error(error.message);
      tpv.style.opacity = 1; tpv.src = tileUrl(c.id); tpf.value = "";
      toast("Tile picture saved.");
    });
    m.querySelector('[data-p="rm"]').onclick = e => act(e.currentTarget, async () => {
      if (!confirm("Remove the picture of " + c.name + "?")) return;
      const {error} = await sb.storage.from("product-images").remove([tilePath(c.id)]);
      if (error) throw new Error(error.message);
      tpv.style.opacity = 0.15; toast("Tile picture removed.");
    });
    m.querySelectorAll("[data-m]").forEach(mb => mb.onclick = () => act(mb, async () => {
      const a = mb.dataset.m;
      if (a === "x") return m.remove();
      if (a === "head") {
        const n = (prompt("Heading inside Festive Edits, for example Christmas Edit, Diwali Edit, Onam Edit or Eid Edit", c.heading || "") || "").trim(); if (!n) return;
        await call(sb.from("categories").update({heading: n}).eq("id", c.id));
      } else if (a === "ren") {
        const n = (prompt("New name", c.name) || "").trim(); if (!n) return;
        await call(sb.from("categories").update({name: n}).eq("id", c.id));
      } else if (a === "add") {
        const n = (prompt("Name of the new tile inside " + c.name) || "").trim(); if (!n) return;
        const sort = Math.max(0, ...list.filter(z => z.parent_id === c.id).map(z => z.sort)) + 1;
        await call(sb.from("categories").insert({parent_id: c.id, name: n, sort}));
      } else {
        /* only this one tile is deleted; a tile that still has tiles inside it is not deleted */
        if (hasKids) { toast("This tile has tiles inside it. Delete or move those first.", true); return; }
        if (!confirm("Delete " + c.name + "? Products stay; only their link to this tile is removed.")) return;
        await call(sb.from("categories").delete().eq("id", c.id));
        try { await sb.storage.from("product-images").remove([tilePath(c.id)]); } catch (_) {}
      }
      m.remove(); await done();
    }));
  }));
}

/* the product list: edit, hide, move to Normal Products, delete; the quantity is shown here only, never to customers */
async function prodm() {
  adm();
  const [p, sw, st, cl, pl] = await Promise.all([
    call(sb.from("products").select("*").order("created_at", {ascending: false})),
    call(sb.from("catalog_switches").select("*").order("sort")),
    sb.from("product_stock").select("product_id,qty"),
    sb.from("categories").select("*").order("sort"),
    sb.from("product_categories").select("product_id,category_id")]);
  const ct = {list: cl.data || [], links: pl.data || []};
  const stock = Object.fromEntries((st.data || []).map(r => [r.product_id, r.qty]));
  const swOf = Object.fromEntries(sw.map(s => [s.key, s]));
  const clearance = sw.find(s => s.kind === "clearance");
  const typeOf = x => {
    if (x.offer_type === "seasonal") { const s = swOf[x.season_key]; return "Seasonal: " + (s ? s.heading + (s.active ? ", ON" : ", OFF") : ""); }
    if (x.offer_type === "clearance") return "Stock Clearance Offer";
    const o = OFFER_NAMES.find(z => z[0] === (x.offer_type || ""));
    return o ? o[1] : "Normal Product";
  };
  const qtyOf = x => stock[x.id] === undefined ? "Quantity not set" : "Quantity " + stock[x.id];
  const shown = p.filter(x => prodFilter === "all" || (prodFilter === "normal" ? !x.offer_type : x.offer_type === prodFilter));
  const thumb = x => { const u = prodPhotos(x)[0]; return u ? `<img src="${esc(prodImgUrl(u))}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:10px;flex:none">` : ""; };
  $("#v").innerHTML = `<button class="btn" id="addp" type="button">Add a product</button>
  <label style="margin-top:12px">Show<select id="pfil">${[["all", "All products"], ["normal", "Normal Products"], ["special", "Special Offer"], ["seasonal", "Seasonal Offer"], ["clearance", "Stock Clearance Offer"]].map(([k, l]) => `<option value="${k}"${k === prodFilter ? " selected" : ""}>${l}</option>`).join("")}</select></label>
  ${shown.map(x => `<div class="card"><div class="row" style="border:0;align-items:flex-start"><span style="display:flex;gap:10px;min-width:0">${thumb(x)}<span><b>${esc(x.name)}</b>${x.active ? "" : ' <span class="tag">Hidden</span>'}<br><span class="note">${adminPrice(x)}, ${+x.pv} PV${x.pool_category ? ", Category " + x.pool_category : ", no pool category: no level income on repurchase"}${x.hsn_code ? ", HSN " + esc(x.hsn_code) : ""}${x.gst_percent !== null && x.gst_percent !== undefined ? ", GST " + +x.gst_percent + "%" : ""}<br>${esc(typeOf(x))}${x.catalog_category ? ", " + esc(x.catalog_category) : ""}${x.item_type ? ", " + esc(x.item_type) : ""}${x.is_combo ? ", Combo" : ""}${(x.sizes || []).length ? "<br>Sizes: " + esc(x.sizes.join(", ")) : ""}${(x.colours || []).length ? "<br>Colours: " + esc(x.colours.join(", ")) : ""}<br>${qtyOf(x)}${stock[x.id] === 0 ? ' <span class="tag">Out of Stock</span>' : ""}</span></span></span><button class="link" data-pv="${x.id}" data-to="${x.active ? 0 : 1}" type="button">${x.active ? "Hide" : "Show"}</button></div>
    <button class="btn" data-pe="${x.id}" type="button">Edit</button>
    ${x.offer_type ? `<button class="btn" data-pn="${x.id}" type="button">Move to Normal Products</button>` : ""}
    <button class="btn ghost" data-pd="${x.id}" type="button">Delete</button></div>`).join("") || '<p class="mut">No products here.</p>'}`;
  $("#addp").onclick = () => { prodForm(null, sw, stock, ct); window.scrollTo(0, 0); };
  $("#pfil").onchange = e => { prodFilter = e.target.value; prodm(); };
  $("#v").querySelectorAll("[data-pe]").forEach(b => b.onclick = () => { prodForm(p.find(z => z.id === b.dataset.pe), sw, stock, ct); window.scrollTo(0, 0); });
  $("#v").querySelectorAll("[data-pv]").forEach(b => b.onclick = () => act(b, async () => {
    await call(sb.from("products").update({active: b.dataset.to === "1"}).eq("id", b.dataset.pv));
    await prodm();
  }));
  $("#v").querySelectorAll("[data-pn]").forEach(b => b.onclick = () => act(b, async () => {
    if (!confirm("Move this product to Normal Products?")) return;
    await call(sb.rpc("move_product_to_normal", {p_product: b.dataset.pn}));
    toast("Moved to Normal Products."); await prodm();
  }));
  $("#v").querySelectorAll("[data-pd]").forEach(b => b.onclick = () => act(b, async () => {
    const x = p.find(z => z.id === b.dataset.pd);
    if (!confirm("Delete " + x.name + " for ever? This cannot be undone. Old orders keep their records.")) return;
    const paths = await call(sb.rpc("delete_product", {p_product: x.id}));
    await removeProductFiles(paths);
    toast("Product deleted."); await prodm();
  }));
}

/* the picture of a category tile: one picture per tile, made 360 x 450 and saved as a small WebP; it is kept under the id of the tile, so renaming the tile does not lose it */
const tilePath = id => `tiles/cat_${id}.webp`;
const tileUrl = id => prodImgUrl(tilePath(id)) + "?t=" + Date.now();

/* one form for adding and for editing a product; the ON/OFF of a season or of Stock Clearance is set here only */
function prodForm(x, sw, stock, ct) {
  const isNew = !x; x = x || {};
  const id = x.id || newUuid();
  const origPhotos = prodPhotos(x), photos = origPhotos.slice();
  const sizesSel = new Set((x.sizes || []).filter(s => SIZE_CHOICES.includes(s)));
  const otherSizes = (x.sizes || []).filter(s => !SIZE_CHOICES.includes(s)).join(", ");
  const head = Object.fromEntries(sw.map(s => [s.key, s.heading]));
  const qty = stock[x.id];
  const fest = (ct.list || []).find(c => c.main_key === "festive");
  const T = ct.list || [], MAIN_OF = {Mens: "men", Womens: "women", Kids: "kids"};
  const kidsOf = id => T.filter(c => c.parent_id === id).sort((p, q) => p.sort - q.sort);
  const rootOf = c => { while (c && c.parent_id) c = T.find(z => z.id === c.parent_id); return c; };
  /* the tile this product sits in now (one normal tile, and maybe one Festive Edits tile) */
  let chain = [], festOn = false, bothOn = false, ccInit = x.catalog_category || "";
  /* Teens > Boys or Girls > item: the same item under the other gender too (for "both" products) */
  const twinOf = id => {
    const path = [];
    for (let c = T.find(z => z.id === id); c && c.parent_id; ) {
      const p = T.find(z => z.id === c.parent_id), kr = p && T.find(z => z.id === p.parent_id);
      if (p && p.name === "Teens" && kr && kr.main_key === "kids") {
        let n = kidsOf(p.id).find(z => z.id !== c.id);
        for (const nm of path) { if (!n) break; n = kidsOf(n.id).find(z => z.name.toLowerCase() === nm.toLowerCase()); }
        return n || null;
      }
      path.unshift(c.name); c = p;
    }
    return null;
  };
  /* the same tile inside Festive Edits or Stock Clearance: the same names below Women, Men, Kids or Teens (as far down as that tree goes) */
  const mirror = (top, leafId) => {
    const names = []; let root = null;
    for (let c = T.find(z => z.id === leafId); c; c = T.find(z => z.id === c.parent_id)) { if (c.parent_id) names.unshift(c.name); else root = c; }
    const ti = names.indexOf("Teens"), start = kidsOf(top.id).find(c => c.name.toLowerCase() === (ti >= 0 ? "teens" : root.name.toLowerCase()));
    let n = start; if (!n) return null;
    for (const nm of ti >= 0 ? names.slice(ti + 1) : names) { const k = kidsOf(n.id).find(c => c.name.toLowerCase() === nm.toLowerCase()); if (!k) break; n = k; }
    return n;
  };
  const clrRow = (ct.list || []).find(c => c.main_key === "clearance");
  const myLinks = (ct.links || []).filter(l => l.product_id === x.id).map(l => l.category_id);
  for (const l of (ct.links || []).filter(l => l.product_id === x.id)) {
    if (chain.length && twinOf(chain[chain.length - 1]) && twinOf(chain[chain.length - 1]).id === l.category_id) { bothOn = true; continue; }
    const node = T.find(c => c.id === l.category_id), root = rootOf(node);
    if (!root) continue;
    if (root.main_key === "festive") { festOn = true; continue; }
    if (root.main_key === "clearance") continue;
    const path = []; for (let c = node; c && c.parent_id; c = T.find(z => z.id === c.parent_id)) path.unshift(c.id);
    if (chain.length && twinOf(path[path.length - 1]) && myLinks.includes(chain[chain.length - 1])) { bothOn = true; continue; }
    chain = path; if (!ccInit) ccInit = {men: "Mens", women: "Womens", kids: "Kids"}[root.main_key] || "";
  }
  $("#v").innerHTML = `<button class="link" id="pb" type="button">← Back to products</button>
  <form id="pf2" class="card"><h2>${isNew ? "Add a product" : "Edit product"}</h2>
    <label>Name<input name="name" required value="${esc(x.name || "")}"></label>
    <p class="note" style="margin:0 0 6px">Photos</p><div id="ph" style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:8px"></div>
    <label>Add photos (you can choose many)<input name="img" type="file" accept="image/*" multiple></label>
    <label style="display:flex;align-items:center;gap:10px;margin:0 0 10px"><input type="checkbox" name="nobg" style="width:auto;flex:none"><span>Remove background (transparent WebP). Leave it unticked to keep the background.</span></label>
    <label>Original price (₹), shown cut with a line<input name="mrp" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Example: 2500" value="${x.mrp ?? ""}"></label>
    <label>Offer price (₹), the customer pays this<input name="price" type="number" min="1" step="0.01" required inputmode="decimal" placeholder="Example: 1200" value="${x.price ?? ""}"></label>
    <label>Discount (% OFF), worked out from the two prices; you can also type it here to set the offer price<input name="off" type="number" min="0" max="99" step="1" inputmode="decimal"></label>
    <label>PV<input name="pv" type="number" min="0" step="0.01" required inputmode="decimal" value="${x.pv ?? 0}"></label>
    <div data-age hidden><label>Age from (years, for Kids and Teens)<input name="amin" type="number" min="0" max="25" step="0.5" inputmode="decimal" placeholder="Example: 3" value="${x.age_min ?? ""}"></label>
    <label>Age to (years)<input name="amax" type="number" min="0" max="25" step="0.5" inputmode="decimal" placeholder="Example: 5" value="${x.age_max ?? ""}"></label></div>
    <label>HSN code<input name="hsn" autocomplete="off" value="${esc(x.hsn_code || "")}"></label>
    <label>GST % included in the price (empty = company rate)<input name="gst" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${x.gst_percent ?? ""}"></label>
    <label>Pool category<select name="cat"${isNew ? " required" : ""}>${isNew ? '<option value="" disabled selected>Choose category</option>' : '<option value="">No category</option>'}${POOL_CATS.map(c => `<option value="${c}"${+x.pool_category === c ? " selected" : ""}>Category ${c}</option>`).join("")}</select></label>
    <label>Product type<select name="ot">${OFFER_NAMES.filter(o => o[0] !== "seasonal").map(([k, l]) => `<option value="${k}"${(x.offer_type || "") === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    <div data-on hidden><label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="on" style="width:auto;flex:none"><span id="onl"></span></label></div>
    <label>Category<select name="cc" required><option value="" disabled>Choose category</option>${[["Mens", "Men"], ["Womens", "Women"], ["Kids", "Kids"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
    <div id="ctsel"></div>
    <div data-both hidden><label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="both" style="width:auto;flex:none"><span>This item is for both Boys and Girls (show it under the other one too)</span></label></div>
    <label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="fest" style="width:auto;flex:none"><span>Also show this product in Festive Edits</span></label>
    <div data-fh hidden><label>Festive Edits heading (shown inside the Festive Edits tile)<input name="fh" autocomplete="off" placeholder="Example: Christmas Edit" value="${esc(fest ? fest.heading || "" : "")}"></label></div>
    <label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="combo" style="width:auto;flex:none"${x.is_combo ? " checked" : ""}><span>This is a combo (more than one item)</span></label>
    <label>Items in the combo<input name="ci" value="${esc(x.combo_items || "")}" placeholder="Example: Shirt, Pant, Belt"></label>
    <p class="note" style="margin:0 0 6px">Sizes</p><div id="szs" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px"></div>
    <label>Other sizes, separated by commas<input name="osz" value="${esc(otherSizes)}" placeholder="Example: Free Size, 28, 30"></label>
    <label>Colours, separated by commas<input name="cl" value="${esc((x.colours || []).join(", "))}" placeholder="Red, Blue, Black"></label>
    <label>Quantity in stock (shown only here, never to customers)<input name="qty" type="number" min="0" step="1" inputmode="numeric" value="${qty ?? ""}"${isNew ? " required" : ""} placeholder="${qty === undefined ? "Not set" : ""}"></label>
    <button class="btn">Save product</button></form>`;
  const f = $("#pf2"), g = n => f.elements[n];
  const paintPhotos = () => {
    $("#ph").innerHTML = photos.map((p, i) => `<div style="position:relative"><img src="${esc(prodImgUrl(p))}" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:10px;display:block"><button type="button" data-rp="${i}" aria-label="Remove photo" style="position:absolute;top:-6px;right:-6px;width:26px;height:26px;border-radius:13px;border:0;background:#fff;color:#17171b;font-weight:700">×</button></div>`).join("") || '<span class="note">No photo yet.</span>';
    $("#ph").querySelectorAll("[data-rp]").forEach(b => b.onclick = () => { photos.splice(+b.dataset.rp, 1); paintPhotos(); });
  };
  const paintSizes = () => {
    const all = SIZE_CHOICES.every(s => sizesSel.has(s));
    $("#szs").innerHTML = `<button type="button" data-all="1" style="${chipStyle(all)}">All Sizes</button>` + SIZE_CHOICES.map(s => `<button type="button" data-sz="${s}" style="${chipStyle(sizesSel.has(s))}">${s}</button>`).join("");
    $("#szs").querySelector("[data-all]").onclick = () => { if (all) sizesSel.clear(); else SIZE_CHOICES.forEach(s => sizesSel.add(s)); paintSizes(); };
    $("#szs").querySelectorAll("[data-sz]").forEach(b => b.onclick = () => { const s = b.dataset.sz; if (sizesSel.has(s)) sizesSel.delete(s); else sizesSel.add(s); paintSizes(); });
  };
  /* the tile of the product: Category, then one list for every level, down to the last tile */
  const paintTiles = () => {
    let parent = T.find(c => c.main_key === MAIN_OF[g("cc").value]), h = "", i = 0;
    while (parent) {
      const kids = kidsOf(parent.id); if (!kids.length) break;
      h += `<label>${i ? "Then choose" : "Tile"}<select data-lv="${i}"><option value="">Choose</option>${kids.map(k => `<option value="${k.id}"${chain[i] === k.id ? " selected" : ""}>${esc(k.name)}${k.is_active ? "" : " (OFF)"}</option>`).join("")}</select></label>`;
      parent = kids.find(k => k.id === chain[i]); i++;
    }
    $("#ctsel").innerHTML = h;
    $("#ctsel").querySelectorAll("[data-lv]").forEach(sel => sel.onchange = () => { chain = chain.slice(0, +sel.dataset.lv); if (sel.value) chain.push(sel.value); paintTiles(); });
    f.querySelector("[data-both]").hidden = !(chain.length && twinOf(chain[chain.length - 1]));
    f.querySelector("[data-age]").hidden = g("cc").value !== "Kids";
  };
  /* original price, offer price and % OFF stay in step */
  const calcOff = () => {
    const m = +g("mrp").value, p = +g("price").value;
    g("off").value = m > 0 && p > 0 && m > p ? Math.round((m - p) / m * 100) : "";
  };
  const calcPrice = () => {
    const m = +g("mrp").value, o = +g("off").value;
    if (m > 0 && o > 0 && o < 100) g("price").value = Math.round(m * (100 - o)) / 100;
  };
  /* the ON tick shows only for Stock Clearance */
  const syncType = () => {
    const t = g("ot").value;
    f.querySelector("[data-on]").hidden = true;
    if (t === "clearance") {
      const s = sw.find(z => z.kind === "clearance");
      g("on").checked = !!(s && s.active);
      $("#onl").textContent = "Show Stock Clearance Offer to customers now (ON). It applies to every clearance product.";
    }
  };
  const syncFh = () => { f.querySelector("[data-fh]").hidden = !g("fest").checked; };
  g("cc").value = ccInit; g("fest").checked = festOn; g("both").checked = bothOn;
  g("fest").onchange = syncFh;
  paintPhotos(); paintSizes(); paintTiles(); calcOff(); syncType(); syncFh();
  g("ot").onchange = syncType;
  g("cc").onchange = () => { chain = []; paintTiles(); };
  g("mrp").oninput = calcOff;
  g("price").oninput = calcOff;
  g("off").oninput = calcPrice;
  $("#pb").onclick = () => prodm();
  f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      const type = g("ot").value, qtyTxt = g("qty").value.trim();
      const mrpTxt = g("mrp").value.trim(), price = +g("price").value;
      if (isNew && qtyTxt === "") throw new Error("Enter the quantity.");
      if (mrpTxt !== "" && +mrpTxt < price) throw new Error("The original price must not be lower than the offer price.");
      const ccKey = MAIN_OF[g("cc").value], root = T.find(c => c.main_key === ccKey), leaf = chain[chain.length - 1];
      if (!root) throw new Error("Choose the category: Men, Women or Kids.");
      if (!leaf || kidsOf(leaf).length) throw new Error("Choose the last tile, for example Women > Ethnic Wear > Kurtas & Kurtis > Straight Kurtas.");
      const catIds = [leaf], twin = g("both").checked && twinOf(leaf);
      if (twin) catIds.push(twin.id);
      for (const [on, top, label] of [[g("fest").checked, fest, "Festive Edits"], [type === "clearance", clrRow, "Stock Clearance"]]) {
        if (!on) continue;
        if (!top) throw new Error(label + " has no tiles yet. Run the SQL file tiles3.sql in Supabase first.");
        for (const id of twin ? [leaf, twin.id] : [leaf]) { const m = mirror(top, id); if (!m) throw new Error(label + " has no " + root.name + " tile."); catIds.push(m.id); }
      }
      const sizes = [...new Set([...SIZE_CHOICES.filter(s => sizesSel.has(s)), ...csvList(g("osz").value)])];
      const uploaded = [];
      try {
        for (const file of [...g("img").files]) uploaded.push(await uploadProductImage(id, file, g("nobg").checked));
        await call(sb.rpc("save_product", {p_id: id, p_data: {
          name: g("name").value.trim(), price, pv: +g("pv").value,
          pool_category: g("cat").value ? +g("cat").value : null, hsn_code: g("hsn").value.trim(), gst_percent: g("gst").value === "" ? null : +g("gst").value,
          catalog_category: g("cc").value, is_combo: g("combo").checked, combo_items: g("ci").value.trim(),
          offer_type: type || null, offer_on: null,
          category_ids: catIds,
          sizes, colours: csvList(g("cl").value),
          image_paths: photos.concat(uploaded), stock_qty: qtyTxt === "" ? null : +qtyTxt}}));
        /* the original price and the item type are saved straight on the product row */
        const fh = g("fh").value.trim();
        if (fest && fh && g("fest").checked) await call(sb.from("categories").update({heading: fh}).eq("id", fest.id));
        await call(sb.from("products").update({mrp: mrpTxt === "" ? null : +mrpTxt, age_min: g("cc").value === "Kids" && g("amin").value !== "" ? +g("amin").value : null, age_max: g("cc").value === "Kids" && g("amax").value !== "" ? +g("amax").value : null}).eq("id", id));
      } catch (ex) { await removeProductFiles(uploaded); throw ex; }
      await removeProductFiles(origPhotos.filter(p => !photos.includes(p)));
      toast("Product saved."); await prodm();
    });
  };
}
async function bvrun() {
  adm();
  const r = await call(sb.from("binary_runs").select("*").order("created_at", {ascending: false}).limit(30));
  const M = await mmap(r.map(x => x.user_id));
  $("#v").innerHTML = `<div class="card"><h2>BV matching</h2><p class="note">Pair matching, the daily cap of the rank (Associate and Bronze 2,000, Silver and Gold 3,000, Platinum 4,000, Sapphire 5,000, Emerald 6,000, Diamond 7,000) and forfeit happen automatically whenever BV is added. Nothing needs to be run daily.</p></div>
  <div class="card"><h2>12 month FIFO expiry</h2><p class="note">Removes BV older than 12 months for members who have made their first withdrawal. Run it once a day.</p><button class="btn" id="ex">Run FIFO expiry now</button></div>
  <div class="card"><h2>Recent matching</h2>${r.map(x => `<div class="row"><span>${mc(M[x.user_id], x.user_id)}<br><span class="note">${esc(x.run_date)}, ${x.pairs} pair(s)${+x.forfeited_bv ? ", forfeited " + x.forfeited_bv + " BV" : ""}</span></span><b>${inr(x.income)}</b></div>`).join("") || '<p class="mut">No matching yet.</p>'}</div>`;
  $("#ex").onclick = e => act(e.target, async () => { const n = await call(sb.rpc("expire_old_bv")); toast(`Done. ${n} BV entries expired.`); await bvrun(); });
}
async function pubedit() {
  adm();
  const i = (await sb.rpc("public_info")).data || {};
  $("#v").innerHTML = `<form id="pe" class="card"><h2>Pages on the welcome screen</h2><p class="note">Have the wording checked by your legal adviser before you publish it.</p>
    <label>About us<textarea name="about_text">${esc(i.about_text)}</textarea></label><label>Opportunity<textarea name="opportunity_text">${esc(i.opportunity_text)}</textarea></label>
    <label>Contact phone<input name="help_phone" value="${esc(i.help_phone)}"></label><label>Contact email<input name="help_email" type="email" value="${esc(i.help_email)}"></label>
    <label>Contact hours<input name="help_hours" value="${esc(i.help_hours)}"></label><button class="btn">Save</button></form>`;
  $("#pe").onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    act($(".btn"), async () => { for (const [k, v] of Object.entries(d)) await call(sb.rpc("set_public_page", {p_key: k, p_value: v.trim()})); Object.assign(cfg, d); toast("Saved."); });
  };
    }
