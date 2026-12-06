/* OCTO7 | reports.js - Tax & Compliance and Audit & Reconciliation reports (Accounts & Finance tile) */
const pad2 = n => String(n).padStart(2, "0");
const lastDay = (y, m) => new Date(y, m, 0).getDate();
const rsum = (rows, k) => rows.reduce((s, r) => s + (+r[k] || 0), 0);
const r2 = n => Math.round(n * 100) / 100;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const dmy = d => { const [y, m, dd] = d.split("-"); return `${dd}-${m}-${y}`; };

/* a total row under the table: label in the first column, sums in the money and number columns */
const totalRowOf = (cols, label, rows) => cols.map(([k, , t], i) => i === 0 ? label : t ? r2(rsum(rows, k)) : "");
const countBy = (rows, k, v) => rows.filter(r => r[k] === v);

const REPORTS = {
  taxsales: {
    title: "Sales & Invoices Report", file: "sales", rpc: "report_sales", mode: "range",
    cols: [["invoice_no", "Invoice Number"], ["order_date", "Order Date & Time"], ["user_id", "Member ID"], ["member_name", "Customer Name"], ["state", "State"],
      ["order_type", "Order Type"], ["products", "Product / Category"], ["quantity", "Quantity", "n"], ["gross", "Gross Order Amount", "n"], ["discount", "Discount", "n"],
      ["tax", "Tax / GST Amount", "n"], ["net", "Net Amount", "n"], ["payment_status", "Payment Status"], ["payment_method", "Payment Method"], ["payment_ref", "Payment Reference ID"]],
    lines: rows => {
      const p = countBy(rows, "payment_status", "Paid"), q = countBy(rows, "payment_status", "Pending"), c = countBy(rows, "payment_status", "Cancelled");
      return [["Paid orders (count)", p.length], ["Paid gross amount", r2(rsum(p, "gross"))], ["Paid tax / GST", r2(rsum(p, "tax"))], ["Paid net amount", r2(rsum(p, "net"))],
        ["Pending orders (count)", q.length], ["Pending net amount", r2(rsum(q, "net"))], ["Cancelled orders (count)", c.length], ["Cancelled net amount", r2(rsum(c, "net"))]];
    },
    total: (cols, rows) => totalRowOf(cols, "TOTAL (Paid orders only)", countBy(rows, "payment_status", "Paid"))
  },
  taxcomm: {
    title: "Commission Earned Report", file: "commission_earned", rpc: "report_commissions", mode: "range",
    cols: [["txn_id", "Transaction ID"], ["txn_date", "Transaction Date & Time"], ["user_id", "Member ID"], ["member_name", "Member Name"], ["commission_type", "Commission Type"],
      ["gross_commission", "Gross Commission Amount", "n"], ["note", "Note"]],
    lines: rows => {
      const types = [...new Set(rows.map(r => r.commission_type))].sort();
      return [["Total commission (count)", rows.length], ["Total commission amount", r2(rsum(rows, "gross_commission"))],
        ...types.map(t => [t + " (amount)", r2(rsum(countBy(rows, "commission_type", t), "gross_commission"))])];
    },
    total: (cols, rows) => totalRowOf(cols, "TOTAL", rows)
  },
  taxpay: {
    title: "Payouts Report", file: "payouts", rpc: "report_payouts", mode: "range",
    cols: [["payout_id", "Payout ID"], ["requested_on", "Requested On"], ["processed_on", "Processed On"], ["user_id", "Member ID"], ["member_name", "Member Name"],
      ["commission_type", "Commission Type"], ["gross_amount", "Gross Amount", "n"], ["tds", "TDS Deducted", "n"], ["other_deductions", "Other Deductions (admin charge)", "n"],
      ["net_payout", "Net Payout Amount", "n"], ["payout_mode", "Payout Mode"], ["payout_status", "Payout Status"], ["utr", "UTR / Bank Reference Number"]],
    lines: rows => {
      const p = countBy(rows, "payout_status", "Paid"), q = countBy(rows, "payout_status", "Pending"), x = countBy(rows, "payout_status", "Rejected");
      return [["Paid payouts (count)", p.length], ["Paid gross amount", r2(rsum(p, "gross_amount"))], ["Paid TDS", r2(rsum(p, "tds"))],
        ["Paid other deductions", r2(rsum(p, "other_deductions"))], ["Paid net payout", r2(rsum(p, "net_payout"))],
        ["Pending payouts (count)", q.length], ["Pending net payout", r2(rsum(q, "net_payout"))], ["Rejected requests (count)", x.length], ["Rejected gross amount", r2(rsum(x, "gross_amount"))]];
    },
    total: (cols, rows) => totalRowOf(cols, "TOTAL (Paid payouts only)", countBy(rows, "payout_status", "Paid"))
  },
  taxtds: {
    title: "TDS Summary Report", file: "tds", rpc: "report_tds", mode: "range",
    cols: [["tds_date", "Date"], ["recipient_type", "Recipient Type"], ["user_id", "Member / Person ID"], ["member_name", "Name"], ["pan", "PAN Number"],
      ["taxable_amount", "Gross Taxable Amount", "n"], ["tds_rate", "TDS Rate (%)", "n"], ["tds_amount", "TDS Amount Deducted", "n"]],
    lines: rows => [["TDS entries (count)", rows.length], ["Total gross taxable amount", r2(rsum(rows, "taxable_amount"))], ["Total TDS deducted", r2(rsum(rows, "tds_amount"))],
      ["Entries without PAN (count)", rows.filter(r => r.pan === "PAN not available").length]],
    total: (cols, rows) => cols.map(([k, , t], i) => i === 0 ? "TOTAL" : k === "tds_rate" ? "" : t ? r2(rsum(rows, k)) : "")
  },
  auditliab: {
    title: "Wallet Liability Snapshot", file: "wallet_liability", rpc: "report_wallet_liability", mode: "asof",
    cols: [["user_id", "Member ID"], ["member_name", "Member Name"], ["main_wallet", "Main Wallet Balance", "n"], ["income_wallets", "Income Wallets Balance", "n"],
      ["lifestyle_funds", "Lifestyle Funds Balance", "n"], ["unwithdrawn_total", "Available / Unwithdrawn Balance", "n"], ["pending_withdrawals", "Pending Withdrawal Requests Amount", "n"]],
    lines: rows => [["Members with a balance (count)", rows.length], ["Total unwithdrawn wallet balance", r2(rsum(rows, "unwithdrawn_total"))],
      ["Total pending withdrawal requests", r2(rsum(rows, "pending_withdrawals"))], ["Total unpaid wallet liability", r2(rsum(rows, "unwithdrawn_total") + rsum(rows, "pending_withdrawals"))]],
    total: (cols, rows) => totalRowOf(cols, "TOTAL UNPAID WALLET LIABILITY", rows)
  },
  gstsales: {
    title: "GST Sales Report (HSN-wise)", file: "gst_sales", rpc: "report_gst", mode: "range",
    cols: [["invoice_no", "Invoice Number"], ["invoice_date", "Invoice Date"], ["user_id", "Member ID"], ["member_name", "Customer Name"], ["place_of_supply", "Place of Supply"],
      ["supply_type", "Supply Type"], ["hsn_code", "HSN Code"], ["product", "Product"], ["quantity", "Quantity", "n"], ["rate", "GST Rate (%)", "n"],
      ["taxable_value", "Taxable Value", "n"], ["cgst", "CGST", "n"], ["sgst", "SGST", "n"], ["igst", "IGST", "n"], ["total_value", "Invoice Value", "n"]],
    lines: rows => {
      const rates = [...new Set(rows.map(x => +x.rate))].sort((p, q) => p - q);
      return [["Items (count)", rows.length], ["Total taxable value", r2(rsum(rows, "taxable_value"))], ["Total CGST", r2(rsum(rows, "cgst"))], ["Total SGST", r2(rsum(rows, "sgst"))],
        ["Total IGST", r2(rsum(rows, "igst"))], ["Total GST", r2(rsum(rows, "cgst") + rsum(rows, "sgst") + rsum(rows, "igst"))], ["Total invoice value", r2(rsum(rows, "total_value"))],
        ["Items without HSN code (count)", rows.filter(x => !x.hsn_code).length], ["Items with member state not recorded (count)", rows.filter(x => x.place_of_supply === "Not recorded").length],
        ...rates.map(t => [`Taxable value at ${t}%`, r2(rsum(rows.filter(x => +x.rate === t), "taxable_value"))])];
    },
    total: (cols, rows) => cols.map(([k, , t], i) => i === 0 ? "TOTAL" : k === "rate" ? "" : t ? r2(rsum(rows, k)) : "")
  },
  tdsdeposit: {
    title: "TDS Deposit Report", file: "tds_deposit", rpc: "report_tds_challans", mode: "range",
    cols: [["deposit_date", "Deposit Date"], ["period", "TDS of the Period"], ["section", "Section"], ["challan_no", "Challan Number"], ["bsr_code", "BSR Code"], ["amount", "Amount Deposited", "n"], ["note", "Note"]],
    lines: rows => [["Challans (count)", rows.length], ["Total TDS deposited", r2(rsum(rows, "amount"))]],
    total: (cols, rows) => totalRowOf(cols, "TOTAL", rows)
  },
  loginlog: {
    title: "Login History", file: "login_history", rpc: "list_login_log", mode: "range",
    extra: [{name: "scope", label: "Show", options: [["all", "All logins"], ["staff", "Staff only"]]}, {name: "result", label: "Result", options: [["all", "All"], ["failed", "Failed only"], ["success", "Successful only"]]}, {name: "user", label: "User ID (optional)"}],
    cols: [["attempted_on", "Date & Time"], ["user_id", "User ID"], ["name", "Name"], ["account_type", "Account Type"], ["result", "Result"], ["ip", "IP Address"], ["device", "Device / Browser"]],
    lines: rows => [["Attempts (count)", rows.length], ["Successful (count)", countBy(rows, "result", "Success").length], ["Failed (count)", countBy(rows, "result", "Failed").length], ["Staff attempts (count)", countBy(rows, "account_type", "Staff").length]],
    total: () => null
  },
  auditlog: {
    title: "Audit Log", file: "audit_log", rpc: "list_audit_log", mode: "range",
    extra: [{name: "action", label: "Action contains (optional)"}],
    cols: [["logged_on", "Date & Time"], ["actor_id", "Done by"], ["action", "Action"], ["entity", "Item"], ["entity_id", "Item ID"], ["details", "Details"]],
    lines: rows => [["Entries (count)", rows.length]],
    total: () => null
  },
  auditsum: {title: "Period Financial Summary", file: "summary", rpc: "report_summary", mode: "range", summary: true}
};

