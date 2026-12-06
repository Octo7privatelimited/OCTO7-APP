/* OCTO7 | system.js - Settings & Rules, Send Notification (founder) and Record TDS Challan (Accounts & Finance) */
const SETTING_GROUPS = [
  ["Company and GST", ["company_name", "company_gstin", "company_tan", "company_pan", "company_state", "company_address", "gst_percent", "tds_section"]],
  ["Withdrawal and TDS", ["min_withdraw", "min_transfer", "min_income_transfer", "admin_charge_percent", "tds_percent", "tds_no_pan_percent", "tds_threshold"]],
  ["Binary income", ["bv_value_rupees", "pair_unit_bv", "pair_income", "daily_cap", "fifo_months", "max_depth"]],
  ["First purchase and coupon", ["first_purchase_bv", "first_purchase_level_base", "first_purchase_levels", "coupon_value"]],
  ["Repurchase", ["repurchase_levels"]],
  ["Rank rules", ["rank_directs", "rank_prev_required"]],
  ["Pool and lifestyle fund", ["pool_distributable_percent", "pool_rank_split", "lifestyle_split", "lifestyle_target_two_wheeler", "lifestyle_target_car", "lifestyle_target_home"]],
  ["Login security", ["login_max_attempts", "login_lock_minutes"]]];
const SETTING_HINT = {
  company_state: "State of the company. A member of the same state gets CGST + SGST, every other member gets IGST.",
  gst_percent: "GST percent that is already inside the product price. 0 means no GST. A product can have its own rate in Products.",
  tds_section: "TDS section used for the commission TDS. Ask your CA.",
  min_withdraw: "Smallest withdrawal a member can ask for (rupees).",
  min_transfer: "Smallest transfer from a Child ID to the Main ID (rupees).",
  min_income_transfer: "Smallest transfer from an income wallet to the main wallet (rupees).",
  admin_charge_percent: "Percent of a withdrawal kept as admin charge.",
  tds_percent: "TDS percent when the member has a PAN.",
  tds_no_pan_percent: "TDS percent when the member has no PAN.",
  tds_threshold: "TDS starts after this much is withdrawn in a financial year (rupees).",
  bv_value_rupees: "Rupee value of 1 BV.",
  pair_unit_bv: "BV on each side that makes one pair.",
  pair_income: "Income for one pair (rupees).",
  daily_cap: "Highest binary income in one day (rupees).",
  fifo_months: "Months after which old BV expires.",
  max_depth: "How many levels deep the tree is searched.",
  first_purchase_bv: "BV given for a first purchase.",
  first_purchase_level_base: "Amount on which the first purchase level percents are calculated.",
  first_purchase_levels: "Percent paid to levels 1 to 7 on a first purchase (7 numbers).",
  coupon_value: "Value of an activation coupon (rupees).",
  repurchase_levels: "Percent of the level pool paid to levels 1 to 7 on a repurchase (7 numbers). The pool category of the product gives the level pool amount.",
  rank_directs: "Direct associates needed for Bronze, Silver, Gold, Platinum, Sapphire, Emerald, Diamond (7 numbers).",
  rank_prev_required: "How many holders of the rank below must be in the team.",
  pool_distributable_percent: "Percent of the pool allocation that is paid out; the rest is held.",
  pool_rank_split: "Share of the payable pool for Platinum, Sapphire, Emerald, Diamond (4 numbers).",
  lifestyle_split: "Share of the lifestyle fund for Platinum, Sapphire, Emerald (3 numbers). The rest is held.",
  lifestyle_target_two_wheeler: "Two Wheeler Fund target (rupees).",
  lifestyle_target_car: "Car Fund target (rupees).",
  lifestyle_target_home: "Home Fund target (rupees).",
  login_max_attempts: "Wrong passwords allowed before the ID is locked.",
  login_lock_minutes: "Minutes an ID stays locked."
};
const settingLabel = k => k.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());

