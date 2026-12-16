/* OCTO7 | pv.js - Product Volume (PV): Dashboard cards and Today's PV card on Home (add-on).
   Loaded AFTER app.js:  <script src="pv.js?v=5"></script>
   PV is not cash: never shown in, or added to, any wallet. Not used for rank. Every ID has its own PV. */
(() => {
  const num = n => Number(n || 0).toLocaleString("en-IN", {maximumFractionDigits: 2});
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const KEYS = ["team_left_pv", "team_right_pv", "team_total_pv"];
  let sel = 0; /* 0 = last month, 1 = the month before, ... up to 5 */

  const curId = () => String((typeof activeMe === "function" ? activeMe() : me)?.member_code || "");
  const f = (r, k) => r ? num(r[k]) : "—";
  /* Left | Right | Total columns of one PV result */
  const cols = r => ["Left", "Right", "Total"].map((l, i) => `<span><small>${l}</small><b>${f(r, KEYS[i])}</b></span>`).join("");

  /* the last 6 completed months, newest first */
  const months = () => Array.from({length: 6}, (_, i) => {
    const n = new Date(), d = new Date(n.getFullYear(), n.getMonth() - 1 - i, 1);
    return {from: iso(d), to: iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)), label: `${MON[d.getMonth()]} ${d.getFullYear()}`};
  });

  /* PV numbers of the open ID for a date range; null when the database cannot give them */
  async function pvGet(from, to) {
    try {
      const {data, error} = await sb.rpc("my_pv_dashboard", {p_from: from, p_to: to, p_user: curId()});
      if (error) throw error;
      return (Array.isArray(data) ? data[0] : data) || {};
    } catch (e) { console.error("my_pv_dashboard", e); return null; }
  }

  async function pvBlock() {
    const box = $("#pvBox");
    if (!box) return;
    if (!$("#octoPvCss")) {
      const st = document.createElement("style"); st.id = "octoPvCss";
      st.textContent = ".pvb{padding:12px 0;border-top:1px solid rgba(127,127,127,.28)}.pvt{font-weight:700;margin-bottom:8px}.pvg{display:flex}.pvg>span{flex:1 1 0;min-width:0;padding:0 12px;border-left:1px solid rgba(127,127,127,.35)}.pvg>span:first-child{padding-left:0;border-left:0}.pvg small{display:block;font-size:.85rem;opacity:.72}.pvg b{display:block;font-size:1.15rem}";
      document.head.appendChild(st);
    }
    const now = new Date(), today = iso(now), ms = months();
    const [t, m, s] = await Promise.all([pvGet(today, today), pvGet(iso(new Date(now.getFullYear(), now.getMonth(), 1)), today), pvGet(ms[sel].from, ms[sel].to)]);
    const grp = (title, r) => `<div class="pvb"><div class="pvt">${title}</div><div class="pvg">${cols(r)}</div></div>`;
    box.innerHTML = `<section class="card"><h2>Product Volume (PV)</h2>
      <div class="row"><span>Personal PV</span><b>${f(m, "personal_pv")}</b></div>
      ${grp("Today's Team PV", t)}
      ${grp("This Month's PV", m)}
      <div class="pvb"><div class="pvt">Show PV for</div>
        <select id="pvr">${ms.map((x, i) => `<option value="${i}"${i === sel ? " selected" : ""}>${x.label}</option>`).join("")}</select></div>
      ${grp(ms[sel].label, s)}
      <p class="note">Team PV counts only your Direct Associates and the members linked to them. PV is not money and is not in your wallet.</p></section>`;
    $("#pvr").onchange = e => { sel = +e.target.value || 0; pvBlock(); };
  }

  /* Dashboard: draw it as before, then add the PV card right under the Business Volume card */
  const baseDash = PAGES.dash.f;
  PAGES.dash.f = async function () {
    await baseDash.apply(this, arguments);
    const v = $("#v");
    if (!v) return;
    $("#pvBox")?.remove();
    const bvCard = [...v.querySelectorAll("section.card")].find(s => /Business Volume/i.test(s.querySelector("h2")?.textContent || ""));
    bvCard ? bvCard.insertAdjacentHTML("afterend", '<div id="pvBox"></div>') : v.insertAdjacentHTML("beforeend", '<div id="pvBox"></div>');
    await pvBlock();
  };

  /* Home: "Today's PV" card right under "Today's Business Volume" (red side line, used by no other card) */
  if (typeof homeSummary === "function") {
    const baseHome = homeSummary;
    homeSummary = async function () {
      await baseHome.apply(this, arguments);
      const el = $("#homeSum");
      const bvCard = el && !el.querySelector("#pvToday") && [...el.querySelectorAll(".dc")].find(c => /Today's Business Volume/i.test(c.querySelector(".dc-t")?.textContent || ""));
      if (!bvCard) return;
      const today = iso(new Date()), r = await pvGet(today, today);
      bvCard.insertAdjacentHTML("afterend", `<button class="dc" id="pvToday" type="button" style="--c:#EF4444">
        <span class="dc-ic">${ic("package")}</span>
        <span class="dc-b"><span class="dc-t">Today's PV</span><span class="dc-g">${cols(r)}</span></span>
        <span class="dc-ch" aria-hidden="true">›</span></button>`);
      $("#pvToday").onclick = () => go("dash");
    };
  }
})();
