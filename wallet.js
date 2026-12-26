/* OCTO7 | wallet.js - Wallet & Withdrawals page */
async function wallet() {
  const cur = activeMe();
  const code = cur.member_code;
  const isChild = cur.id_type === "child";
  const min = +cfg.min_withdraw || 0, pct = +cfg.admin_charge_percent || 0, tds = +cfg.tds_percent || 0;
  const minT = +cfg.min_income_transfer || 500;

  const [w, iw, wd, tx, lf, rw] = await Promise.all([
    call(sb.from("members").select("wallet_balance").eq("user_id", code).maybeSingle()),
    call(sb.rpc("my_income_wallets", {p_user: code})),
    call(sb.from("withdrawals").select("*").eq("user_id", code).order("created_at", {ascending: false}).limit(10)),
    call(sb.from("wallet_ledger").select("*").eq("user_id", code).in("type", ["income_transfer", "lifestyle_claim"]).order("created_at", {ascending: false}).limit(10)),
    myLifestyle(code),
    isChild ? 0 : call(sb.rpc("my_repurchase_wallet", {p_user: code}))]);

  const bal = Object.fromEntries((iw || []).map(r => [r.income_type, +r.balance]));

  const history = [
    ...(tx || []).map(x => ({at: x.created_at, label: x.note || "Transferred to Main Wallet", amt: +x.amount, tag: "Done"})),
    ...(wd || []).map(x => ({at: x.created_at, label: "Withdrawal request", amt: +x.amount, tag: x.status}))]
    .sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 10);

  $("#v").innerHTML = `<section class="hero"><p>Available balance</p><div class="bal">${inr(w?.wallet_balance)}</div></section>
  ${isChild ? `<form id="tf" class="card"><h2>Transfer to Main ID</h2>
    <label>Amount (minimum ${inr(cfg.min_transfer)})<input name="amt" type="number" inputmode="decimal" min="${+cfg.min_transfer || 0}" step="1" required></label>
    <button class="btn">Transfer to ${esc(cur.main_id)}</button></form>
    <p class="note">Withdrawals are made from the Main ID only.</p>`
  : `<form id="wf" class="card"><h2>Withdraw</h2>
    <label>Withdrawal amount (minimum ${inr(min)})<input name="amt" type="number" inputmode="decimal" min="${min}" step="1" required></label>
    <p class="note" id="pv">10% goes to your Repurchase Wallet up to the monthly limit of your rank. TDS is deducted as per the income tax rules. KYC must be approved.</p>
    <button class="btn">Withdraw</button></form>`}
  ${isChild ? "" : `<div class="card"><div class="row" style="border:0"><b>Repurchase Wallet</b><b>${inr(rw)}</b></div></div>`}
  <button class="btn" id="pd">Payout Details</button>
  ${incomeCard(bal, minT, true)}
  ${lifestyleCard(lf, true)}
  ${royaltyCard(bal, minT, true)}
  <h2 style="margin-top:22px">Recent Transactions</h2><div class="card">${history.map(x => `<div class="row"><span>${esc(x.label)}<br><span class="note">${day(x.at)}</span></span><span class="tag">${esc(x.tag)}</span><b>${inr(x.amt)}</b></div>`).join("") || '<p class="mut">Your transfers and withdrawal requests will be listed here.</p>'}</div>`;

  $("#pd").onclick = () => go("payouts");

  $("#v").querySelectorAll("[data-t]").forEach(b => b.onclick = () => act(b, async () => {
    const t = b.dataset.t, amt = bal[t] || 0, label = INCOME_LABEL[t] || t;
    if (!confirm(`Transfer ${inr(amt)} from ${label} to Main Wallet?`)) return;
    await call(sb.rpc("transfer_income_to_main_wallet", {p_user: code, p_income_type: t, p_amount: amt}));
    toast("Transferred to Main Wallet.");
    await wallet();
  }));

  $("#v").querySelectorAll("[data-claim]").forEach(b => b.onclick = () => act(b, async () => {
    const f = lf.find(x => x.key === b.dataset.claim);
    if (!f || !confirm(`Send a claim request for ${inr(f.target)} from the ${f.label}? The company will approve it.`)) return;
    await call(sb.rpc("request_lifestyle_claim", {p_user: code, p_fund: f.key}));
    toast("Claim request sent for approval.");
    await wallet();
  }));

  if (isChild) {
    $("#tf").onsubmit = e => {
      e.preventDefault();
      act($(".btn", e.target), async () => {
        await call(sb.rpc("transfer_to_main", {p_child: code, p_amount: +e.target.amt.value}));
        toast("Transferred."); await wallet();
      });
    };
    return;
  }
  const f = $("#wf");
  f.amt.oninput = () => {
    const a = +f.amt.value || 0;
    $("#pv").textContent = a ? `10% goes to your Repurchase Wallet up to your monthly limit. TDS (${tds}% with PAN, 20% without PAN, after ₹20,000 a year) is also deducted.` : `10% goes to your Repurchase Wallet up to the monthly limit of your rank. TDS is deducted as per the income tax rules. KYC must be approved.`;
  };
  f.onsubmit = e => {
    e.preventDefault();
    act($(".btn", f), async () => {
      await call(sb.rpc("request_withdrawal", {p_amount: +f.amt.value}));
      toast("Withdrawal requested."); await wallet();
    });
  };
}