function summaryLines(d) {
  const n = k => r2(+d[k] || 0);
  return [
    ["SALES", ""], ["Total paid sales (net amount)", n("sales_paid_total")], ["Paid orders (count)", +d.sales_paid_count || 0], ["Tax / GST in paid sales", n("sales_tax_total")],
    ["Pending orders (net amount)", n("sales_pending_total")], ["Pending orders (count)", +d.sales_pending_count || 0],
    ["Cancelled orders (net amount)", n("sales_cancelled_total")], ["Cancelled orders (count)", +d.sales_cancelled_count || 0],
    ["REFUNDS", ""], ["Rejected withdrawals returned to wallets", n("refunds_withdrawal_total")], ["Sales refunds", "Not tracked: an order cannot be refunded in the app"],
    ["COMMISSION GENERATED", ""], ["Binary income", n("commission_binary")], ["First purchase income", n("commission_first")], ["Repurchase income", n("commission_repurchase")],
    ["Pool income", n("commission_pool")], ["Lifestyle fund claims paid", n("commission_lifestyle")], ["Total commission generated", n("commission_total")],
    ["PAYOUTS (paid in the period)", ""], ["Payouts paid (count)", +d.payouts_paid_count || 0], ["Gross amount", n("payouts_paid_gross")], ["Admin charge deducted", n("payouts_admin_charge")],
    ["TDS deducted", n("payouts_tds")], ["Total net payouts disbursed", n("payouts_paid_net")],
    ["Pending payouts on the To date (count)", +d.payouts_pending_count || 0], ["Total pending payouts (net)", n("payouts_pending_net")],
    ["CLOSING LIABILITY ON THE TO DATE", ""], ["Unwithdrawn wallet balances", n("liability_unwithdrawn")], ["Pending withdrawal requests", n("liability_pending_withdrawals")],
    ["Closing unpaid wallet liability", n("liability_total")]];
}

