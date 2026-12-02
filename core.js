/* OCTO7 | core.js - connection, helpers, shared state */
const SB_URL = "https://xqckhmrzdzhsdronrbow.supabase.co", SB_KEY = "sb_publishable_kvOcNoJlS_YTk0vf8N4HBg_WWrWLsGp";
const sb = supabase.createClient(SB_URL, SB_KEY);
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr = n => "₹" + Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
const idRest = v => String(v || "").trim().toUpperCase().replace(/^OCTO7/, "");
const fullId = v => idRest(v) ? "OCTO7" + idRest(v) : "";
const idHtml = c => esc(c);
const idStack = c => { c = String(c || ""); return c.startsWith("OCTO7") ? `<span class="idl">OCTO7<br>${esc(c.slice(5))}</span>` : esc(c); };
const idField = (n, l, req = true, val = "") => `<label>${l}<div class="idf"><span>OCTO7</span><input name="${n}" value="${esc(val)}"${req ? " required" : ""} autocapitalize="characters" autocomplete="off"></div></label>`;
const pwf = (n, l, ac, min = 6) => `<label>${l}<div class="pw"><input name="${n}" type="password" minlength="${min}" required autocomplete="${ac}"><button type="button" class="eye" aria-label="Show">👁️</button></div></label>`;
document.addEventListener("click", e => {
  const b = e.target.closest(".eye"); if (!b) return;
  const i = b.previousElementSibling, hide = i.type === "password";
  i.type = hide ? "text" : "password"; b.textContent = hide ? "🙈" : "👁️"; b.setAttribute("aria-label", hide ? "Hide" : "Show");
});
const day = d => new Date(d).toLocaleDateString("en-IN", {day: "numeric", month: "short"});

/* shared state */
let me = null, cfg = {}, cart = {};
let treeRoot = null, regPre = null, faPath = [], page = "portal", hist = [], isAdmin = false, authUser = null, soonT = "";

function toast(msg, bad) {
  const t = $("#toast");
  t.textContent = msg; t.className = "show" + (bad ? " bad" : "");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = "", 3800);
}
async function call(p) {
  const {data, error} = await p;
  if (error) { toast(error.message, true); throw error; }
  return data;
}
async function act(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) {} finally { btn.disabled = false; }
}

/* the logged-in member, joined from members + member_profiles.
   One login can own several IDs (Main + 2 Child), so this must not use maybeSingle():
   it picks the saved ID if there is one, otherwise the Main ID. */
async function fetchMe(user) {
  const {data: rows} = await sb.from("members").select("*").eq("auth_uid", user.id);
  if (!rows || !rows.length) return null;
  let saved = "";
  try { saved = String(sessionStorage.getItem("octo7_active_member_id") || ""); } catch (_) {}
  const m = rows.find(x => x.user_id === saved)
    || rows.find(x => x.id_type !== "child")
    || rows[0];
  const {data: p} = await sb.from("member_profiles").select("*").eq("user_id", m.user_id).maybeSingle();
  const st = m.status !== "Active" ? m.status.toLowerCase() : (m.is_activated ? "active" : "pending");
  return {...(p || {}), ...m, id: user.id, member_code: m.user_id, status: st};
}
async function loadSettings() {
  const s = await sb.from("app_settings").select("key,value");
  cfg = Object.fromEntries((s.data || []).map(r => [r.key, r.value]));
}
const RANKS = ["No rank", "Bronze", "Silver", "Gold", "Platinum", "Sapphire", "Emerald", "Diamond"];
const STATUS = {Pending: "Waiting for confirmation", Confirmed: "Confirmed", Cancelled: "Cancelled"};
const KIND = {binary_income: "Binary income", commission_first_purchase: "First purchase income", commission_repurchase: "Repurchase income",
  withdrawal: "Withdrawal", withdrawal_refund: "Withdrawal refund", transfer_in: "Transfer in", transfer_out: "Transfer out",
  income_transfer: "Transferred to Main Wallet"};
/* the regular income wallets: [income type used in wallet_ledger and income_wallets, label] */
const INCOME_WALLETS = [["binary_income", "Binary Income"], ["commission_first_purchase", "First Purchase Income"], ["commission_repurchase", "Repurchase Income"]];

/* Lifestyle funds: [key, label, claim limit, current amount].
   The current amount stays 0 until the fund rules and tables are added to the database. */
const LIFESTYLE_FUNDS = [
  ["two_wheeler", "Accumulated Two Wheeler Fund", 15000, 0],
  ["car", "Accumulated Car Fund", 150000, 0],
  ["home", "Accumulated Home Fund", 300000, 0]];
/* Royalty and achievements: [key, label, amount]. Amounts stay 0 until the rules are added. */
const ROYALTY_ITEMS = [["rank_bonus", "Rank Bonus", 0], ["rank_income", "Rank Income", 0], ["pool_income", "Pool Income", 0]];

/* shared tile builders: the Dashboard and the Wallet page use the same code */
const tileHead = t => `<h2 style="font-size:1.5rem;margin:0 0 6px">${t}</h2>`;
const tileSep = i => i ? "border-top:1px solid rgba(255,255,255,.1);" : "";
function incomeCard(bal, minT, withTransfer) {
  return `<section class="card" style="margin-top:18px">${tileHead("Regular Income Wallets")}${INCOME_WALLETS.map(([t, label], i) => {
    const b = bal[t] || 0, ok = b >= minT;
    return `<div style="padding:14px 0;${tileSep(i)}"><div class="row" style="border:0;padding:0"><b>${esc(label)}</b><b>${inr(b)}</b></div>${withTransfer
      ? `<button class="btn" data-t="${t}" style="margin-top:10px"${ok ? "" : " disabled"}>Transfer to Main Wallet</button>${ok ? "" : `<p class="note" style="margin:8px 0 0">Minimum ${inr(minT)} required to transfer</p>`}`
      : ""}</div>`;
  }).join("")}</section>`;
}
function lifestyleCard(withClaim) {
  return `<section class="card" style="margin-top:18px">${tileHead("Lifestyle Funds")}${LIFESTYLE_FUNDS.map(([k, label, limit, amt], i) => {
    const pct = Math.min(100, Math.floor(amt / limit * 100)), rem = Math.max(0, limit - amt), ok = amt >= limit;
    return `<div style="padding:14px 0;${tileSep(i)}"><b>${esc(label)}</b>
      <div class="row" style="border:0;padding:6px 0 0"><span>Claim limit</span><b>${inr(limit)}</b></div>
      <div class="row" style="border:0;padding:6px 0 0"><span>Current amount</span><b>${inr(amt)}</b></div>
      <div style="height:10px;border-radius:99px;background:rgba(255,255,255,.14);margin:12px 0 6px;overflow:hidden"><div style="height:100%;width:${pct}%;background:#7ddc9a"></div></div>
      <p class="note" style="margin:0">Eligible ${pct}% · ${ok ? "Ready to claim" : amt > 0 ? inr(rem) + " more to claim" : inr(limit) + " to claim"}</p>
      ${withClaim ? `<button class="btn" data-claim="${k}" style="margin-top:10px"${ok ? "" : " disabled"}>Claim to Main Wallet</button>` : ""}</div>`;
  }).join("")}</section>`;
}
function royaltyCard() {
  return `<section class="card" style="margin-top:18px">${tileHead("Royalty &amp; Achievements")}${ROYALTY_ITEMS.map(([k, label, amt], i) =>
    `<div class="row" style="border:0;padding:14px 0;${tileSep(i)}"><b>${esc(label)}</b><b>${inr(amt)}</b></div>`).join("")}</section>`;
}
