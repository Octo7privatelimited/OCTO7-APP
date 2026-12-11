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

/* ---------- the tree picture ----------
   Every ID gets a fixed place on one board (depth d, slot i). Only the IDs that are inside the screen
   and big enough to read are drawn, and they are redrawn when the person moves or zooms the board.
   So the number of drawn boxes stays small however many IDs the tree has.
   The top ID is drawn largest and every level below it is drawn smaller.
   Levels from TREE_SHOW_FROM downwards fade in only when the person zooms in far enough.
   When the board is small on the screen, an ID is drawn as one big pill (compact) so that it stays readable.
   A finger dragged up zooms in step by step and brings the lower IDs up from below; dragged down it zooms out and brings the upper IDs back. */
const TREE_LEVELS = 10;     /* levels below the top ID; get_my_team gives 10 levels, so more would show nothing new */
const TREE_BASE = 130;      /* width of one slot at depth 3; every level above doubles it, every level below halves it */
const TREE_NW = 180;        /* width of the box that holds one ID with its two BV labels */
const TREE_NODE_H = 82;     /* height of one ID box at scale 1 */
/* size of an ID box at depth 0..TREE_LEVELS; from depth 5 every level is half of the one above.
   Depth 3 and below cannot be bigger: the box would be wider than its slot. */
const TREE_SC = (() => {
  const a = [3.2, 2.1, 1.4, 0.72, 0.36];
  while (a.length <= TREE_LEVELS) a.push(a[a.length - 1] / 2);
  return a;
})();
const TREE_SHOW_FROM = 4;       /* first depth that appears only after zooming in */
const TREE_REVEAL_START = 0.18; /* on-screen size (box scale x zoom) where a level starts to appear; it is drawn as a compact pill, so it is readable early */
const TREE_REVEAL_SPAN = 0.17;  /* extra on-screen size until the level is fully clear */
const TREE_COMPACT_BELOW = 0.4; /* an ID smaller than this on screen is drawn as one big readable pill */
const TREE_MAX_BOX = 6;         /* a box bigger than this on screen is not drawn; it is far bigger than the screen */
const TREE_MAX_ZOOM = 160;
const TREE_MOVE_MIN = 10;       /* a finger must move this many pixels before the board starts to move */
const TREE_PULL_GAIN = 1.5;     /* how fast a vertical drag zooms; one box height of drag changes the zoom by this many e-folds */
const TREE_PINCH_POWER = 0.8;   /* below 1 makes a two finger pinch zoom more slowly than the fingers move */
const TREE_DIVE_SIZE = 0.7;     /* on-screen size of the deepest level when a drag up has zoomed in all the way */
const TREE_PILL_H = 46;
/* top edge of every depth, so bigger boxes get more room and the small ones sit closer */
const TREE_TOP = (() => {
  const t = [10];
  for (let d = 0; d < TREE_LEVELS; d++) {
    const h = TREE_NODE_H * TREE_SC[d];
    t.push(t[d] + h + h * 0.45);
  }
  return t;
})();
const treeBv = v => { v = +v || 0; return Number.isInteger(v) ? String(v) : v.toFixed(2); };
const treeLabel = s => { s = String(s || ""); return s ? s[0].toUpperCase() + s.slice(1) : "Pending"; };