/* ---- period ---- */
function resolvePeriod(R, f) {
  let from, to, label;
  if (f.kind === "month") {
    if (!f.month) throw new Error("Choose the month.");
    const [y, m] = f.month.split("-").map(Number);
    from = `${y}-${pad2(m)}-01`; to = `${y}-${pad2(m)}-${pad2(lastDay(y, m))}`; label = `${MONTHS[m - 1]} ${y}`;
  } else if (f.kind === "quarter") {
    const fy = +f.fy, q = +f.q;
    if (!fy) throw new Error("Enter the financial year.");
    const sm = [4, 7, 10, 1][q - 1], sy = q === 4 ? fy + 1 : fy, em = sm + 2;
    from = `${sy}-${pad2(sm)}-01`; to = `${sy}-${pad2(em)}-${pad2(lastDay(sy, em))}`; label = `Quarter ${q} of financial year ${fy}-${String(fy + 1).slice(2)}`;
  } else if (f.kind === "year") {
    const fy = +f.fy;
    if (!fy) throw new Error("Enter the financial year.");
    from = `${fy}-04-01`; to = `${fy + 1}-03-31`; label = `Financial year ${fy}-${String(fy + 1).slice(2)} (1 April to 31 March)`;
  } else { from = f.from; to = f.to; }
  if (R.mode === "asof") {
    if (f.kind === "custom") { to = f.to; }
    if (!to) throw new Error("Choose the date.");
    return {from: to, to, label: "As on " + dmy(to)};
  }
  if (!from || !to) throw new Error("Choose both dates.");
  if (from > to) throw new Error("The From date is after the To date.");
  return {from, to, label: label || `${dmy(from)} to ${dmy(to)}`};
}

