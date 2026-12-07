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
  ["Product Management", [["Products", "prodm"]]], ["Purchase & Procurement"], ["Inventory & Warehouse"], ["Logistics & Distribution"], ["Legal & Compliance"], ["Quality Control"], ["Training & Development"]];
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
const CAT_NAMES = ["Mens", "Womens", "Kids"];
const OFFER_NAMES = [["special", "Special Offer"], ["seasonal", "Seasonal Offer"], ["clearance", "Stock Clearance Offer"]];
const csvList = s => [...new Set(String(s || "").split(",").map(x => x.trim()).filter(Boolean))];
/* the picture is made smaller on the phone before it is uploaded */
async function shrinkImage(file) {
  try {
    const bmp = await createImageBitmap(file), s = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas"); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82));
    return b || file;
  } catch (_) { return file; }
}
async function uploadProductImage(id, file) {
  const blob = await shrinkImage(file), path = `${id}/${Date.now()}.jpg`;
  const {error} = await sb.storage.from("product-images").upload(path, blob, {contentType: "image/jpeg", upsert: false});
  if (error) throw new Error(error.message);
  return path;
}
/* the catalog fields are the same in the Add form and in every product: category, combo, offer, season, sizes, colours, picture */
const catFields = (x, seasons, isNew) => `
  <label>Category<select name="cc"${isNew ? " required" : ""}>${isNew ? '<option value="" disabled selected>Choose category</option>' : '<option value="">No category</option>'}${CAT_NAMES.map(c => `<option value="${c}"${x.catalog_category === c ? " selected" : ""}>${c}</option>`).join("")}</select></label>
  <label style="display:flex;align-items:center;gap:10px;margin:8px 0"><input type="checkbox" name="combo" style="width:auto;flex:none"${x.is_combo ? " checked" : ""}><span>This is a combo (more than one item)</span></label>
  <label>Items in the combo<input name="ci" value="${esc(x.combo_items || "")}" placeholder="Example: Shirt, Pant, Belt"></label>
  <label>Offer<select name="ot"><option value="">No offer</option>${OFFER_NAMES.map(([k, l]) => `<option value="${k}"${x.offer_type === k ? " selected" : ""}>${l}</option>`).join("")}</select></label>
  <label>Season or festival (only for Seasonal Offer)<select name="sk"><option value="">Choose</option>${seasons.map(s => `<option value="${esc(s.key)}"${x.season_key === s.key ? " selected" : ""}>${esc(s.heading)}</option>`).join("")}</select></label>
  <label>Sizes, separated by commas<input name="sz" value="${esc((x.sizes || []).join(", "))}" placeholder="S, M, L, XL"></label>
  <label>Colours, separated by commas<input name="cl" value="${esc((x.colours || []).join(", "))}" placeholder="Red, Blue, Black"></label>
  <label>Picture<input name="img" type="file" accept="image/*"></label>`;
