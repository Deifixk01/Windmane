'use strict';
/* plan.js — laying out your land: a view from above, a piece under your thumb, and a strip of everything there is to place.
   Fences, paths and strings of lights are laid in lines: once to start, then again at every corner. Everything else is set down one at a time. Edit works on what is already there: a piece can be turned where it stands, or taken up, which gives back all it cost. */

const onLand = (x, z, m = 0) => Math.hypot(x, z) < LAND + m;
/* the ground each building takes up at its present size: half width, half depth, and how far its middle is off. Nothing solid may stand on it */
function footOf(id, t) {
  if (!t) return [3.4, 3.1, 0, 0];
  switch (id) {
    case 'cottage':
      return [[4.7, 6.9, 8.8][t - 1], 4.0, [0, -1.6, 0][t - 1], 0.3];
    case 'stable':
      return [[0, 3, 5, 7, 9][t] * 1.45 + 2.0, 4.2, 0.4, 0];
    case 'field':
      return [[0, 4, 6, 8][t] * 1.1 + 1.6, 5.8, 0, 0];
    case 'workshop':
      return [6.4, 3.7, 0.7, 0.3];
    case 'orchard':
      return [9.5, t > 1 ? 9.5 : 5.5, 0, 0];
    case 'foaling':
      return [7.9, 3.8, 3.2, 0.1];
    case 'market':
      return t > 1 ? [7.3, 2.5, 1.6, 0.1] : [5.1, 2.5, -0.6, 0.1];
    case 'lodge':
      return [6.7, 3.7, 0.5, 0.2];
  }
  return [4, 4, 0, 0];
}
/* four corners of an upright box on the ground, and whether two of them overlap */
const cornersOf = (b) => {
  const s = Math.sin(b.r),
    c = Math.cos(b.r);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => [b.x + c * i * b.w + s * j * b.d, b.z - s * i * b.w + c * j * b.d]);
};
function boxesMeet(a, b) {
  const A = cornersOf(a),
    B = cornersOf(b);
  for (const q of [a, b])
    for (const t of [q.r, q.r + Math.PI / 2]) {
      const ax = Math.cos(t),
        az = -Math.sin(t);
      let a0 = 1e9,
        a1 = -1e9,
        b0 = 1e9,
        b1 = -1e9;
      for (const [x, z] of A) {
        const v = x * ax + z * az;
        a0 = Math.min(a0, v);
        a1 = Math.max(a1, v);
      }
      for (const [x, z] of B) {
        const v = x * ax + z * az;
        b0 = Math.min(b0, v);
        b1 = Math.max(b1, v);
      }
      if (a1 < b0 || b1 < a0) return false;
    }
  return true;
}
const boxOf = (q, m = 0) => {
  const p = PIECE[q.k];
  return { x: q.x, z: q.z, r: q.r, w: (p.run ? q.l / 2 : p.w) + m, d: (p.lay ? p.w : p.g === 'gate' ? 0.3 : p.d || 0.15) + m };
};
/* everything on your land that a piece must keep off, with what to say about it */
function keepOff() {
  const L = [];
  for (const id in BUILD) {
    const b = BUILD[id],
      t = G.b[id] || 0;
    if (id === 'ring' && t) continue;
    const [w, d, ox, oz] = footOf(id, t),
      s = Math.sin(b.rot),
      c = Math.cos(b.rot);
    L.push({
      x: b.pos[0] + c * ox + s * oz,
      z: b.pos[1] - s * ox + c * oz,
      r: b.rot,
      w,
      d,
      why: t ? `Too close to the ${b.n.toLowerCase()}` : `That plot is for the ${b.n.toLowerCase()}`,
      hard: 1,
    });
  }
  const spot = (x, z, r, why) => L.push({ x, z, r: 0, w: r, d: r, why });
  for (const id in BUILD)
    if (id !== 'field' && id !== 'ring') {
      const f = frontOf(id);
      spot(f[0], f[1], 1.1, 'Keep the way in clear');
    }
  spot(WELL[0], WELL[1], 1.7, 'Too close to the well');
  L.push(
    { x: TROUGH[0], z: TROUGH[1], r: 0, w: 2.0, d: 1.3, why: 'Too close to the trough' },
    { x: BOARD.pos[0], z: BOARD.pos[1], r: BOARD.rot, w: 1.9, d: 1.5, why: 'Too close to the notice board' },
  );
  spot(MAREN[0], MAREN[1], 1.3, 'Maren stands there');
  if (G.gear.wagon) spot(WAGONPARK[0], WAGONPARK[1], 3.2, 'The wagon is kept there');
  return L;
}
/* why this piece can not stand here, or nothing if it can */
function whyNot(q, off, skip) {
  const p = PIECE[q.k],
    b = boxOf(q),
    E = p.run ? endsOf(q) : [[q.x, q.z]];
  if (E.some(([x, z]) => !onLand(x, z))) return 'That is past the edge of your land';
  for (const o of off)
    if (!(p.lay && !o.hard)) {
      const k = p.lay ? 0.9 : 0;
      if (boxesMeet(b, { ...o, w: o.w - k, d: o.d - k })) return o.why;
    }
  if (G.b.ring && !p.lay) {
    const [rx, rz] = BUILD.ring.pos;
    for (const [x, z] of [...cornersOf(b), [q.x, q.z]]) {
      const d = Math.hypot(x - rx, z - rz);
      if (d > 6.3 && d < 10.9) return 'Keep the training track clear';
      if (d > 14.1 && d < 16) return 'The ring has its own fence';
    }
  }
  for (const [x, z] of [
    [-67, 2],
    [-76, 14],
    [-66, -20],
  ])
    if (!p.lay && boxesMeet(b, { x, z, r: 0, w: 0.8, d: 0.8 })) return 'An apple tree grows there';
  if (p.lay) return '';
  const run = p.g === 'fence' || q.k === 'string';
  for (const o of Y.L) {
    const e = PIECE[o.k];
    if (e.lay || (skip && skip.includes(o)) || (o.k === 'string' && q.k !== 'string') || (q.k === 'string' && o.k !== 'string')) continue;
    const line = e.g === 'fence';
    if ((run && line) || (line && (p.g === 'gate' || p.g === 'lamp'))) continue;
    if (run && e.g === 'gate') {
      if (q.k !== 'string' && boxesMeet(boxOf(q, -0.06), { ...boxOf(o), w: e.w - 0.35, d: 0.1 })) return 'That would block the gate';
      continue;
    }
    if (boxesMeet(boxOf(q, -0.03), boxOf(o, -0.03))) return 'Something is already there';
  }
  return '';
}

