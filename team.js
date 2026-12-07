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
   Every ID gets a fixed place on one board (depth d, slot i). Only a window of levels is drawn at a time.
   The window starts at the first level whose boxes are not bigger than TREE_MAX_BOX (the main level),
   and goes TREE_WINDOW levels down from it. TREE_UP more levels above it are also drawn, fading out one by one,
   so when the person zooms in the upper levels do not disappear all at once.
   An ID or a line is never dropped because of the edge of the screen: whatever is on the screen is drawn completely
   and the edge of the box just cuts it, so a line never loses its ID.
   The first level that is drawn gets only a short line above it, so no line ends in the middle of nowhere.
   Very small IDs fade in as the zoom grows. */
const TREE_LEVELS = 10;     /* levels below the top ID; get_my_team gives 10 levels, so more would show nothing new */
const TREE_BASE = 130;      /* width of one slot at depth 3 is TREE_BASE * 1.25; the board is TREE_BASE * 10 wide */
const TREE_BOARD_W = TREE_BASE * 10;
const TREE_NW = 180;        /* width of the box that holds one ID with its two BV labels */
const TREE_NODE_H = 82;     /* height of one ID box at scale 1 */
/* size of an ID box at depth 0..TREE_LEVELS; from depth 5 every level is half of the one above */
const TREE_SC = (() => {
  const a = [2.6, 2.0, 1.6, 0.8, 0.4];
  while (a.length <= TREE_LEVELS) a.push(a[a.length - 1] / 2);
  return a;
})();
const TREE_WINDOW = 4;          /* how many levels are drawn together, from the main level downwards */
const TREE_UP = 2;              /* how many levels above the main level are still drawn (fading) */
const TREE_UP_STEP = 0.3;       /* how much fainter each level above the main level gets */
const TREE_MAX_BOX = 1.7;       /* the biggest size an ID of the main level is drawn at */
const TREE_MIN_BOX = 0.2;       /* on-screen size where a small ID starts to appear */
const TREE_MIN_SPAN = 0.12;     /* extra on-screen size until it is fully clear */
const TREE_MAX_ZOOM = 160;
const TREE_MOVE_MIN = 10;       /* a finger must move this many pixels before the board starts to move */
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
  const W = TREE_BOARD_W, H = TREE_TOP[TREE_LEVELS] + TREE_NODE_H * TREE_SC[TREE_LEVELS] + 40;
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
  return {W, H, levels, linksBy, by};
}
function treeNodeHtml(n) {
  if (n.vac) {
    return `<div class="tn" data-d="${n.d}"><div class="tnr"><div class="tbv"></div><div class="tp vac" data-p="${esc(n.parent)}" data-s="${n.sd}"><span>+ ${n.sd === "L" ? "Left" : "Right"}</span></div><div class="tbv"></div></div><div class="tbd va">Vacant</div></div>`;
  }
  const r = n.r, st = r.status === "active" ? ["Active", "ok"] : [treeLabel(r.status), "pe"];
  return `<div class="tn" data-d="${n.d}"><div class="tnr">
    <div class="tbv"><i>LBV</i><b>${treeBv(r.left_bv)}</b></div>
    <div class="tp${n.root ? " root" : ""}"${n.root ? "" : ` data-c="${esc(r.member_code)}"`}><span>${idStack(r.member_code)}</span></div>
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
   Boxes and lines are redrawn for the part of the board that is on the screen. */
function treeGestures(box, layer, svg, B, onTap) {
  let s = 1, x = 0, y = 0, raf = 0;
  const pts = new Map();
  let one = null, pinch = null, moved = 0, wasPinch = false;
  const pool = new Map();   /* boxes that are on the screen now, by key */

  const mk = n => { const t = document.createElement("div"); t.innerHTML = treeNodeHtml(n); return t.firstElementChild; };
  /* the main level: the first level whose boxes are not bigger than TREE_MAX_BOX */
  const firstDepth = () => {
    for (let d = 0; d <= TREE_LEVELS; d++) if (TREE_SC[d] * s <= TREE_MAX_BOX) return d;
    return TREE_LEVELS;
  };
  /* how clear a level is at the current zoom: 0 hidden, 1 fully clear (small levels fade in) */
  const depthO = d => {
    const o = (TREE_SC[d] * s - TREE_MIN_BOX) / TREE_MIN_SPAN;
    return Math.max(0, Math.min(1, o));
  };

  const render = () => {
    raf = 0;
    const bw = box.clientWidth, bh = box.clientHeight, pad = 20, seen = new Set();
    const f = firstDepth(), fd = Math.max(0, f - TREE_UP), last = Math.min(TREE_LEVELS, f + TREE_WINDOW - 1);
    /* clearness of a level: levels above the main level get fainter one by one */
    const lvO = d => {
      const up = d < f ? Math.max(0.1, 1 - TREE_UP_STEP * (f - d - 1)) : 1;
      return Math.round(depthO(d) * up * 20) / 20;
    };
    /* boxes: every box of the window that touches the screen is drawn completely */
    for (let d = fd; d <= last; d++) {
      const o = lvO(d), k = TREE_SC[d] * s;
      if (o <= 0) continue;
      const half = TREE_NW * k / 2, hh = TREE_NODE_H * 1.1 * k;
      for (const n of B.levels[d]) {
        const sx = x + n.cx * s, sy = y + n.top * s;
        if (sx + half < -pad || sx - half > bw + pad || sy > bh + pad || sy + hh < -pad) continue;
        let el = pool.get(n.key);
        if (!el) { el = mk(n); pool.set(n.key, el); layer.appendChild(el); }
        seen.add(n.key);
        el.style.transform = `translate(${(sx - TREE_NW / 2).toFixed(2)}px,${sy.toFixed(2)}px) scale(${k.toFixed(5)})`;
        if (el._o !== o) { el._o = o; el.style.opacity = o; }
      }
    }
    for (const [key, el] of pool) {
      if (!seen.has(key)) { el.remove(); pool.delete(key); }
    }
    /* lines: dashed (vacant) first, so the solid ones are on top.
       The first level that is drawn gets only a short line above it, the others get the full line to their parent. */
    const dashed = [], solid = [];
    for (let d = Math.max(fd, 1); d <= last; d++) {
      const o = lvO(d);
      if (o <= 0) continue;
      const sc = d <= 4 ? Math.max(TREE_SC[d], 0.35) : TREE_SC[d];
      for (const l of B.linksBy[d]) {
        const x1 = x + l.x1 * s, y1 = y + l.y1 * s, x2 = x + l.x2 * s, y2 = y + l.y2 * s;
        if (Math.max(x1, x2) < -pad || Math.min(x1, x2) > bw + pad || y2 < -pad || y1 > bh + pad) continue;
        const sw = Math.max((l.vac ? 0.7 : 1) * 1.8 * sc * s, 0.6);
        const path = d === fd
          ? `M${x2.toFixed(2)} ${(y2 - (y2 - y1) * 0.5).toFixed(2)} V${y2.toFixed(2)}`
          : treeLinePath(x1, y1, x2, y2, 10 * s);
        const d0 = `<path d="${path}" fill="none" stroke="#8b94a0" stroke-width="${sw.toFixed(2)}"`;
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
  /* start view: the top ID and the levels below it */
  const home = () => {
    const bw = box.clientWidth;
    s = clampS(Math.min(0.8, bw / (B.W + 20)));
    x = bw / 2 - (B.W / 2) * s; y = 6; apply();
  };
  const fit = () => {
    const bw = box.clientWidth, bh = box.clientHeight;
    s = clampS(Math.min(1, bw / B.W, (bh - 12) / B.H));
    x = (bw - B.W * s) / 2; y = 6; apply();
  };
  box.addEventListener("pointerdown", e => {
    if (e.target.closest(".tzb")) return;
    try { box.setPointerCapture(e.pointerId); } catch (_) {}
    pts.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (pts.size === 1) { one = {sx: e.clientX, sy: e.clientY, ox: x, oy: y, target: e.target}; moved = 0; wasPinch = false; }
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
      s = clampS(pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      x = mx - pinch.wx * s; y = my - pinch.wy * s; apply();
    } else if (pts.size === 1 && one) {
      const dx = e.clientX - one.sx, dy = e.clientY - one.sy;
      moved = Math.max(moved, Math.hypot(dx, dy));
      /* a small touch never moves the board; it moves only after a real drag */
      if (moved >= TREE_MOVE_MIN) { x = one.ox + dx; y = one.oy + dy; apply(); }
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
      one = {sx: p.x, sy: p.y, ox: x, oy: y, target: null}; moved = 99; pinch = null;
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
  $("#tzfit").onclick = fit;
  home();
}

async function team() {
  const T = await call(sb.rpc("get_my_team", {p_max_depth: 10})), by = {};
  T.forEach(r => by[r.member_code] = r);
  if (!by[treeRoot]) { treeRoot = me.member_code; treeHist = []; }
  const away = treeRoot !== me.member_code;
  const r = by[treeRoot];
  const B = treeBuild(T, treeRoot);
  treeCss();
  /* the three buttons share one style so they have the same shape and size */
  const bs = "margin:0;width:100%;padding:14px 4px;font-size:.9rem;white-space:nowrap";
  $("#v").innerHTML = `${treeNote ? '<div class="card"><p class="note" style="margin:0">Tap a vacant place to register a new member.</p></div>' : ""}
  <form id="sf" class="card">${idField("sq", "Search User ID")}${away
    ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px"><button class="btn" style="${bs}">Search</button><button class="btn" type="button" id="thome" style="${bs}">Home Tree</button><button class="btn" type="button" id="tprev" style="${bs}">Previous</button></div>`
    : '<button class="btn">Search</button>'}</form>
  ${away ? '<button class="link" id="up" type="button" style="padding:0 0 10px">Up one level</button>' : ""}
  <div class="tv" id="tv"><div class="tzb"><button id="tzin" type="button" aria-label="Zoom in">+</button><button id="tzout" type="button" aria-label="Zoom out">−</button><button id="tzfit" type="button" aria-label="Show all" style="font-size:11px">Fit</button></div>
    <svg id="tsvg" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"></svg>
    <div class="tw" id="tw"></div></div>
  <p class="note">Pinch to zoom and drag to move. Zoom in to see the IDs further down. Tap an ID to make it the top of the tree and see its team. Tap a vacant place to register a new member there. LBV and RBV show the whole BV of today, including the BV matched today. After the day closes at 11:59 PM IST, from 12:00 AM only the carry forward BV is shown.</p>`;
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