async function syssettings() {
  adm();
  const [rows, cats] = await Promise.all([call(sb.rpc("list_settings")), call(sb.rpc("list_pool_categories"))]);
  const S = Object.fromEntries(rows.map(r => [r.key, r]));
  const used = new Set(SETTING_GROUPS.flatMap(g => g[1]));
  const other = rows.map(r => r.key).filter(k => !used.has(k) && !/^help_|_text$/.test(k));
  const groups = SETTING_GROUPS.concat(other.length ? [["Other", other]] : []);
  const field = k => {
    const r = S[k]; if (!r) return "";
    const hint = SETTING_HINT[k] || r.description;
    return `<label>${esc(settingLabel(k))}<input name="${esc(k)}" value="${esc(r.value)}" data-old="${esc(r.value)}" autocomplete="off"></label>${hint ? `<p class="note" style="margin:-4px 0 12px">${esc(hint)}</p>` : ""}`;
  };
  $("#v").innerHTML = `<p class="note" style="margin:4px 4px 12px">A change applies at once to new calculations. Every change is saved in the Audit Log with the old and the new value. The text of the welcome pages is in Administration, Website Pages.</p>
  ${groups.map(([title, keys]) => keys.some(k => S[k]) ? `<form class="card sg"><h2>${esc(title)}</h2>${keys.map(field).join("")}<button class="btn">Save ${esc(title)}</button></form>` : "").join("")}
  <div class="card"><h2>Pool categories</h2><p class="note">The fixed rupee amounts of one unit: L (level income pool), P (pool allocation) and LF (lifestyle fund). A new amount applies to NEW orders only; old orders keep the amounts of the day they were placed.</p>
  ${cats.map(c => `<div style="padding:12px 0;border-top:1px solid rgba(255,255,255,.12)"><b>Category ${c.category}</b>
    <label>Level pool (L)<input type="number" min="0" step="0.01" inputmode="decimal" data-f="l" value="${c.level_pool}"></label>
    <label>Pool allocation (P)<input type="number" min="0" step="0.01" inputmode="decimal" data-f="p" value="${c.pool_alloc}"></label>
    <label>Lifestyle fund (LF)<input type="number" min="0" step="0.01" inputmode="decimal" data-f="f" value="${c.lifestyle_fund}"></label>
    <button class="btn" data-cat="${c.category}" type="button">Save category ${c.category}</button></div>`).join("")}</div>`;
  $("#v").querySelectorAll("form.sg").forEach(f => f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      const changed = [...f.querySelectorAll("input[name]")].filter(i => i.value.trim() !== i.dataset.old);
      if (!changed.length) { toast("Nothing was changed."); return; }
      if (!confirm(`Change ${changed.length} setting(s)? They apply at once to new calculations.`)) return;
      for (const i of changed) {
        await call(sb.rpc("set_setting", {p_key: i.name, p_value: i.value.trim()}));
        cfg[i.name] = i.value.trim();
      }
      toast("Saved."); await syssettings();
    });
  });
  $("#v").querySelectorAll("[data-cat]").forEach(b => b.onclick = () => act(b, async () => {
    const box = b.parentElement, v = k => +box.querySelector(`[data-f="${k}"]`).value;
    if (!confirm(`Change the amounts of category ${b.dataset.cat}? They apply to new orders only.`)) return;
    await call(sb.rpc("update_pool_category", {p_category: +b.dataset.cat, p_level: v("l"), p_pool: v("p"), p_life: v("f")}));
    toast("Category saved."); await syssettings();
  }));
}