/* ---- data and export ---- */
async function fetchAllRows(rpc, args) {
  const out = [];
  for (let start = 0; ; start += 1000) {
    const {data, error} = await sb.rpc(rpc, args).range(start, start + 999);
    if (error) { toast(error.message, true); throw error; }
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}
function buildAoa(R, period, content) {
  const aoa = [[R.title], [period.label], ["Generated on " + new Date().toLocaleString("en-IN", {timeZone: "Asia/Kolkata"}) + " IST"]];
  [["Company", cfg.company_name], ["GSTIN", cfg.company_gstin], ["TAN", cfg.company_tan], ["PAN", cfg.company_pan]].filter(([, v]) => v).forEach(x => aoa.push(x));
  aoa.push([]);
  content.lines.forEach(l => aoa.push([l[0], l[1]]));
  if (content.lines.length) aoa.push([]);
  if (content.header) { aoa.push(content.header); content.rows.forEach(r => aoa.push(r)); if (content.total) aoa.push(content.total); }
  return aoa;
}
const csvCell = v => { const s = String(v ?? ""); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function saveBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function downloadCsv(name, aoa) {
  const text = "\ufeff" + aoa.map(r => r.map(csvCell).join(",")).join("\r\n");
  saveBlob(new Blob([text], {type: "text/csv;charset=utf-8"}), name + ".csv");
}
function loadXlsx() {
  return window.XLSX ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = res; s.onerror = () => rej(new Error("The Excel library could not be loaded. Please use CSV."));
    document.head.appendChild(s);
  });
}
async function downloadXlsx(name, aoa, title) {
  await loadXlsx();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = aoa.reduce((w, r) => { r.forEach((c, i) => { w[i] = Math.max(w[i] || 10, Math.min(40, String(c ?? "").length + 2)); }); return w; }, []).map(wch => ({wch}));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 30));
  XLSX.writeFile(wb, name + ".xlsx");
}