/* ---------- opening and closing ---------- */
function startPlan(k) {
  if (W.mode !== 'play' || W.race || UI.talking) return;
  UI.close();
  if (!onLand(G.p.x, G.p.z, 26)) return UI.toast('This works on your own land. Ride home first.');
  if (W.ride) {
    if (cartOn(W.ride)) return UI.toast('Unhitch the wagon first');
    dismount();
    if (W.ride) return;
  }
  const p = G.p,
    d = Math.hypot(p.x, p.z),
    t = Math.min(1, (LAND - 6) / Math.max(d, 1)),
    x = p.x * t + Math.sin(cam.yaw) * 4 * (d < LAND - 12 ? 1 : 0),
    z = p.z * t + Math.cos(cam.yaw) * 4 * (d < LAND - 12 ? 1 : 0);
  In.mx = In.my = 0;
  In.sprint = false;
  p.v = 0;
  p.sneak = false;
  W.pr.v = 0;
  W.act = null;
  W.busy = 0;
  W.lasso = null;
  W.ctx = null;
  UI.tricks(false);
  W.mode = 'plan';
  if (!MESH.marker) {
    const g = new Geo(),
      c = [1, 0.97, 0.86];
    for (let i = 0; i < 28; i++) {
      const u = (i / 28) * TAU,
        v = ((i + 1) / 28) * TAU,
        P = (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r];
      faceN(g, P(u, 0.4), P(v, 0.4), P(v, 0.5), P(u, 0.5), [0, 1, 0], c, MAT.GLOW);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU,
        s = Math.sin(a),
        k = Math.cos(a),
        q = (r, o) => [s * r + k * o, 0, k * r - s * o];
      faceN(g, q(0.52, -0.05), q(0.52, 0.05), q(0.74, 0.02), q(0.74, -0.02), [0, 1, 0], c, MAT.GLOW);
    }
    MESH.marker = g.build();
  }
  const L = W.planned || {};
  W.plan = {
    g: L.g || 'fence',
    k: L.k || 'rail',
    v: L.v || {},
    del: 0,
    x,
    z,
    cx: x,
    cz: z,
    sx: x,
    sz: z,
    r: (Math.round(cam.yaw / (TAU / 24)) * TAU) / 24,
    D: L.D || 17,
    sd: 9,
    a: null,
    undo: [],
    list: [],
    cost: {},
    off: keepOff(),
    mouse: null,
    stay: 0,
  };
  if (k && PIECE[k]) {
    W.plan.k = k;
    W.plan.g = PIECE[k].g;
  }
  cam.pitch = 0.82;
  W.camFn = planCam;
  W.clear = [0, -999, 0];
  $('hud').hidden = true;
  $('plan').hidden = false;
  document.body.classList.add('planning');
  $('toasts').textContent = '';
  UI.planUI(true);
  snd('step');
  UI.tip(
    'plan',
    touchy
      ? 'Left thumb moves it, right thumb turns the view, two fingers zoom. Or tap the ground.'
      : 'Move the mouse to aim, click to place, R to turn, drag to look around.',
  );
}
function endPlan() {
  const q = W.plan;
  if (!q) return;
  W.planned = { g: q.g, k: q.k, v: q.v, D: q.D };
  tryPaint(null);
  if (q.gm) dropMesh(q.gm.m);
  W.plan = null;
  W.mode = 'play';
  W.camFn = null;
  W.clear = undefined;
  cam.dd = 9;
  cam.pitch = 0.24;
  $('plan').hidden = true;
  $('hud').hidden = false;
  document.body.classList.remove('planning');
  UI.dirty = 1;
  save();
}
function planCam(dt = 0.016) {
  const q = W.plan,
    tall = SCR.h > SCR.w;
  cam.pitch = clamp(cam.pitch, 0.4, 1.36);
  q.sx = damp(q.sx, q.cx, 9, dt);
  q.sz = damp(q.sz, q.cz, 9, dt);
  q.sd = damp(q.sd, q.D * (tall ? 1.22 : 1), 7, dt);
  const sp = Math.sin(cam.pitch),
    cp = Math.cos(cam.pitch),
    s = Math.sin(cam.yaw),
    c = Math.cos(cam.yaw),
    f = [s * cp, -sp, c * cp],
    up = [s * sp, cp, c * sp],
    D = q.sd;
  cam.fov = tall ? 0.98 : 0.8;
  /* the marker sits a little above the middle, clear of the strip of pieces */
  const k = D * Math.tan(cam.fov / 2) * (tall ? 0.17 : 0.16),
    y = HOME_Y + 0.5;
  cam.eye = [q.sx - f[0] * D - up[0] * k, y - f[1] * D - up[1] * k, q.sz - f[2] * D - up[2] * k];
  cam.eye[1] = Math.max(cam.eye[1], HOME_Y + 1.2);
  cam.tgt = [cam.eye[0] + f[0] * 10, cam.eye[1] + f[1] * 10, cam.eye[2] + f[2] * 10];
  W.fx = [q.sx, HOME_Y + 1, q.sz];
}
/* Touches in the view from above: a thumb on the left moves the piece and one on the right turns the view, two fingers together zoom and turn, and a quick tap sends the piece to that spot */
const TCH = { tap: null, on: 0, two: null };
function planPinch([a, b]) {
  const q = W.plan,
    d = Math.hypot(a[0] - b[0], a[1] - b[1]),
    t = Math.atan2(b[1] - a[1], b[0] - a[0]),
    o = TCH.two;
  if (o && d > 20) {
    q.D = clamp((q.D * o.d) / d, 7, 46);
    cam.yaw -= clamp(angDiff(o.t, t), -0.3, 0.3);
  }
  TCH.two = { d, t };
}
/* the spot on the ground under a place on the screen */
function groundUnder(px, py) {
  if (!W.VP) return null;
  const I = M4.inv(W.VP),
    x = (px / SCR.w) * 2 - 1,
    y = 1 - (py / SCR.h) * 2,
    at = (z) => {
      const w = I[3] * x + I[7] * y + I[11] * z + I[15];
      return [0, 1, 2].map((i) => (I[i] * x + I[4 + i] * y + I[8 + i] * z + I[12 + i]) / w);
    },
    a = at(-1),
    b = at(1),
    t = (HOME_Y - a[1]) / (b[1] - a[1]);
  if (!(t > 0 && t < 1)) return null;
  const X = lerp(a[0], b[0], t),
    Z = lerp(a[2], b[2], t),
    d = Math.hypot(X, Z),
    m = d > LAND - 0.3 ? (LAND - 0.3) / d : 1;
  return [X * m, Z * m];
}
const planTap = (px, py) => {
  const q = W.plan,
    g = q && groundUnder(px, py);
  if (!g) return;
  q.mouse = null;
  q.to = g;
  snd('pick', 0.35);
};