async function notifysend() {
  adm();
  const sent = await call(sb.rpc("list_sent_notifications"));
  $("#v").innerHTML = `<form id="nf" class="card"><h2>Send a message to members</h2>
    <label>Send to<select name="aud"><option value="all">All members</option><option value="member">One member ID</option><option value="rank">All active members of a rank</option></select></label>
    <div data-t="member" hidden>${idField("tm", "Member ID", false)}</div>
    <div data-t="rank" hidden><label>Rank<select name="tr">${RANKS.map((r, i) => `<option value="${i}">${i ? r : "Associate (no rank)"}</option>`).join("")}</select></label></div>
    <label>Title<input name="title" required maxlength="80" autocomplete="off"></label>
    <label>Message<textarea name="body" required rows="4" maxlength="600"></textarea></label>
    <button class="btn">Send</button></form>
  <h2 style="margin:18px 4px 8px">Recently sent</h2>
  ${sent.map(x => `<div class="card"><div class="row" style="border:0"><span><b>${esc(x.title)}</b><br><span class="note">${esc(x.sent_on)}, to ${esc(x.sent_to)}</span></span></div><p class="note" style="margin:6px 0 0;white-space:pre-wrap">${esc(x.body)}</p></div>`).join("") || '<p class="mut">No message has been sent yet.</p>'}`;
  const f = $("#nf"), sync = () => f.querySelectorAll("[data-t]").forEach(d => { d.hidden = d.dataset.t !== f.aud.value; });
  f.aud.onchange = sync; sync();
  f.onsubmit = e => {
    e.preventDefault();
    const aud = f.aud.value, target = aud === "member" ? fullId(f.elements["tm"].value) : aud === "rank" ? f.elements["tr"].value : null;
    if (aud === "member" && !target) { toast("Enter the member ID.", true); return; }
    if (!confirm("Send this message now?")) return;
    act($(".btn", f), async () => {
      const n = await call(sb.rpc("send_notification", {p_audience: aud, p_target: target, p_title: f.elements["title"].value, p_body: f.elements["body"].value}));
      toast(aud === "all" ? "Message sent to all members." : `Message sent to ${n} member(s).`);
      await notifysend();
    });
  };
}

async function tdschallan() {
  adm();
  const d = new Date(), pad = n => String(n).padStart(2, "0"), ymd = x => `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  const today = ymd(d), back = ymd(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate()));
  const first = ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)), last = ymd(new Date(d.getFullYear(), d.getMonth(), 0));
  const list = await call(sb.rpc("report_tds_challans", {p_from: back, p_to: today}));
  $("#v").innerHTML = `<form id="cf" class="card"><h2>Record a TDS challan</h2>
    <p class="note">Enter the TDS that was deposited with the government. The TDS Deposit Report and the CA reports use it.</p>
    <label>TDS of the period from<input type="date" name="pf" value="${first}" required></label>
    <label>TDS of the period to<input type="date" name="pt" value="${last}" required></label>
    <label>Section<input name="sec" value="${esc(cfg.tds_section || "")}" autocomplete="off"></label>
    <label>Amount deposited (₹)<input name="amt" type="number" min="1" step="0.01" inputmode="decimal" required></label>
    <label>Challan number<input name="chn" required autocomplete="off"></label>
    <label>BSR code<input name="bsr" autocomplete="off"></label>
    <label>Deposit date<input type="date" name="dd" value="${today}" required></label>
    <label>Note<input name="note" autocomplete="off"></label>
    <button class="btn">Save challan</button></form>
  <h2 style="margin:18px 4px 8px">Challans of the last 12 months</h2>
  ${list.map(x => `<div class="card"><div class="row" style="border:0"><span><b>${esc(x.challan_no)}</b><br><span class="note">${esc(x.deposit_date)}, TDS of ${esc(x.period)}${x.section ? ", section " + esc(x.section) : ""}${x.bsr_code ? ", BSR " + esc(x.bsr_code) : ""}</span></span><b>${inr(x.amount)}</b></div></div>`).join("") || '<p class="mut">No challan has been recorded yet.</p>'}`;
  const f = $("#cf");
  f.onsubmit = e => {
    e.preventDefault();
    const g = n => f.elements[n].value;
    act($(".btn", f), async () => {
      await call(sb.rpc("add_tds_challan", {p_from: g("pf"), p_to: g("pt"), p_section: g("sec"), p_amount: +g("amt"), p_challan: g("chn"), p_bsr: g("bsr"), p_date: g("dd"), p_note: g("note")}));
      toast("Challan saved."); await tdschallan();
    });
  };
}
