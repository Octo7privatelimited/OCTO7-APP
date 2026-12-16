/* OCTO7 | pv.js - Product Volume (PV) cards inside the Dashboard page (add-on).
   Loaded AFTER app.js:  <script src="pv.js?v=3"></script>
   PV is not cash: it is never shown in, or added to, any wallet. It is not used for rank.
   Every ID (Main, Left, Right) has its own PV, like its own wallet. */
(() => {
  const num = n => Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let range = "month";

  /* the ID that is open right now (Main, Left or Right) */
  const curId = () => String((typeof activeMe === "function" ? activeMe() : me)?.member_code || "");

  function period() {
    const now = new Date();
    if (range === "last") return [iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), iso(new Date(now.getFullYear(), now.getMonth(), 0))];
    if (range === "all") return ["2000-01-01", iso(now)];
    return [iso(new Date(now.getFullYear(), now.getMonth(), 1)), iso(now)];
  }

  async function pvBlock() {
    const box = $("#pvBox");
    if (!box) return;
    const [from, to] = period();
    let r = null;
    try {
      const {data, error} = await sb.rpc("my_pv_dashboard", {p_from: from, p_to: to, p_user: curId()});
      if (error) throw error;
      r = (Array.isArray(data) ? data[0] : data) || {};
    } catch (e) { console.error("my_pv_dashboard", e); }
    const v = k => r ? num(r[k]) : "—";
    const opt = (k, l) => `<option value="${k}"${range === k ? " selected" : ""}>${l}</option>`;
    box.innerHTML = `<section class="card"><h2>Product Volume (PV)</h2>
      <label>Show PV for<select id="pvr">${opt("month", "This month")}${opt("last", "Last month")}${opt("all", "All time")}</select></label>
      <div class="row"><span>Personal PV</span><b>${v("personal_pv")}</b></div></section>
    <section class="card"><h2>Direct Associates PV</h2>
      <div class="row"><span>Left Direct Associates</span><b>${v("direct_left_pv")}</b></div>
      <div class="row"><span>Right Direct Associates</span><b>${v("direct_right_pv")}</b></div>
      <div class="row"><span>Total</span><b>${v("direct_total_pv")}</b></div></section>
    <section class="card"><h2>Total Team PV</h2>
      <div class="row"><span>Left PV</span><b>${v("team_left_pv")}</b></div>
      <div class="row"><span>Right PV</span><b>${v("team_right_pv")}</b></div>
      <div class="row"><span>Total</span><b>${v("team_total_pv")}</b></div>
      <p class="note">Team PV counts only your Direct Associates and the members linked to them. PV is not money and is not in your wallet.</p></section>`;
    $("#pvr").onchange = e => { range = e.target.value; pvBlock(); };
  }

  /* the Dashboard page: draw it as before, then add the PV cards right under the Business Volume card */
  const baseDash = PAGES.dash.f;
  PAGES.dash.f = async function () {
    await baseDash.apply(this, arguments);
    const v = $("#v");
    if (!v) return;
    const old = $("#pvBox"); if (old) old.remove();
    const html = '<div id="pvBox"></div>';
    const bvCard = [...v.querySelectorAll("section.card")].find(s => /Business Volume/i.test(s.querySelector("h2")?.textContent || ""));
    if (bvCard) bvCard.insertAdjacentHTML("afterend", html); else v.insertAdjacentHTML("beforeend", html);
    await pvBlock();
  };
})();