/* ---------- every frame ---------- */
function planStep(dt) {
  const q = W.plan;
  G.p.v = 0;
  const [sx, sy, m] = stick();
  if (m > 0.06) {
    const a = camDir(sx, sy),
      v = q.D * 0.74 * m * m,
      X = q.cx + Math.sin(a) * v * dt,
      Z = q.cz + Math.cos(a) * v * dt,
      d = Math.hypot(X, Z),
      k = d > LAND - 0.3 ? (LAND - 0.3) / d : 1;
    q.cx = X * k;
    q.cz = Z * k;
    if (!q.mouse) {
      q.x = q.cx;
      q.z = q.cz;
    }
    q.to = null;
  }
  if (q.to) {
    q.x = q.cx = damp(q.x, q.to[0], 15, dt);
    q.z = q.cz = damp(q.z, q.to[1], 15, dt);
    if (Math.hypot(q.x - q.to[0], q.z - q.to[1]) < 0.01) q.to = null;
  }
  if (q.mouse) {
    const g = groundUnder(...q.mouse);
    if (g) [q.x, q.z] = g;
  }
  planThink();
  planShow();
}
const planV = (q) => {
  const c = choices(q.k);
  return c ? Math.min(q.v[q.k] || 0, c.length - 1) : 0;
};
/* an end that a new line can join on to */
function joinAt(x, z, k, R0, not) {
  const p = PIECE[k];
  let b = R0,
    r = null;
  const go = (X, Z) => {
    const d = Math.hypot(X - x, Z - z);
    if (d < b && !(not && Math.hypot(X - not[0], Z - not[1]) < 0.3)) {
      b = d;
      r = [X, Z];
    }
  };
  if (p.g === 'fence') {
    for (const j of Y.J) if (j.k !== 'string') go(j.x, j.z);
  } else for (const o of Y.L) if (PIECE[o.k].g === p.g && PIECE[o.k].run) for (const [X, Z] of endsOf(o)) go(X, Z);
  return r;
}
/* the line from where it began to the marker: how many lengths, how long, which way */
function planLine(q, p) {
  const [ax, az] = q.a,
    L = Math.hypot(q.x - ax, q.z - az),
    E = p.run,
    j = joinAt(q.x, q.z, q.k, 1.15, q.a),
    far = j && Math.hypot(j[0] - ax, j[1] - az);
  if (j && far > E * 0.4) {
    const n = clamp(Math.round(far / E), 1, 26);
    return { n, l: far / n, r: Math.atan2(az - j[1], j[0] - ax), end: j, close: 1 };
  }
  let r = Math.atan2(az - q.z, q.x - ax);
  const u = TAU / 24;
  for (const b of [0, q.pr || 0]) {
    const k = b + Math.round((r - b) / u) * u;
    if (Math.abs(angDiff(r, k)) < 0.085) {
      r = k;
      break;
    }
  }
  const n = clamp(Math.round(L / E), 1, 26),
    l = clamp(L / n, E * 0.72, E * 1.3);
  return { n, l, r, end: [ax + Math.cos(r) * n * l, az - Math.sin(r) * n * l], close: 0 };
}
/* the fence a gate would hang in: it lines up with it and sits where the marker is */
function hangIn(q) {
  let b = 1.5,
    r = null;
  for (const o of Y.L)
    if (PIECE[o.k].g === 'fence') {
      const [lx, lz] = within(o, q.x, q.z),
        d = Math.hypot(Math.max(0, Math.abs(lx) - o.l / 2), lz);
      if (d < b) {
        b = d;
        r = {
          x: q.x - Math.sin(o.r) * lz,
          z: q.z - Math.cos(o.r) * lz,
          r: Math.abs(angDiff(o.r, q.r)) > Math.PI / 2 ? o.r + Math.PI : o.r,
          o,
        };
      }
    }
  return r;
}
/* taking a gate's width out of a fence. Returns what goes and what is left in its place */
function cutFence(g) {
  const w = PIECE[g.k].w,
    del = [],
    add = [];
  for (const o of Y.L)
    if (PIECE[o.k].g === 'fence' && Math.abs(Math.sin(o.r - g.r)) < 0.06) {
      const E = endsOf(o).map(([x, z]) => within(g, x, z));
      if (Math.max(Math.abs(E[0][1]), Math.abs(E[1][1])) > 0.22) continue;
      const a = Math.min(E[0][0], E[1][0]),
        b = Math.max(E[0][0], E[1][0]);
      if (a > w - 0.03 || b < 0.03 - w) continue;
      del.push(o);
      for (const [u, v] of [
        [a, -w],
        [w, b],
      ])
        if (v - u > 0.22) {
          const m = (u + v) / 2;
          add.push({ k: o.k, x: g.x + Math.cos(g.r) * m, z: g.z - Math.sin(g.r) * m, r: o.r, l: v - u, v: o.v });
        }
    }
  return { del, add };
}
/* the piece nearest the marker, for taking up. What stands on a path comes before the path */
function pieceAt(x, z) {
  let b = 1.1,
    r = null;
  for (const o of Y.L) {
    const [lx, lz] = within(o, x, z),
      B = boxOf(o),
      d =
        Math.hypot(Math.max(0, Math.abs(lx) - B.w), Math.max(0, Math.abs(lz) - B.d)) +
        (PIECE[o.k].lay ? 0.55 : 0) +
        Math.hypot(lx, lz) * 0.01;
    if (d < b) {
      b = d;
      r = o;
    }
  }
  return r;
}
const lots = (c, n) => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v * n])),
  named = (k, n) => (k === 'bits' ? `${n} bits` : `${n} ${ITEMS[k].n.toLowerCase()}`);