function treeCss() {
  if ($("#treeCss")) return;
  const st = document.createElement("style"); st.id = "treeCss";
  st.textContent = `
.tv{position:relative;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;height:min(68vh,560px);border:1px solid rgba(127,127,127,.35);border-radius:14px}
.tw{position:absolute;left:0;top:0;width:100%;height:100%}
.tn{position:absolute;left:0;top:0;width:${TREE_NW}px;display:flex;flex-direction:column;align-items:center;gap:4px;transform-origin:50% 0}
.tnr{display:flex;align-items:center;justify-content:center;gap:4px}
.tbv{width:40px;flex:none;text-align:center;font-size:10px;line-height:1.25}
.tbv i{display:block;font-style:normal;opacity:.65}
.tbv b{display:block;font-size:11px}
.tp{width:84px;flex:none;height:${TREE_PILL_H}px;border-radius:${TREE_PILL_H / 2}px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:11px;line-height:1.15;overflow:hidden;background:rgba(127,127,127,.16);border:2px solid rgba(127,127,127,.5);cursor:pointer}
.tp.root{border-width:3px;background:rgba(217,190,130,.2)}
.tp.vac{border-style:dashed;opacity:.8}
.tp.ok{border-color:#16a34a}
.tp.pe{border-color:#d97706}
.tc .tp{width:172px;height:70px;border-radius:35px;font-size:30px;font-weight:600;line-height:1.1;border-width:4px}
.tc .tp.ok{background:rgba(22,163,74,.22)}
.tc .tp.pe{background:rgba(217,119,6,.22)}
.tbr{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:nowrap;white-space:nowrap}
.tct{font-size:10px;line-height:1;opacity:.75;white-space:nowrap}
.tbd{font-size:10px;line-height:1;padding:3px 9px;border-radius:999px;font-weight:600}
.tbd.ok{background:#16a34a;color:#fff}
.tbd.pe{background:#d97706;color:#fff}
.tbd.va{background:rgba(127,127,127,.3);color:inherit}
.tzb{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px;z-index:2}
.tzb button{width:36px;height:36px;border-radius:50%;border:1px solid rgba(127,127,127,.5);background:rgba(127,127,127,.25);color:inherit;font:inherit;font-size:18px;line-height:1;cursor:pointer}
`;
  document.head.appendChild(st);
}

/* the ID and its two sides as board positions: depth d, slot i (0 is the left most slot of that level).
   Only numbers are made here; no box is created until it is on the screen. */
function treeBuild(T, rootCode) {
  const by = {}, kids = {};
  T.forEach(r => { by[r.member_code] = r; if (r.parent_code) kids[r.parent_code + "|" + r.side] = r; });
  const W = TREE_BASE * 8, H = TREE_TOP[TREE_LEVELS] + TREE_NODE_H * TREE_SC[TREE_LEVELS] + 40;
  const pos = (d, i) => ({cx: (i + 0.5) * (W / Math.pow(2, d)), top: TREE_TOP[d]});
  const levels = [], linksBy = [];
  for (let d = 0; d <= TREE_LEVELS; d++) { levels.push([]); linksBy.push([]); }
  const walk = (r, d, i) => {
    const p = pos(d, i);
    levels[d].push({key: "c:" + r.member_code, r, d, cx: p.cx, top: p.top, root: d === 0});
    if (d >= TREE_LEVELS) return;
    for (const sd of ["L", "R"]) {
      const j = i * 2 + (sd === "R" ? 1 : 0), c = pos(d + 1, j), k = kids[r.member_code + "|" + sd];
      const link = {x1: p.cx, y1: p.top + TREE_NODE_H * TREE_SC[d], x2: c.cx, y2: c.top, vac: !k, d: d + 1};
      if (k) {
        linksBy[d + 1].push(link);
        walk(k, d + 1, j);
      } else if ((+(sd === "L" ? r.left_team : r.right_team) || 0) > 0) {
        /* this side has members that are not in the loaded data, so it is not a vacant place: draw nothing */
      } else {
        linksBy[d + 1].push(link);
        levels[d + 1].push({key: "v:" + r.member_code + "|" + sd, vac: true, parent: r.member_code, sd, d: d + 1, cx: c.cx, top: c.top});
      }
    }
  };
  walk(by[rootCode], 0, 0);
  return {W, H, levels, linksBy};
}
/* one ID box; cmp = true draws it as one big pill with the status shown by its colour */
function treeNodeHtml(n, cmp) {
  if (n.vac) {
    const lab = n.sd === "L" ? "Left" : "Right";
    if (cmp) {
      return `<div class="tn tc" data-d="${n.d}"><div class="tp vac" data-p="${esc(n.parent)}" data-s="${n.sd}"><span>+ ${lab}</span></div></div>`;
    }
    return `<div class="tn" data-d="${n.d}"><div class="tnr"><div class="tbv"></div><div class="tp vac" data-p="${esc(n.parent)}" data-s="${n.sd}"><span>+ ${lab}</span></div><div class="tbv"></div></div><div class="tbd va">Vacant</div></div>`;
  }
  const r = n.r, st = r.status === "active" ? ["Active", "ok"] : [treeLabel(r.status), "pe"];
  if (cmp) {
    return `<div class="tn tc" data-d="${n.d}"><div class="tp ${st[1]}${n.root ? " root" : ""}"${n.root ? "" : ` data-c="${esc(r.member_code)}"`}><span>${idStack(r.member_code)}</span></div></div>`;
  }
  return `<div class="tn" data-d="${n.d}"><div class="tnr">
    <div class="tbv"><i>LBV</i><b>${treeBv(r.left_bv)}</b></div>
    <div class="tp ${st[1]}${n.root ? " root" : ""}"${n.root ? "" : ` data-c="${esc(r.member_code)}"`}><span>${idStack(r.member_code)}</span></div>
    <div class="tbv"><i>RBV</i><b>${treeBv(r.right_bv)}</b></div></div>
    <div class="tbr"><span class="tbd ${st[1]}">${st[0]}</span></div>
    <div class="tct">L ${+r.left_team || 0} &middot; R ${+r.right_team || 0}</div></div>`;
}
/* connection line in screen pixels, the usual organisation chart way: down from the parent, across, then down into the child */
function treeLinePath(x1, y1, x2, y2, rmax) {
  const f = v => v.toFixed(2), mid = y1 + (y2 - y1) / 2, dx = Math.abs(x2 - x1);
  if (dx < 2) return `M${f(x1)} ${f(y1)} V${f(y2)}`;
  const r = Math.min(rmax, dx / 2, Math.abs(y2 - y1) / 4), dir = x2 > x1 ? 1 : -1;
  return `M${f(x1)} ${f(y1)} V${f(mid - r)} Q${f(x1)} ${f(mid)} ${f(x1 + dir * r)} ${f(mid)} H${f(x2 - dir * r)} Q${f(x2)} ${f(mid)} ${f(x2)} ${f(mid + r)} V${f(y2)}`;
}

