/* OCTO7 | pv.js - "My PV / Team Volume" page + PV card on the home screen (add-on, same style as ids.js).
   Loaded AFTER app.js:  <script src="pv.js?v=2"></script>
   PV is not cash: it is never shown in, or added to, any wallet. It is not used for rank.
   Every ID (Main, Left, Right) has its own PV, like its own wallet. */
(() => {
  ICO.pv = '<path d="M3 20h18M6 20V11M11 20V5M16 20v-7M21 20V8"/>';
  MENU.splice(MENU.length - 1, 0, ["pv", "My PV / Team Volume", "mypv"]);
  PAGES.mypv = {t: "My PV / Team Volume", f: mypv};

  const num = n => Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const stamp = t => new Date(t).toLocaleString("en-IN", {day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"});
  let range = "month", cFrom = "", cTo = "";
  /* the ID that is open right now (Main, Left or Right): every ID has its own PV, like its own wallet */
  const curId = () => String((typeof activeMe === "function" ? activeMe() : me)?.member_code || "");

  function period() {
    const now = new Date();
    if (range === "last") return [iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), iso(new Date(now.getFullYear(), now.getMonth(), 0))];
    if (range === "custom" && cFrom && cTo) return [cFrom, cTo];
    return [iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(now)];
  }

  async function mypv() {
    const [from, to] = period();
    const id = curId();
    const bad = from > to;
    let s = null, lv = [], hx = [];
    if (!bad) {
      [s, lv, hx] = await Promise.all([
        call(sb.rpc("my_pv_summary", {p_from: from, p_to: to, p_user: id})),
        call(sb.rpc("my_pv_levels", {p_from: from, p_to: to, p_user: id})),
        call(sb.rpc("my_pv_history", {p_limit: 100, p_user: id}))]);
    }
    const r = (s && s[0]) || {};
    const opt = (v, l) => `<option value="${v}"${range === v ? " selected" : ""}>${l}</option>`;
    $("#v").innerHTML = `<div class="card"><h2>Period</h2>
      <p class="note">PV of ID: <b>${esc(id)}</b></p>
      <label>Show PV for<select id="pvr">${opt("month", "This month")}${opt("last", "Last month")}${opt("custom", "Custom period")}</select></label>
      ${range === "custom" ? `<label>From<input id="pvf" type="date" value="${esc(cFrom)}"></label><label>To<input id="pvt" type="date" value="${esc(cTo)}"></label><button class="btn" id="pvg">Show</button>` : ""}
      <p class="note">${esc(from)} to ${esc(to)}</p>
      ${bad ? '<p class="note" style="color:#f87171">The From date must not be after the To date.</p>' : ""}</div>
    ${bad ? "" : `<section class="hero"><p>Personal PV</p><div class="bal">${num(r.personal_pv)} PV</div></section>
    <div class="card"><h2>Team Volume</h2>
      <div class="row"><span>Direct Associates PV</span><b>${num(r.direct_pv)}</b></div>
      <div class="row"><span>Downline Team PV</span><b>${num(r.downline_pv)}</b></div>
      <div class="row"><span>Total Team PV</span><b>${num(r.total_team_pv)}</b></div>
      <p class="note">PV is a business-volume record from repurchase orders. It is not money, it is not in your wallet, and it does not decide your rank.</p></div>
    <div class="card"><h2>Level-wise PV</h2>
      ${(lv || []).length ? lv.map(x => `<div class="row"><span>Level ${esc(x.level)}<br><span class="note">${esc(x.members)} member${+x.members === 1 ? "" : "s"}</span></span><b>${num(x.pv)}</b></div>`).join("") : '<p class="note">No team members yet.</p>'}</div>
    <div class="card"><h2>Monthly Target Progress</h2><p class="note">Monthly business targets will appear here when the company announces them.</p></div>
    <div class="card"><h2>PV Transaction History</h2>
      ${(hx || []).length ? hx.map(x => `<div class="row"><span>${esc(x.product_name || "Product")} × ${esc(x.qty)}<br><span class="note">${esc(stamp(x.created_at))}</span></span><b>${+x.pv < 0 ? "" : "+"}${num(x.pv)} PV</b></div>`).join("") : '<p class="note">No PV recorded yet. PV is added when your repurchase order is confirmed.</p>'}</div>`}`;

    $("#pvr").onchange = e => {
      range = e.target.value;
      if (range === "custom" && !cFrom) { cFrom = from; cTo = to; }
      mypv();
    };
    const g = $("#pvg");
    if (g) g.onclick = () => { cFrom = $("#pvf").value; cTo = $("#pvt").value; if (!cFrom || !cTo) return toast("Choose both dates.", true); mypv(); };
  }

  /* PV card on the home screen: appended under the other cards after they are drawn; it opens the My PV page */
  const baseHome = homeSummary;
  homeSummary = async function (code) {
    await baseHome(code);
    const el = $("#homeSum");
    if (!el) return;
    let a = "—", b = "—";
    try {
      const {data, error} = await sb.rpc("my_pv_summary", {p_user: code || curId()});
      if (!error) { const r = (Array.isArray(data) ? data[0] : data) || {}; a = num(r.personal_pv); b = num(r.total_team_pv); }
    } catch (_) {}
    const old = $("#pvCard"); if (old) old.remove();
    el.insertAdjacentHTML("beforeend", `<button class="dc" type="button" id="pvCard" style="--c:#EAB308">
      <span class="dc-ic">${ic("pv")}</span>
      <span class="dc-b"><span class="dc-t">Product Volume (This Month)</span>
        <span class="dc-g"><span><small>Personal PV</small><b>${a}</b></span><span><small>Team PV</small><b>${b}</b></span></span></span>
      <span class="dc-ch" aria-hidden="true">›</span></button>`);
    $("#pvCard").onclick = () => go("mypv");
  };
})();