/* work out what would be placed, whether it may be, and what it costs */
function planThink() {
  const q = W.plan,
    p = PIECE[q.k],
    v = planV(q);
  q.hit = null;
  q.why = '';
  q.swap = null;
  q.line = null;
  q.full = 0;
  if (q.del) {
    const i = q.pin;
    if (i && (!Y.L.includes(i.o) || Math.hypot(q.x - i.x, q.z - i.z) > 0.3)) q.pin = null;
    q.hit = q.pin ? q.pin.o : pieceAt(q.x, q.z);
    if (q.hit !== q.sayTo) q.say = '';
    q.list = [];
    q.cost = {};
    q.ok = !!q.hit;
    return;
  }
  const one = costOf(q.k, v),
    can = Math.min(...Object.entries(one).map(([k, n]) => Math.floor((G.inv[k] || 0) / n))),
    lack = () => {
      const [k, n] = Object.entries(one).find(([k, n]) => (G.inv[k] || 0) < n);
      return `Needs ${named(k, n)}. You have ${G.inv[k] || 0}`;
    };
  q.can = can;
  if (p.run && !q.a) {
    q.snap = joinAt(q.x, q.z, q.k, 1.15);
    q.list = [];
    q.cost = one;
    q.ok = can > 0;
    if (!q.ok) q.why = lack();
    return;
  }
  if (p.run) {
    const L = planLine(q, p),
      n = Math.min(L.n, Math.max(1, can));
    q.line = L;
    if (n < L.n) {
      L.full = L.n;
      L.n = n;
      L.close = 0;
      L.end = [q.a[0] + Math.cos(L.r) * n * L.l, q.a[1] - Math.sin(L.r) * n * L.l];
      q.full = L.full;
    }
    q.list = Array.from({ length: n }, (_, i) => ({
      k: q.k,
      x: q.a[0] + Math.cos(L.r) * (i + 0.5) * L.l,
      z: q.a[1] - Math.sin(L.r) * (i + 0.5) * L.l,
      r: L.r,
      l: L.l,
      v,
    }));
    q.cost = lots(one, n);
  } else {
    let c = { k: q.k, x: q.x, z: q.z, r: q.r, l: 0, v };
    q.held = 0;
    if (p.g === 'gate') {
      const h = hangIn(q);
      if (h) {
        c = { ...c, x: h.x, z: h.z, r: h.r };
        q.swap = cutFence(c);
        q.held = 1;
      }
    }
    q.list = [c];
    q.cost = one;
    const s = q.swap,
      n = s ? s.del.length - s.add.length : 0;
    if (n > 0) {
      q.cost = { ...one };
      for (const [k, m] of Object.entries(costOf(s.del[0].k))) q.cost[k] = (q.cost[k] || 0) - m * n;
    }
  }
  if (can < 1) q.why = lack();
  else if (Y.L.length + q.list.length > YCAP) q.why = 'Your land is full. Take something up first';
  else for (const c of q.list) if ((q.why = whyNot(c, q.off, q.swap && q.swap.del))) break;
  q.ok = !q.why;
  if (q.ok && q.full) q.note = `Enough for ${q.line.n} of ${q.full}`;
  else q.note = '';
}
/* the outline of it, drawn where it would go */
function planShow() {
  const q = W.plan,
    p = PIECE[q.k];
  let list,
    x,
    z,
    r,
    o = {},
    key,
    bad = !q.ok,
    sx = 1;
  if (q.del) {
    const h = q.hit;
    if (h) {
      const e = PIECE[h.k];
      list = e.lay && e.lay < 4 ? [] : [{ ...h, x: 0, z: 0, r: 0 }];
      if (!list.length) o.pegs = [h.l, e.w];
      [x, z, r] = [h.x, h.z, h.r];
      if (o.pegs) {
        x -= (Math.cos(r) * h.l) / 2;
        z += (Math.sin(r) * h.l) / 2;
      }
      key = ['del', h.k, h.x, h.z, h.l].join();
      bad = 1;
    }
  } else if (p.run) {
    const L = q.line;
    list = [];
    if (L) {
      if (p.lay && p.lay < 4) o.pegs = [L.n * p.run, p.w];
      else o.run = L.n;
      [x, z] = q.a;
      r = L.r;
      sx = L.l / p.run;
      key = ['run', q.k, L.n, planV(q)].join();
    } else {
      if (p.lay) o.pegs = [p.run, p.w];
      else o.run = 1;
      [x, z] = q.snap || [q.x, q.z];
      r = q.r;
      key = ['run', q.k, 1, planV(q)].join();
    }
  } else {
    const c = q.list[0];
    list = [{ ...c, x: 0, z: 0, r: 0 }];
    x = c.x;
    z = c.z;
    r = c.r;
    key = ['one', q.k, c.v].join();
  }
  const sel = q.del;
  if (!key) {
    q.ghost = null;
  } else {
    if (!q.gm || q.gm.key !== key) {
      if (q.gm) dropMesh(q.gm.m);
      q.gm = { key, m: o.run ? runMesh(q.k, planV(q), o.run) : pieceMesh(list, 0, 0, o) };
    }
    q.ghost = { m: q.gm.m, x, y: HOME_Y + 0.01, z, rot: r, bad, sel, sx };
  }
  tryPaint(q.ok && !q.del ? q.list : null, [q.x, q.z]);
}