/* pinch zoom with two fingers, move with one finger, tap an ID to make it the top of the tree.
   While zoomed in, a finger dragged down zooms out and brings the upper IDs back, down to the start view.
   Boxes and lines are redrawn for the part of the board that is on the screen. */
function treeGestures(box, layer, svg, B, onTap) {
  let s = 1, x = 0, y = 0, raf = 0;
  let sHome = 1;            /* zoom of the start view */
  const pts = new Map();
  let one = null, pinch = null, moved = 0, wasPinch = false;
  const pool = new Map();   /* boxes that are on the screen now, by key */

  const mk = (n, cmp) => { const t = document.createElement("div"); t.innerHTML = treeNodeHtml(n, cmp); return t.firstElementChild; };
  /* how clear a depth is at the current zoom: 0 hidden, 1 fully clear */
  const depthO = d => {
    if (d < TREE_SHOW_FROM) return 1;
    const o = (TREE_SC[d] * s - TREE_REVEAL_START) / TREE_REVEAL_SPAN;
    return Math.round(Math.max(0, Math.min(1, o)) * 20) / 20;
  };

  const render = () => {
    raf = 0;
    const bw = box.clientWidth, bh = box.clientHeight, pad = 20, seen = new Set();
    /* boxes */
    for (let d = 0; d <= TREE_LEVELS; d++) {
      const o = depthO(d), k = TREE_SC[d] * s;
      if (o <= 0 || k > TREE_MAX_BOX) continue;
      const cmp = k < TREE_COMPACT_BELOW;
      const half = TREE_NW * k / 2, hh = TREE_NODE_H * 1.1 * k;
      for (const n of B.levels[d]) {
        const sx = x + n.cx * s, sy = y + n.top * s;
        if (sx + half < -pad || sx - half > bw + pad || sy > bh + pad || sy + hh < -pad) continue;
        const pk = n.key + (cmp ? "~" : "");
        let el = pool.get(pk);
        if (!el) { el = mk(n, cmp); pool.set(pk, el); layer.appendChild(el); }
        seen.add(pk);
        el.style.transform = `translate(${(sx - TREE_NW / 2).toFixed(2)}px,${sy.toFixed(2)}px) scale(${k.toFixed(5)})`;
        if (d >= TREE_SHOW_FROM && el._o !== o) { el._o = o; el.style.opacity = o; }
      }
    }
    for (const [key, el] of pool) {
      if (!seen.has(key)) { el.remove(); pool.delete(key); }
    }
    /* lines: dashed (vacant) first, so the solid ones are on top */
    const dashed = [], solid = [];
    for (let d = 1; d <= TREE_LEVELS; d++) {
      const o = depthO(d);
      if (o <= 0 || TREE_SC[d - 1] * s > TREE_MAX_BOX) continue;
      const sc = d <= TREE_SHOW_FROM ? Math.max(TREE_SC[d], 0.35) : TREE_SC[d];
      for (const l of B.linksBy[d]) {
        const x1 = x + l.x1 * s, y1 = y + l.y1 * s, x2 = x + l.x2 * s, y2 = y + l.y2 * s;
        if (Math.max(x1, x2) < -pad || Math.min(x1, x2) > bw + pad || y2 < -pad || y1 > bh + pad) continue;
        const sw = Math.max((l.vac ? 0.7 : 1) * 1.8 * sc * s, 0.6);
        const d0 = `<path d="${treeLinePath(x1, y1, x2, y2, 10 * s)}" fill="none" stroke="#8b94a0" stroke-width="${sw.toFixed(2)}"`;
        if (l.vac) {
          const da = Math.max(2, 4 * sc * s).toFixed(2);
          dashed.push(`${d0} stroke-dasharray="${da} ${da}" opacity="${(o * 0.6).toFixed(2)}"/>`);
        } else solid.push(`${d0} opacity="${o}"/>`);
      }
    }
    svg.innerHTML = dashed.join("") + solid.join("");
  };

  /* the board can never be moved out of the box: it stops at its own edges, and stays still when it is smaller than the box */
  const keep = () => {
    const bw = box.clientWidth, bh = box.clientHeight, w = B.W * s, h = B.H * s;
    x = w <= bw ? (bw - w) / 2 : Math.min(0, Math.max(bw - w, x));
    y = h <= bh ? 6 : Math.min(6, Math.max(bh - h - 6, y));
  };
  const apply = () => { keep(); if (!raf) raf = requestAnimationFrame(render); };
  const rect = () => box.getBoundingClientRect();
  const clampS = v => Math.max(0.2, Math.min(TREE_MAX_ZOOM, v));
  /* zoom so that the board point under (px, py) stays under the same screen point */
  const zoomAt = (px, py, ns) => {
    ns = clampS(ns);
    const wx = (px - x) / s, wy = (py - y) / s;
    s = ns; x = px - wx * s; y = py - wy * s; apply();
  };
  /* start view: the top ID and the three levels below it, all clear; Fit button shows the same view */
  const home = () => {
    const bw = box.clientWidth;
    s = clampS(Math.min(0.8, (bw - 4) / B.W));
    sHome = s;
    x = (bw - B.W * s) / 2; y = 6; apply();
  };
  /* a finger dragged down while zoomed in: zoom out step by step and slide the view towards the start view,
     so the upper IDs come back one by one and the deep IDs shrink away towards the bottom and fade out.
     Dragging fully down ends exactly in the start view. */
  const pullBack = (stepX, stepY) => {
    const bw = box.clientWidth, bh = box.clientHeight;
    const cx = (bw / 2 - x) / s, cy = (bh / 2 - y) / s;   /* board point at the middle of the box */
    const ns = Math.max(sHome, s * Math.exp(-TREE_PULL_GAIN * stepY / bh));
    const b = Math.log(s / ns) / Math.log(s / sHome);      /* share of the way to the start view */
    const hx = B.W / 2, hy = (bh / 2 - 6) / sHome;         /* board point at the middle of the start view */
    const ncx = cx + (hx - cx) * b, ncy = cy + (hy - cy) * b;
    s = ns;
    x = bw / 2 - ncx * s + stepX;
    y = bh / 2 - ncy * s;
    apply();
  };
  /* the deepest level that has anything to show, and the zoom and board height where that level is clear */
  let maxD = 0;
  for (let d = 0; d <= TREE_LEVELS; d++) if (B.levels[d].length) maxD = d;
  const sDive = Math.min(TREE_MAX_ZOOM, TREE_DIVE_SIZE / TREE_SC[maxD]);
  const diveY = TREE_TOP[maxD] + TREE_NODE_H * TREE_SC[maxD] / 2;
  /* a finger dragged up: zoom in step by step towards the deep levels under the finger, so the lower IDs come up
     from below, growing as they come. It is the exact reverse of pullBack: dragging back down undoes it. */
  const pushIn = (stepX, stepY, fx) => {
    const bw = box.clientWidth, bh = box.clientHeight;
    const cx = (bw / 2 - x) / s, cy = (bh / 2 - y) / s;   /* board point at the middle of the box */
    const tx = (fx - x) / s, ty = diveY;                   /* board point under the finger, and the deep level */
    const ns = Math.min(sDive, s * Math.exp(-TREE_PULL_GAIN * stepY / bh));
    const b = Math.log(ns / s) / Math.log(sDive / s);      /* share of the way to the deep view */
    const ncx = cx + (tx - cx) * b, ncy = cy + (ty - cy) * b;
    s = ns;
    x = bw / 2 - ncx * s + stepX;
    y = bh / 2 - ncy * s;
    apply();
  };
  box.addEventListener("pointerdown", e => {
    if (e.target.closest(".tzb")) return;
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 1) { one = {sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, target: e.target}; moved = 0; wasPinch = false; }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], r = rect();
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      pinch = {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s, wx: (mx - x) / s, wy: (my - y) / s};
      wasPinch = true; one = null;
    }
  });
  box.addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size >= 2 && pinch) {
      const [a, b] = [...pts.values()], r = rect();
      const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      s = clampS(pinch.s * Math.pow(Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, TREE_PINCH_POWER));
      x = mx - pinch.wx * s; y = my - pinch.wy * s; apply();
    } else if (pts.size === 1 && one) {
      const dx = e.clientX - one.sx, dy = e.clientY - one.sy;
      moved = Math.max(moved, Math.hypot(dx, dy));
      /* a small touch never moves the board; it moves only after a real drag */
      if (moved >= TREE_MOVE_MIN) {
        const stepX = e.clientX - one.lx, stepY = e.clientY - one.ly;
        one.lx = e.clientX; one.ly = e.clientY;
        const upDown = Math.abs(stepY) >= Math.abs(stepX);   /* mostly vertical drag */
        if (upDown && stepY > 0 && s > sHome * 1.02) pullBack(stepX, stepY);
        else if (upDown && stepY < 0 && s < sDive * 0.98) pushIn(stepX, stepY, e.clientX - rect().left);
        else { x += stepX; y += stepY; apply(); }
      }
    }
  });
  const end = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size === 0) {
      if (one && moved < TREE_MOVE_MIN && !wasPinch && e.type === "pointerup") {
        const el = one.target && one.target.closest ? one.target.closest("[data-c],[data-p]") : null;
        if (el) onTap(el);
      }
      one = null; pinch = null;
    } else if (pts.size === 1) {
      /* one finger is left after a pinch: carry on moving with it, without a jump */
      const [p] = [...pts.values()];
      one = {sx: p.x, sy: p.y, lx: p.x, ly: p.y, target: null}; moved = 99; pinch = null;
    }
  };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", end);
  box.addEventListener("wheel", e => {
    e.preventDefault();
    const r = rect();
    zoomAt(e.clientX - r.left, e.clientY - r.top, s * (e.deltaY < 0 ? 1.12 : 1 / 1.12));
  }, {passive: false});
  $("#tzin").onclick = () => zoomAt(box.clientWidth / 2, box.clientHeight / 2, s * 1.25);
  $("#tzout").onclick = () => zoomAt(box.clientWidth / 2, box.clientHeight / 2, s / 1.25);
  $("#tzfit").onclick = home;
  home();
}