/* ---- page ---- */
function periodFormHtml(R) {
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth() + 1, fy = mo >= 4 ? y : y - 1, today = `${y}-${pad2(mo)}-${pad2(now.getDate())}`;
  const asof = R.mode === "asof";
  const kinds = asof ? [["month", "Month end"], ["quarter", "Quarter end"], ["year", "Financial year end (31 March)"], ["custom", "Any date"]]
    : [["month", "Monthly"], ["quarter", "Quarterly"], ["year", "Annual (financial year)"], ["custom", "Custom date range"]];
  return `<form id="pf" class="card"><h2>${esc(R.title)}</h2>
    <label>Period<select name="kind">${kinds.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
    <div data-k="month"><label>Month<input type="month" name="month" value="${y}-${pad2(mo)}"></label></div>
    <div data-k="quarter year"><label>Financial year starting in April of<input type="number" name="fy" value="${fy}" min="2020" max="2100" inputmode="numeric"></label></div>
    <div data-k="quarter"><label>Quarter<select name="q"><option value="1">Q1 (April to June)</option><option value="2">Q2 (July to September)</option><option value="3">Q3 (October to December)</option><option value="4">Q4 (January to March)</option></select></label></div>
    ${asof ? `<div data-k="custom"><label>As on date<input type="date" name="to" value="${today}"></label></div>`
      : `<div data-k="custom"><label>From date<input type="date" name="from" value="${fy}-04-01"></label><label>To date<input type="date" name="to" value="${today}"></label></div>`}
    ${(R.extra || []).map(x => x.options ? `<label>${x.label}<select name="${x.name}">${x.options.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>` : `<label>${x.label}<input name="${x.name}" autocomplete="off"></label>`).join("")}
    <button class="btn">Show report</button></form><div id="rp"></div>`;
}
function bindPeriodForm(onShow) {
  const f = $("#pf"), sync = () => f.querySelectorAll("[data-k]").forEach(d => { d.hidden = !d.dataset.k.split(" ").includes(f.kind.value); });
  f.kind.onchange = sync; sync();
  f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      const data = Object.fromEntries(new FormData(f));
      onShow(data);
    });
  };
}
const tbl = (header, rows) => `<div style="overflow-x:auto"><table style="border-collapse:collapse;font-size:.78rem;width:100%"><tr>${header.map(h => `<th style="padding:6px 8px;text-align:left;white-space:nowrap;border-bottom:1px solid rgba(255,255,255,.2)">${esc(h)}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(c => `<td style="padding:6px 8px;white-space:nowrap;border-bottom:1px solid rgba(255,255,255,.08)">${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
const linesCard = lines => `<div class="card"><h2>Totals</h2>${lines.map(([k, v]) => v === "" ? `<p class="note" style="margin:12px 0 2px"><b>${esc(k)}</b></p>` : `<div class="row"><span>${esc(k)}</span><b>${typeof v === "number" ? (/count|entries|Members|requests \(|orders \(/i.test(k) ? v : inr(v)) : esc(v)}</b></div>`).join("")}</div>`;

async function reportPage(id) {
  adm();
  const R = REPORTS[id];
  $("#v").innerHTML = periodFormHtml(R);
  bindPeriodForm(async f => {
    let period;
    try { period = resolvePeriod(R, f); } catch (e) { toast(e.message, true); return; }
    $("#rp").innerHTML = '<p class="mut" style="margin-top:14px">Preparing the report…</p>';
    let content;
    if (R.summary) {
      const d = await call(sb.rpc(R.rpc, {p_from: period.from, p_to: period.to}));
      const lines = summaryLines(d);
      content = {lines: [], header: ["Item", "Amount (₹) / Count"], rows: lines, total: null, preview: lines, count: lines.length};
    } else {
      const extra = {};
      for (const x of R.extra || []) extra["p_" + x.name] = f[x.name] ?? "";
      const rows = await fetchAllRows(R.rpc, R.mode === "asof" ? {p_on: period.to} : {p_from: period.from, p_to: period.to, ...extra});
      const header = R.cols.map(c => c[1]);
      const data = rows.map(r => R.cols.map(([k, , t]) => t ? (r[k] === null || r[k] === undefined ? "" : +r[k]) : (r[k] ?? "")));
      content = {lines: R.lines(rows), header, rows: data, total: rows.length ? R.total(R.cols, rows) : null, preview: data.slice(0, 10), count: rows.length};
    }
    const fname = `octo7_${R.file}_${period.from === period.to ? period.to : period.from + "_to_" + period.to}`;
    $("#rp").innerHTML = `<div class="card" style="margin-top:14px"><h2>${esc(R.title)}</h2><p class="note">${esc(period.label)}</p>
        <button class="btn" id="dc">Download CSV</button><button class="btn" id="dx" style="margin-top:8px">Download Excel (.xlsx)</button></div>
      ${R.summary ? linesCard(content.rows) : `${linesCard(content.lines)}
      <div class="card"><h2>${content.count ? "Preview (first " + Math.min(10, content.count) + " of " + content.count + " rows)" : "No records in this period"}</h2>${content.count ? tbl(content.header, content.preview) : ""}</div>`}`;
    const aoa = buildAoa(R, period, content);
    $("#dc").onclick = () => downloadCsv(fname, aoa);
    $("#dx").onclick = e => act(e.target, async () => {
      try { await downloadXlsx(fname, aoa, R.title); } catch (ex) { toast(ex.message, true); }
    });
  });
}
const taxsales = () => reportPage("taxsales");
const taxcomm = () => reportPage("taxcomm");
const taxpay = () => reportPage("taxpay");
const taxtds = () => reportPage("taxtds");
const auditliab = () => reportPage("auditliab");
const auditsum = () => reportPage("auditsum");
const gstsales = () => reportPage("gstsales");
const tdsdeposit = () => reportPage("tdsdeposit");
const loginlog = () => reportPage("loginlog");
const auditlog = () => reportPage("auditlog");