/* ---------- doing it ---------- */
const dustAt = (L, n) => {
  for (const c of L.slice(0, 14)) puff(c.x, HOME_Y + 0.1, c.z, n, 0.45, [0.86, 0.78, 0.62]);
};
function planGo() {
  const q = W.plan;
  if (!q) return;
  planThink();
  const p = PIECE[q.k],
    nope = () => {
      snd('refuse');
      UI.planNo();
    };
  if (q.del) return q.hit ? planLift(q.hit) : nope();
  if (p.run && !q.a) {
    if (!q.ok) return nope();
    q.a = q.snap || [q.x, q.z];
    q.pr = q.r;
    q.first = q.a;
    snd('set', 0.7);
    UI.planDirty();
    return;
  }
  if (!q.ok) return nope();
  const add = q.list.map((c) => ({ ...c })),
    del = q.swap ? q.swap.del : [];
  if (q.swap) add.push(...q.swap.add);
  pay(q.cost);
  Y.L = Y.L.filter((o) => !del.includes(o));
  Y.L.push(...add);
  G.yard = packYard();
  yardFacts([...add, ...del]);
  q.undo.push({ add, del, cost: q.cost });
  if (q.undo.length > 40) q.undo.shift();
  snd(p.lay ? 'lay' : p.g === 'fence' || p.g === 'gate' || p.g === 'jump' ? 'build' : 'set');
  dustAt(add, p.lay ? 2 : 4);
  ev('yard:' + p.g, q.list.length);
  if (p.g === 'jump' && q.v[q.k] === undefined) q.v[q.k] = 0;
  if (p.run) {
    const L = q.line;
    q.pr = L.r;
    if (L.close) {
      q.a = null;
      snd('coin');
    } else {
      q.a = L.end;
      if (!q.mouse) {
        q.x = q.cx = q.a[0] + Math.cos(L.r) * p.run * 0.9;
        q.z = q.cz = q.a[1] - Math.sin(L.r) * p.run * 0.9;
        const d = Math.hypot(q.x, q.z);
        if (d > LAND - 0.4) {
          q.x = q.cx = (q.x * (LAND - 0.4)) / d;
          q.z = q.cz = (q.z * (LAND - 0.4)) / d;
        }
      }
    }
  }
  save();
  UI.dirty = 1;
  UI.planDirty();
}
const back = (c) => {
  for (const [k, n] of Object.entries(c))
    if (k === 'bits') G.bits += n;
    else G.inv[k] = (G.inv[k] || 0) + n;
};
/* takes one piece up and hands back what it cost. A length cut short to fit a gate gives back what a whole one does */
function planLift(o) {
  const q = W.plan,
    c = costOf(o.k, o.v);
  Y.L = Y.L.filter((x) => x !== o);
  G.yard = packYard();
  yardFacts([o]);
  back(c);
  q.undo.push({ add: [], del: [o], cost: lots(c, -1) });
  snd('lift');
  dustAt([o], 5);
  save();
  UI.planDirty();
}
function planUndo() {
  const q = W.plan,
    u = q && q.undo.pop();
  if (!u) return;
  if (q.a) {
    q.a = null;
  }
  Y.L = Y.L.filter((o) => !u.add.includes(o));
  Y.L.push(...u.del);
  G.yard = packYard();
  yardFacts([...u.add, ...u.del]);
  back(u.cost);
  snd('lift');
  save();
  UI.planDirty();
}
/* Turning a piece where it stands. One that is joined to others at one end swings round that end, and a gate that hangs in a fence can only face the other way */
const tipsOf = (o) => {
  const p = PIECE[o.k],
    c = Math.cos(o.r) * p.w,
    s = Math.sin(o.r) * p.w;
  return p.run
    ? endsOf(o)
    : p.g === 'gate'
      ? [
          [o.x - c, o.z + s],
          [o.x + c, o.z - s],
        ]
      : [];
};
const kin = (k) => (k === 'string' ? k : PIECE[k].g === 'gate' ? 'fence' : PIECE[k].g);
function planSpin(d = 1) {
  const q = W.plan,
    o = q.hit,
    no = (why) => {
      q.say = why;
      q.sayTo = o;
      snd('refuse');
      UI.planDirty();
      UI.planNo();
    };
  if (!o) return no('');
  const p = PIECE[o.k],
    T = tipsOf(o).filter(([x, z]) =>
      Y.L.some((b) => b !== o && kin(b.k) === kin(o.k) && tipsOf(b).some(([X, Z]) => Math.hypot(X - x, Z - z) < 0.32)),
    );
  if (T.length > 1 && p.run) return no('It is joined at both ends');
  const [hx, hz] = T.length === 1 ? T[0] : [o.x, o.z];
  let c = null,
    why = '';
  for (let i = 1; i < 24 && !c; i++) {
    const a = T.length > 1 ? Math.PI : (-d * i * TAU) / 24,
      s = Math.sin(a),
      k = Math.cos(a),
      x = o.x - hx,
      z = o.z - hz,
      n = { k: o.k, x: hx + k * x + s * z, z: hz - s * x + k * z, r: (o.r + a) % TAU, l: o.l, v: o.v },
      w = whyNot(n, q.off, [o]);
    if (!w) c = n;
    else {
      why = why || w;
      if (T.length > 1) break;
    }
  }
  if (!c) return no(why);
  Y.L = Y.L.filter((b) => b !== o);
  Y.L.push(c);
  G.yard = packYard();
  yardFacts([o, c]);
  q.pin = { o: c, x: q.to ? q.to[0] : q.x, z: q.to ? q.to[1] : q.z };
  q.say = '';
  const u = q.undo[q.undo.length - 1];
  if (u && u.spin && u.add[0] === o) u.add = [c];
  else q.undo.push({ add: [c], del: [o], cost: {}, spin: 1 });
  if (q.undo.length > 40) q.undo.shift();
  snd('set', 0.6);
  dustAt([c], 3);
  save();
  UI.planDirty();
}
function planTurn(d = 1) {
  const q = W.plan;
  if (!q) return;
  if (q.del) return planSpin(d);
  if (q.a) {
    q.a = null;
    snd('step');
  } else {
    q.r = (q.r - (d * TAU) / 24) % TAU;
    snd('step', 0.6);
  }
  UI.planDirty();
}
function planTint() {
  const q = W.plan,
    c = choices(q.k);
  if (!c) return;
  q.v[q.k] = (planV(q) + 1) % c.length;
  snd('step', 0.6);
  UI.planDirty(true);
}
function planDel() {
  const q = W.plan;
  if (!q) return;
  q.del = q.del ? 0 : 1;
  q.a = q.pin = null;
  q.say = '';
  snd('step', 0.6);
  UI.planDirty();
  if (q.del) UI.tip('edit', 'Pick a piece you have placed. Then turn it where it stands, or take it up.');
}
function planPick(k) {
  const q = W.plan;
  q.del = 0;
  q.k = k;
  q.g = PIECE[k].g;
  q.a = null;
  snd('step', 0.6);
  UI.planDirty();
}
/* a building that has grown takes the ground it needs. What stood there comes back to you */
function makeWay(id) {
  const [w, d, ox, oz] = footOf(id, G.b[id]),
    b = BUILD[id],
    s = Math.sin(b.rot),
    c = Math.cos(b.rot),
    B = { x: b.pos[0] + c * ox + s * oz, z: b.pos[1] - s * ox + c * oz, r: b.rot, w, d },
    [rx, rz] = b.pos,
    L = Y.L.filter((q) =>
      id === 'ring'
        ? [...cornersOf(boxOf(q)), [q.x, q.z]].some(([x, z]) => {
            const e = Math.hypot(x - rx, z - rz);
            return e > 6.3 && e < 16 && !PIECE[q.k].lay;
          })
        : boxesMeet(boxOf(q), PIECE[q.k].lay ? { ...B, w: w - 0.9, d: d - 0.9 } : B),
    );
  if (!L.length) return;
  Y.L = Y.L.filter((q) => !L.includes(q));
  for (const q of L) back(costOf(q.k, q.v));
  G.yard = packYard();
  yardFacts(L);
  UI.toast(`${L.length} piece${L.length > 1 ? 's' : ''} stood in the way. You have the materials back`);
}