async function team() {
  /* the tree is loaded from the ID being viewed (not always from my own ID), 10 levels at a time,
     so an ID that is far below me is reached by tapping down: the server never has to send the whole team */
  let T;
  try { T = await call(sb.rpc("get_team_from", {p_root: treeRoot || me.member_code, p_max_depth: 10})); }
  catch (_) { treeRoot = me.member_code; treeHist = []; T = await call(sb.rpc("get_team_from", {p_root: me.member_code, p_max_depth: 10})); }
  const by = {};
  T.forEach(r => by[r.member_code] = r);
  if (!by[treeRoot]) { treeRoot = me.member_code; treeHist = []; }
  /* which of the 3 IDs (Main, Left, Right) of the member at the top are activated */
  let actHtml = "";
  try {
    const {data: ad} = await sb.rpc("member_activation", {p_user: treeRoot});
    const x = Array.isArray(ad) ? ad[0] : ad;
    if (x) { const k = (on, l) => on ? `<b class="pos">${l} ✓</b>` : `<span class="mut">${l} ✗</span>`;
      actHtml = `<div class="card"><div class="row"><span>${esc(x.main_id)} · IDs active</span><span>${k(x.main_active, "Main")} ${k(x.left_active, "Left")} ${k(x.right_active, "Right")} <b>${x.active_count}/3</b></span></div></div>`; }
  } catch (_) {}
  const away = treeRoot !== me.member_code;
  const r = by[treeRoot];
  const B = treeBuild(T, treeRoot);
  treeCss();
  /* the three buttons share one style so they have the same shape and size */
  const bs = "margin:0;width:100%;padding:14px 4px;font-size:.9rem;white-space:nowrap";
  $("#v").innerHTML = `${treeNote ? '<div class="card"><p class="note" style="margin:0">Tap a vacant place to register a new member.</p></div>' : ""}
  ${actHtml}
  <form id="sf" class="card">${idField("sq", "Search User ID")}${away
    ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px"><button class="btn" style="${bs}">Search</button><button class="btn" type="button" id="thome" style="${bs}">Home Tree</button><button class="btn" type="button" id="tprev" style="${bs}">Previous</button></div>`
    : '<button class="btn">Search</button>'}</form>
  ${away ? '<button class="link" id="up" type="button" style="padding:0 0 10px">Up one level</button>' : ""}
  <div class="tv" id="tv"><div class="tzb"><button id="tzin" type="button" aria-label="Zoom in">+</button><button id="tzout" type="button" aria-label="Zoom out">−</button><button id="tzfit" type="button" aria-label="Show all" style="font-size:11px">Fit</button></div>
    <svg id="tsvg" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"></svg>
    <div class="tw" id="tw"></div></div>
  <p class="note">Pinch to zoom and drag to move. Zoom in to see the IDs further down. Drag up to bring the lower IDs up, drag down to bring the upper IDs back. Tap an ID to make it the top of the tree and see its team. Tap a vacant place to register a new member there. LBV and RBV show the whole BV of today, including the BV matched today. After the day closes at 11:59 PM IST, from 12:00 AM only the carry forward BV is shown.</p>`;
  /* search: the searched User ID becomes the top of the tree and its downline is shown below it */
  $("#sf").onsubmit = e => {
    e.preventDefault();
    const code = String(fullId($("#sf").sq.value) || "").toUpperCase();
    /* the server checks that this ID is in my team, however deep it is */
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
  treeGestures($("#tv"), $("#tw"), $("#tsvg"), B, el => {
    if (el.dataset.c) showTree(el.dataset.c);
    else { regPre = {parent: el.dataset.p, side: el.dataset.s}; go("reg"); }
  });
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