function readCatFields(box) {
  const g = n => box.querySelector(`[name="${n}"]`), ot = g("ot").value;
  if (ot === "seasonal" && !g("sk").value) throw new Error("Choose the season or festival for a Seasonal Offer.");
  return {catalog_category: g("cc").value || null, is_combo: g("combo").checked, combo_items: g("ci").value.trim() || null,
    offer_type: ot || null, season_key: ot === "seasonal" ? g("sk").value : null, sizes: csvList(g("sz").value), colours: csvList(g("cl").value)};
}
async function prodm() {
  adm();
  const [p, sw] = await Promise.all([call(sb.from("products").select("*").order("created_at", {ascending: false})), call(sb.from("catalog_switches").select("*").order("sort"))]);
  const seasons = sw.filter(s => s.kind === "season");
  const catOpts = sel => `<option value="">No category</option>${POOL_CATS.map(c => `<option value="${c}"${+sel === c ? " selected" : ""}>Category ${c}</option>`).join("")}`;
  const tagLine = x => [x.catalog_category, x.is_combo ? "Combo" : "", x.offer_type ? (OFFER_NAMES.find(o => o[0] === x.offer_type) || [])[1] : ""].filter(Boolean).join(", ");
  $("#v").innerHTML = `<div class="card"><h2>Seasonal offers and stock clearance</h2>
    <p class="note">Change a heading and press Save. Turn a season or festival ON only while it runs and OFF when it ends. Customers see only the headings that are ON. Stock Clearance Offer is shown to customers only while it is ON.</p>
    ${sw.map(s => `<div style="margin:10px 0">${s.kind === "clearance" ? `<b>${esc(s.heading)}</b>` : `<label>Heading<input data-swh="${esc(s.key)}" value="${esc(s.heading)}"></label>`}
      <div style="display:flex;gap:8px;margin-top:6px">${s.kind === "clearance" ? "" : `<button class="btn" data-sw="${esc(s.key)}" data-m="save" type="button">Save</button>`}<button class="btn" data-sw="${esc(s.key)}" data-m="toggle" type="button">${s.active ? "ON, tap to turn OFF" : "OFF, tap to turn ON"}</button></div></div>`).join("")}</div>
  <form id="pf2" class="card"><h2>Add a product</h2><label>Name<input name="name" required></label><label>Description<input name="description"></label>
    <label>Price (₹)<input name="price" type="number" min="1" step="0.01" required inputmode="decimal"></label><label>BV (business volume)<input name="pv" type="number" min="0" step="0.01" value="0" required inputmode="decimal"></label>
    <label>HSN code<input name="hsn" autocomplete="off"></label>
    <label>GST % included in the price (empty = company rate)<input name="gst" type="number" min="0" max="100" step="0.01" inputmode="decimal"></label>
    <label>Pool category<select name="cat" required><option value="" disabled selected>Choose category</option>${POOL_CATS.map(c => `<option value="${c}">Category ${c}</option>`).join("")}</select></label>
    ${catFields({}, seasons, true)}
    <button class="btn">Add product</button></form>
  ${p.map(x => `<div class="card" data-box="${x.id}"><div class="row" style="border:0"><span><b>${esc(x.name)}</b><br><span class="note">${inr(x.price)}, ${+x.pv} BV${x.pool_category ? ", Category " + x.pool_category : ", no pool category: no level income on repurchase"}${x.hsn_code ? ", HSN " + esc(x.hsn_code) : ""}${x.gst_percent !== null && x.gst_percent !== undefined ? ", GST " + +x.gst_percent + "%" : ""}<br>${esc(tagLine(x)) || "No catalog details yet"}${(x.sizes || []).length ? "<br>Sizes: " + esc(x.sizes.join(", ")) : ""}${(x.colours || []).length ? "<br>Colours: " + esc(x.colours.join(", ")) : ""}</span></span><button class="link" data-id="${x.id}" data-a="${x.active ? 0 : 1}">${x.active ? "Hide" : "Show"}</button></div>
    <label>Pool category<select data-cat="${x.id}">${catOpts(x.pool_category)}</select></label>
    <div style="display:flex;gap:8px;align-items:flex-end"><label style="flex:1">HSN code<input data-hsn="${x.id}" value="${esc(x.hsn_code || "")}" autocomplete="off"></label><label style="flex:1">GST %<input data-gst="${x.id}" type="number" min="0" max="100" step="0.01" inputmode="decimal" value="${x.gst_percent ?? ""}"></label><button class="btn" data-tax="${x.id}" type="button" style="width:auto;padding:0 16px">Save</button></div>
    <details style="margin-top:10px"><summary>Catalog details</summary>${catFields(x, seasons, false)}<button class="btn" data-savecat="${x.id}" type="button">Save catalog details</button></details></div>`).join("")}`;
  $("#pf2").onsubmit = e => {
    e.preventDefault(); const form = e.target, f = Object.fromEntries(new FormData(form));
    act($(".btn", form), async () => {
      const row = await call(sb.from("products").insert({name: f.name.trim(), description: f.description.trim() || null, price: +f.price, pv: +f.pv, pool_category: +f.cat, hsn_code: f.hsn.trim() || null, gst_percent: f.gst === "" ? null : +f.gst, ...readCatFields(form)}).select("id").single());
      const file = form.querySelector('[name="img"]').files[0];
      if (file) await call(sb.from("products").update({image_path: await uploadProductImage(row.id, file)}).eq("id", row.id));
      toast("Product added."); await prodm();
    });
  };
  $("#v").querySelectorAll("[data-a]").forEach(b => b.onclick = () => act(b, async () => { await call(sb.from("products").update({active: b.dataset.a === "1"}).eq("id", b.dataset.id)); await prodm(); }));
  $("#v").querySelectorAll("[data-tax]").forEach(b => b.onclick = () => act(b, async () => {
    const id = b.dataset.tax, hsn = $(`[data-hsn="${id}"]`).value, gst = $(`[data-gst="${id}"]`).value;
    await call(sb.rpc("set_product_tax", {p_product: id, p_hsn: hsn, p_gst: gst === "" ? null : +gst}));
    toast("Tax details saved."); await prodm();
  }));
  $("#v").querySelectorAll("[data-cat]").forEach(s => s.onchange = () => act(s, async () => {
    await call(sb.rpc("set_product_pool_category", {p_product: s.dataset.cat, p_category: s.value ? +s.value : null}));
    toast("Category saved."); await prodm();
  }));
  $("#v").querySelectorAll("[data-savecat]").forEach(b => b.onclick = () => act(b, async () => {
    const id = b.dataset.savecat, box = b.closest("[data-box]"), patch = readCatFields(box), file = box.querySelector('[name="img"]').files[0];
    if (file) patch.image_path = await uploadProductImage(id, file);
    await call(sb.from("products").update(patch).eq("id", id));
    toast("Catalog details saved."); await prodm();
  }));
  $("#v").querySelectorAll("[data-sw]").forEach(b => b.onclick = () => act(b, async () => {
    const k = b.dataset.sw, s = sw.find(z => z.key === k), h = $(`[data-swh="${k}"]`);
    await call(sb.rpc("set_catalog_switch", {p_key: k, p_heading: h ? h.value : s.heading, p_active: b.dataset.m === "toggle" ? !s.active : s.active}));
    toast("Saved."); await prodm();
  }));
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