/* ---------- the strip of pieces ---------- */
/* a painted path has no shape of its own, so its picture is worked out dot by dot, the way the ground is */
function pathPic(k, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d'),
    im = x.createImageData(w, h),
    fr = (v) => v - Math.floor(v),
    hs = (a, b) => {
      const p = fr(a * 0.1031),
        q = fr(b * 0.103),
        r = fr(a * 0.0973),
        d = p * (q + 33.33) + q * (r + 33.33) + r * (p + 33.33);
      return [fr((p + q + 2 * d) * (r + d)), fr((p + r + 2 * d) * (q + d))];
    };
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = ((i - w / 2) / w) * 5.4,
        v = ((j - h / 2) / h) * 5.2,
        a = -0.42,
        X = Math.cos(a) * u - Math.sin(a) * v,
        Z = Math.sin(a) * u + Math.cos(a) * v,
        n = noise2(X * 1.3 + 4, Z * 1.3),
        in_ = 1.25 - Math.abs(Z) + n * 0.1,
        o = (j * w + i) * 4;
      let C1 = [0.49 + n * 0.05, 0.67 + n * 0.06, 0.3];
      if (in_ > 0) {
        if (k === 'brick') {
          const px = X * 4.2,
            pz = Z * 2.1 + (Math.floor(X * 4.2) & 1) * 0.5,
            H = hs(Math.floor(px) + 30, Math.floor(pz) + 30),
            m = Math.min(Math.min(fr(px), 1 - fr(px)) * 0.62, Math.min(fr(pz), 1 - fr(pz)) * 1.25);
          C1 = m < 0.045 ? [0.62, 0.55, 0.45] : mix3([0.7, 0.37, 0.27], [0.82, 0.5, 0.35], H[0]).map((t) => t * (0.88 + 0.22 * H[1]));
        } else {
          const s = k === 'cobble' ? 2.3 : 6.5,
            px = X * s + 40,
            pz = Z * s + 40,
            gx = Math.floor(px),
            gz = Math.floor(pz);
          let d1 = 9,
            d2 = 9,
            id = [0, 0];
          for (let b = -1; b < 2; b++)
            for (let e = -1; e < 2; e++) {
              const H = hs(gx + e, gz + b),
                dx = gx + e + 0.5 + (H[0] - 0.5) * 0.72 - px,
                dz = gz + b + 0.5 + (H[1] - 0.5) * 0.72 - pz,
                d = Math.hypot(dx, dz);
              if (d < d1) {
                d2 = d1;
                d1 = d;
                id = [gx + e, gz + b];
              } else if (d < d2) d2 = d;
            }
          const H = hs(id[0] + 7, id[1] + 7);
          C1 =
            k === 'cobble'
              ? d2 - d1 < 0.1
                ? [0.42, 0.42, 0.33]
                : mix3([0.6, 0.585, 0.55], [0.735, 0.7, 0.63], H[0]).map((t) => t * (0.92 + 0.2 * H[1]))
              : mix3([0.745, 0.67, 0.54], [0.86, 0.8, 0.68], H[0]).map((t) => t * (1 - 0.14 * sstep(0.36, 0.62, d1)));
        }
        if (in_ < 0.09) C1 = C1.map((t) => t * 0.84);
      }
      for (let e = 0; e < 3; e++) im.data[o + e] = clamp(C1[e], 0, 1) * 255;
      im.data[o + 3] = 255;
    }
  x.putImageData(im, 0, 0);
  return c;
}
/* how to frame each piece: how far off, how high, and how many lengths */
const FRAME = {
  rail: [2.4, 0.55, 2],
  board: [2.4, 0.6, 2],
  picket: [2.0, 0.45, 2],
  drywall: [2.0, 0.45, 2],
  hedge: [2.0, 0.55, 2],
  gate: [2.2, 0.7],
  pair: [2.4, 0.75],
  arch: [3.6, 2.4],
  rose: [2.6, 1.7],
  step: [1.5, 0, 1],
  walk: [1.7, 0, 1],
  lamp: [1.45, 1.35],
  crook: [1.45, 1.35],
  toro: [1.05, 0.75],
  string: [2.9, 2.5, 1],
  bed: [1.7, 0.2],
  round: [1.45, 0.2],
  tub: [0.92, 0.35],
  barrow: [1.25, 0.4],
  cross: [2.3, 0.5],
  upright: [2.3, 0.6],
  oxer: [2.4, 0.55],
  blocks: [2.3, 0.6],
  logs: [2.0, 0.35],
  bales: [2.3, 0.5],
};
function piecePic(k, v = 0) {
  const key = 'y' + k + v;
  if (!thumbs.has(key)) {
    const p = PIECE[k],
      W1 = 176,
      H1 = 118;
    if (p.lay && p.lay < 4) thumbs.set(key, pathPic(k, W1, H1).toDataURL());
    else {
      const [rad, up, n = 0] = FRAME[k],
        L = p.run
          ? Array.from({ length: n }, (_, i) => ({ k, x: (i - (n - 1) / 2) * p.run, z: 0, r: 0, l: p.run, v }))
          : [{ k, x: 0, z: 0, r: 0, l: 0, v }],
        m = pieceMesh(
          L,
          0,
          0,
          p.run && POSTS[k]
            ? { posts: Array.from({ length: n + 1 }, (_, i) => ({ k, x: (i - n / 2) * p.run, z: 0, r: 0, n: i && i < n ? 2 : 1 })) }
            : {},
        );
      thumbs.set(key, propShot(m, W1, H1, rad, up).toDataURL());
      dropMesh(m);
    }
  }
  return thumbs.get(key);
}
