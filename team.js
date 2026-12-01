/* OCTO7 | team.js - genealogy tree and new member registration */
let treeHist = [];     /* the tree tops viewed before the current one, most recent last */
let treeNote = false;  /* true when Genealogy was opened from the New Member Registration tile */

/* page entry points: the Genealogy tile and the New Member Registration tile both open Genealogy */
async function treePage() { treeNote = false; await team(); }
async function newregEntry() { treeNote = true; await team(); }

/* show another member as the top of the tree and remember where we came from */
function showTree(code) {
  if (code !== treeRoot) treeHist.push(treeRoot);
  if (code === me.member_code) treeHist = [];
  treeRoot = code;
  team();
}

async function team() {
  const T = await call(sb.rpc("get_my_team", {p_max_depth: 10})), by = {};
  T.forEach(r => by[r.member_code] = r);
  const kid = (c, sd) => T.find(r => r.parent_code === c && r.side === sd);
  if (!by[treeRoot]) { treeRoot = me.member_code; treeHist = []; }
  const away = treeRoot !== me.member_code;
  const cell = (r, parent, sd, span) => r
    ? `<button class="nd" data-c="${esc(r.member_code)}" style="grid-column:span ${span}"><b>${esc((r.full_name || "").split(" ")[0] || "Member")}</b><span>${idStack(r.member_code)}</span><small>${r.status === "active" ? "Active" : "Pending"}</small></button>`
    : `<button class="nd vac" data-p="${esc(parent)}" data-s="${sd}" style="grid-column:span ${span}"><b>+</b><span>${sd === "L" ? "Left" : "Right"}</span><small>vacant</small></button>`;
  const l1 = ["L", "R"].map(sd => kid(treeRoot, sd));
  const l2 = l1.flatMap(p => ["L", "R"].map(sd => p ? cell(kid(p.member_code, sd), p.member_code, sd, 1) : '<div class="nd gap"></div>'));
  const r = by[treeRoot];
  /* the three buttons share one style so they have the same shape and size */
  const bs = "margin:0;width:100%;padding:14px 4px;font-size:.9rem;white-space:nowrap";
  $("#v").innerHTML = `${treeNote ? '<div class="card"><p class="note" style="margin:0">Tap a vacant place to register a new member.</p></div>' : ""}
  <form id="sf" class="card">${idField("sq", "Search User ID")}${away
    ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px"><button class="btn" style="${bs}">Search</button><button class="btn" type="button" id="thome" style="${bs}">Home Tree</button><button class="btn" type="button" id="tprev" style="${bs}">Previous</button></div>`
    : '<button class="btn">Search</button>'}</form>
  <div class="card">${away ? '<button class="link" id="up" style="padding-top:0">Up one level</button>' : ""}
  <div class="bt"><div class="nd root" style="grid-column:span 4"><b>${esc(r.full_name || "Member")}</b><span>${idStack(r.member_code)}</span></div>
  ${l1.map((p, i) => cell(p, treeRoot, i ? "R" : "L", 2)).join("")}${l2.join("")}</div></div>
  <p class="note">Tap a member to see their team. Tap a vacant place to register a new member there.</p>`;
  /* search: the searched User ID becomes the top of the tree and its downline is shown below it */
  $("#sf").onsubmit = e => {
    e.preventDefault();
    const code = String(fullId($("#sf").sq.value) || "").toUpperCase();
    if (!by[code]) { toast("This User ID is not in your team.", true); return; }
    showTree(code);
  };
  if (away) {
    /* Previous: back to the tree top that was viewed just before; Home Tree: straight to the logged in ID */
    $("#tprev").onclick = () => {
      while (treeHist.length) {
        const c = treeHist.pop();
        if (by[c]) { treeRoot = c; if (c === me.member_code) treeHist = []; team(); return; }
      }
      showTree(me.member_code);
    };
    $("#thome").onclick = () => showTree(me.member_code);
    $("#up").onclick = () => showTree(r.parent_code);
  }
  $("#v").querySelectorAll("[data-c]").forEach(b => b.onclick = () => showTree(b.dataset.c));
  $("#v").querySelectorAll(".vac").forEach(b => b.onclick = () => { regPre = {parent: b.dataset.p, side: b.dataset.s}; go("reg"); });
}
/* registration form: opens only from a vacant place in Genealogy; the placement ID and side come from the tapped place;
   the sponsor ID starts as the current ID but the person registering can change it to any sponsor ID */
async function newreg() {
  const pre = regPre; regPre = null;
  if (!pre || !pre.parent || !pre.side) {
    $("#v").innerHTML = '<div class="card"><p class="mut">To register a new member, open Genealogy and tap a vacant place.</p></div>';
    return;
  }
  const c = {mode: "slot", pre};
  $("#v").innerHTML = regHtml(c);
  $("#rf").sp.value = idRest(me.member_code);
  regLogic({...c, done: async (code, ctx) => {
    await ctx.tmp.auth.signOut();
    $("#rf").outerHTML = okCard(code, "Ask the member to log in with this ID and password. To start, the member needs an activation pin from the company.");
  }});
}
