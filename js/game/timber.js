'use strict';
/* timber.js — trees that come down: the bite of the axe, the fall, the trunk on the ground, the logs it is split into, boulders that break up, and growing back. */

/* What you cut, pick or break comes back when you are this many metres off and not looking. Beyond gone it may come back in plain view, because nobody could see it happen */
const REGROW = { far: 150, gone: 420 };
Object.assign(W, { fell: [], logs: [], bite: null });

/* strokes to bring it down, and the wood that is in it. P: the kind of tree, s: how big this one grew */
const strokesOf = (P, s) => clamp(Math.round(2.2 + P.r * s * 2.6), 3, 5),
  woodOf = (P, s) => {
    const I = P.near.tim;
    return clamp(Math.round(1.6 + (5.2 * Math.max(I.r, I.rim * 0.6) + 0.16 * I.tall) * s), 3, 10);
  };
/* a trunk rests on the ground, or floats */
const lieAt = (x, z) => Math.max(hAt(x, z), -0.16);
/* how thick a trunk is d metres along from the cut */
function thick(q, d) {
  const T = q.I.taper,
    y = CUT + d / q.s;
  let k = 1;
  while (k < T.length - 1 && T[k][0] < y) k++;
  const a = T[k - 1],
    b = T[k];
  return Math.max(0.07, lerp(a[1], b[1], clamp((y - a[0]) / (b[0] - a[0]), 0, 1))) * q.s;
}
/* the colour its leaves have today, as leafTint in render.js paints them */
function leafTone(t, c, x, z) {
  const S = W.wx.sea || [0, 1, 0, 0],
    g = clamp((c[1] - Math.max(c[2], c[0] - 0.12)) * 3, 0, 1) * (PROPS[t].fall || 0),
    v = (x * 0.7 + z * 0.9) * 7.13,
    h = v - Math.floor(v);
  let q = mix3(c, h < 0.34 ? [0.93, 0.56, 0.18] : h < 0.62 ? [0.84, 0.33, 0.18] : h < 0.86 ? [0.95, 0.74, 0.26] : c, S[2] * g);
  if (h > 0.7) q = mix3(q, [0.97, 0.74, 0.78], S[0] * g);
  return mix3(q, [0.62, 0.46, 0.3], S[3] * g * 0.85);
}
const CHIP = [0.94, 0.79, 0.55];

/* ---------- cutting it through ---------- */
function chop(t, k, x, y, z) {
  const P = PROPS[t],
    o = k * 8,
    s = P.d[o + 4],
    n = strokesOf(P, s),
    h = y + CUT * s,
    c = leafTone(t, [P.d[o + 5], P.d[o + 6], P.d[o + 7]], x, z);
  busy('axe', () => fellTree(t, k, x, y, z), {
    n,
    h: h - G.p.y,
    at: [x, z, P.r * s + 0.72],
    hit: (i) => {
      shiver(t, k);
      leaves(lerp(x, G.p.x, 0.3), h + 0.1, lerp(z, G.p.z, 0.3), CHIP, 5);
      if (t !== PT.DEAD) leaves(x, y + 3.6 * s, z, c, 7);
      W.bite = { x, y: h, z, rot: Math.atan2(G.p.x - x, G.p.z - z), s: P.near.tim.rim * s, k: clamp(Math.round((i / n) * 5) - 1, 0, 4) };
    },
  });
}
/* Which way it comes down: away from whoever cut it, unless there is a clearer line a little to one side. Nothing comes down on a horse, a person or a wall if that can be helped */
function fallWay(q) {
  const { x, z } = q,
    L = Math.min(q.tall, 12),
    a0 = Math.atan2(x - G.p.x, z - G.p.z),
    O = [];
  nearProps(x, z, L + 3, SOLID, (t, k, X, Y, Z, s, d) => {
    if (d > 0.3) O.push([X, Z, PROPS[t].r * s + q.rc + 0.25, PROPS[t].wood ? 1 : 0.5]);
  });
  for (const h of W.horses) O.push([h.x, h.z, 1.9, h.wild ? 1.5 : 4]);
  for (const n of W.people) if (n.npc) O.push([n.x, n.z, 2, 6]);
  for (const w of W.walls) O.push([w.x, w.z, Math.max(w.w, w.d) + 1, 5]);
  if (W.cart) O.push([W.cart.x, W.cart.z, 2.4, 3]);
  let best = a0,
    bs = 1e9;
  const g0 = lieAt(x, z);
  for (let i = 0; i < 13; i++) {
    const off = ((i + 1) >> 1) * (i & 1 ? 1 : -1) * 0.17,
      a = a0 + off,
      fx = Math.sin(a),
      fz = Math.cos(a),
      up = (lieAt(x + fx * L * 0.7, z + fz * L * 0.7) - g0) / (L * 0.7);
    let c = Math.abs(off) * 1.1 + Math.max(0, up - 0.25) * 4;
    for (const [X, Z, R_, w] of O) {
      const dx = X - x,
        dz = Z - z,
        f = dx * fx + dz * fz,
        l = Math.abs(dx * fz - dz * fx);
      if (f > 0.5 && f < L + 1 && l < R_) c += w * (1 - (l / R_) * 0.5);
    }
    if (c < bs) {
      bs = c;
      best = a;
    }
  }
  return best;
}
/* Where it will lie. The end slides off the stump, and the rest tips on until something along it meets the ground */
function restOf(q) {
  const { fx, fz, x, z } = q,
    d0 = q.foot + 0.16,
    g = (d) => lieAt(x + fx * d, z + fz * d),
    b = g(d0) + q.rc * 0.94;
  let up = -0.7;
  for (let d = 1; d <= Math.max(q.L, 1.4); d += 0.5) up = Math.max(up, Math.atan2(g(d0 + d) + thick(q, d) * 0.9 - b, d));
  up = Math.min(up, 1);
  const te = Math.PI / 2 - up,
    pr = q.rc * 0.8;
  Object.assign(q, {
    te,
    pr,
    up,
    bx: x + fx * d0,
    bz: z + fz * d0,
    by: b,
    sl: [d0 - pr + pr * Math.cos(te), b - q.y - q.h - pr * Math.sin(te)],
  });
}
function fellTree(t, k, x, y, z) {
  const P = PROPS[t],
    o = k * 8,
    s = P.d[o + 4],
    I = P.near.tim;
  if (W.shk && W.shk.P === P.d && W.shk.o === o) {
    P.d[o] = W.shk.x;
    P.d[o + 2] = W.shk.z;
    W.shk = null;
  }
  const q = {
    id: t * 1e5 + k,
    t,
    P,
    I,
    M: P.loose || (P.loose = single(P.near)),
    x,
    y,
    z,
    s,
    rot: P.d[o + 3],
    tint: [P.d[o + 5], P.d[o + 6], P.d[o + 7]],
    h: CUT * s,
    rc: I.r * s,
    foot: I.rim * s,
    L: (I.len - CUT) * s,
    tall: I.tall * s,
    wood: woodOf(P, s),
    th: 0.015,
    om: 0.22,
    st: 'fall',
    hits: 0,
    shed: 0,
  };
  const a = fallWay(q);
  q.fx = Math.sin(a);
  q.fz = Math.cos(a);
  restOf(q);
  harvest(t, k, 500);
  W.fell.push(q);
  W.bite = null;
  if (Math.random() < 0.2) give('seed', 2);
  snd('timber', clamp(0.55 + q.tall * 0.05, 0.7, 1.3), 1.15 + q.tall * 0.075);
  leaves(lerp(x, G.p.x, 0.3), y + q.h, lerp(z, G.p.z, 0.3), CHIP, 8);
  if (t !== PT.DEAD) {
    leaves(x, y + q.tall * 0.6, z, leafTone(t, q.tint, x, z), 12);
    if (Math.random() < 0.4) flushBirds(x, z, y + q.tall * 0.65);
  }
  for (const c of W.fauna)
    if (c.tr && Math.hypot(c.tr[0] - x, c.tr[1] - z) < 0.6) {
      c.tr = 0;
      c.st = 'flee';
      c.T = 2;
      c.tilt = 0;
    }
}

/* ---------- coming down ---------- */
/* a tree hitting the ground is heard by everything around */
function alarm(x, z, R_) {
  for (const e of W.horses) {
    const d = Math.hypot(e.x - x, e.z - z);
    if (e === W.ride || d > R_ * 1.7) continue;
    if (e.wild) e.aw = d < R_ ? 1.5 : Math.max(e.aw, 0.6);
    else if (d < R_ * 0.5) shy(e, x, z, 0.4);
  }
  for (const o of W.fauna)
    if (!/flee|climb|dive|ball/.test(o.st) && Math.hypot(o.x - x, o.z - z) < R_) {
      if (FAUNA[o.k].as === 'hedgehog' || o.k === 'hedgehog') {
        o.st = 'ball';
        o.T = 2;
      } else Object.assign(o, { st: 'flee', T: 2.4 + Math.random() * 2.4, leap: 0, jy: 0, ba: Math.atan2(o.x - x, o.z - z) + R1() * 0.6 });
    }
}
function crash(q) {
  const { fx, fz } = q,
    p = G.p,
    big = clamp(q.tall / 8, 0.5, 2),
    mx = q.bx + fx * q.L * 0.5,
    mz = q.bz + fz * q.L * 0.5,
    d = Math.hypot(mx - p.x, mz - p.z),
    c = leafTone(q.t, q.tint, q.x, q.z),
    bare = W.wx.sea && W.wx.sea[3] * (q.P.fall || 0) > 0.5,
    n = q.t === PT.DEAD || q.t === PT.JOSHUA ? 0 : Math.round((R.lod < 0.8 ? 26 : 46) * (bare ? 0.3 : 1));
  snd('crash', clamp(0.5 + big * 0.35, 0.6, 1.15) * clamp(1.3 - d / 70, 0, 1));
  cam.shake = Math.max(cam.shake, 0.24 * Math.min(big, 1.4) * clamp(1.2 - d / 34, 0, 1));
  for (let i = 0; i < 8; i++) {
    const u = ((i + 0.5) / 8) * q.L,
      X = q.bx + fx * u,
      Z = q.bz + fz * u;
    puff(X + R1(), lieAt(X, Z), Z + R1(), 3, 0.46);
    if (i === 6 && hAt(X, Z) < -0.2) snd('splash', 1.2);
  }
  for (let i = 0; i < n; i++) {
    const u = lerp(0.25, 1.05, Math.random()) * (q.tall - q.h),
      w = R1() * q.I.wide * q.s * 1.7,
      X = q.bx + fx * u + fz * w,
      Z = q.bz + fz * u - fx * w,
      k = 0.82 + Math.random() * 0.34;
    part(
      X,
      lieAt(X, Z) + 0.2 + Math.random() * 1.7,
      Z,
      R1() * 3.4 + fx * 1.4,
      0.8 + Math.random() * 2.6,
      R1() * 3.4 + fz * 1.4,
      0.07 + Math.random() * 0.09,
      c.map((v) => v * k),
      1.4 + Math.random() * 1.5,
      1,
      2.1,
    );
  }
  /* the trees it brushes past shake too */
  nearProps(mx, mz, q.L * 0.5 + 2, STEER, (t, k, X, Y, Z, s) => {
    const dx = X - q.bx,
      dz = Z - q.bz,
      f = dx * fx + dz * fz;
    if (PROPS[t].wood && f > 0 && f < q.tall && Math.abs(dx * fz - dz * fx) < q.I.wide * q.s * 0.7)
      leaves(X, Y + 3.4 * s, Z, leafTone(t, [PROPS[t].d[k * 8 + 5], PROPS[t].d[k * 8 + 6], PROPS[t].d[k * 8 + 7]], X, Z), 5);
  });
  alarm(mx, mz, 26);
  UI.tip('fell', 'Now split the trunk for its wood. Thick trees give the most, and they all grow back once you are well away.');
}

/* ---------- splitting the trunk ---------- */
/* u: how far along you are. You step up beside the trunk, on whichever side you are, clear of the stump */
function splitTrunk(q, u) {
  u = clamp(u, Math.min(0.85, q.L * 0.7), Math.max(0.4, q.L - 0.25));
  const X = q.bx + q.fx * u,
    Z = q.bz + q.fz * u,
    r = thick(q, u),
    y = lieAt(X, Z),
    n = q.wood < 5 ? 2 : q.wood < 8 ? 3 : 4,
    side = ((G.p.x - q.bx) * q.fz - (G.p.z - q.bz) * q.fx < 0 ? -1 : 1) * (r + 0.74);
  busy(
    'log',
    () => {
      q.st = 'gone';
      const c = clamp(q.wood + 1, 4, 9),
        at = [];
      for (let i = 0; i < c; i++) {
        const d = ((i + 0.5) / c) * q.L;
        at.push([q.bx + q.fx * d, q.by + Math.tan(q.up) * d, q.bz + q.fz * d]);
      }
      tumble(at, thick(q, q.L * 0.35), Math.atan2(-q.fz, q.fx), q.I.col);
      give('wood', q.wood * hauls());
      snd('crack');
      snd('rails', 0.5);
      for (const [x, , z] of at) leaves(x, lieAt(x, z) + 0.4, z, C.bark, 3);
    },
    {
      n,
      at: [X, Z],
      stand: [X + q.fz * side, Z - q.fx * side],
      hit: () => leaves(lerp(X, G.p.x, 0.25), y + r * 1.4, lerp(Z, G.p.z, 0.25), CHIP, 7),
    },
  );
}
/* logs, or lumps of stone, hop up where they lay, then come to you, or into the wagon when it stands close. at: where, r: how thick, rot: the way they lay */
function tumble(at, r, rot, col, m = MESH.billet) {
  at.forEach(([x, y, z], i) =>
    W.logs.push({
      m,
      x,
      y: y + 0.1,
      z,
      vx: R1() * 2.2,
      vy: 2.0 + Math.random() * 1.7,
      vz: R1() * 2.2,
      rot: rot + R1() * 0.5,
      a: Math.random() * TAU,
      th: 0,
      om: R1() * 7,
      t: 0,
      T: 0.55 + i * 0.065,
      s: clamp(r / 0.16, 0.75, 1.75),
      k: 1,
      col,
      n: i,
    }),
  );
}
/* stone: n lumps from a rock this big, in its own colour */
const lumps = (x, y, z, R_, n, c) =>
  tumble(
    Array.from({ length: n }, (_, i) => {
      const a = i * 2.4 + Math.random(),
        q = R_ * (0.25 + 0.6 * Math.random());
      return [x + Math.cos(a) * q, y + 0.3 + Math.random() * R_ * 0.5, z + Math.sin(a) * q];
    }),
    0.16 * clamp(0.7 + R_ * 0.4, 0.8, 1.6),
    0,
    c,
    MESH.lump,
  );
/* strokes to break a boulder, and the stone in it */
const hewsOf = (s) => clamp(Math.round(2.6 + 1.4 * s), 3, 6),
  stoneOf = (s) => clamp(Math.round(3.5 + 3 * s), 5, 10);
function breakBoulder(t, k, x, y, z) {
  const P = PROPS[t],
    o = k * 8,
    s = P.d[o + 4],
    c = [P.d[o + 5], P.d[o + 6], P.d[o + 7]],
    col = c.map((v) => v * 0.72),
    R_ = P.r * s,
    n = hewsOf(s);
  busy(
    'pick',
    () => {
      give('stone', stoneOf(s) * hauls());
      harvest(t, k, 900);
      snd('crack');
      snd('land', 0.9);
      cam.shake = Math.max(cam.shake, 0.14);
      puff(x, y + 0.3, z, 12, 0.5, col);
      leaves(x, y + 0.8, z, col, 12);
      lumps(x, y, z, R_, 6, c);
    },
    {
      n,
      at: [x, z, R_ + 0.55],
      hit: () => {
        const f = [lerp(x, G.p.x, 0.72), lerp(z, G.p.z, 0.72)];
        sparks(f[0], y + 0.8, f[1]);
        leaves(f[0], y + 0.7, f[1], col, 6);
      },
    },
  );
}
/* the trunk within reach, and the place along it that is nearest */
function trunkCtx(add) {
  const p = G.p;
  nearProps(p.x, p.z, 6.4, [PT.BOULDER], (t, k, x, y, z, s, d) => {
    const m = d - PROPS[t].r * s;
    if (m < 1.5)
      add(m + 1.2, 'Break', () => breakBoulder(t, k, x, y, z), lerp(x, p.x, 0.35), y + Math.min(1.5 * s, 2.3), lerp(z, p.z, 0.35));
  });
  for (const q of W.fell)
    if (q.st === 'lie') {
      const u = clamp((p.x - q.bx) * q.fx + (p.z - q.bz) * q.fz, 0.3, Math.max(0.4, q.L - 0.25)),
        X = q.bx + q.fx * u,
        Z = q.bz + q.fz * u,
        r = thick(q, u),
        d = Math.hypot(p.x - X, p.z - Z) - r;
      if (d < 2.2 + q.foot * 0.7) add(d * 0.6 + 0.5, 'Split', () => splitTrunk(q, u), X, q.by + Math.tan(q.up) * u + r + 0.5, Z);
    }
}

/* ---------- once a tick ---------- */
function timberStep(dt) {
  if (W.bite && (!W.act || W.act.k !== 'axe')) W.bite = null;
  for (const q of W.fell) {
    if (q.st === 'fall') {
      q.om += (23.5 / Math.max(4, q.tall * 0.9)) * Math.sin(Math.max(q.th, 0.05)) * dt;
      q.th += q.om * dt;
      if (q.th >= q.te) {
        const v = q.om;
        q.th = q.te;
        if (!q.hits++) crash(q);
        q.om = v * -0.16;
        if (v < 0.55 || q.hits > 3) {
          q.om = 0;
          q.st = 'lie';
        }
      }
    }
    if (q.hits && q.shed < 1) q.shed = Math.min(1, q.shed + dt * 1.2);
  }
  if (!W.logs.length) return;
  const p = G.p,
    w = W.cart && !W.ride && Math.hypot(W.cart.x - p.x, W.cart.z - p.z) < 14 ? W.cart : null,
    to = w ? [w.x, w.y + 1.15, w.z] : [p.x, p.y + 1.1, p.z];
  for (const l of W.logs) {
    l.t += dt;
    if (l.t < l.T) {
      l.vy -= 13 * dt;
      l.x += l.vx * dt;
      l.y += l.vy * dt;
      l.z += l.vz * dt;
      l.th += l.om * dt;
      const g = lieAt(l.x, l.z) + 0.15 * l.s;
      if (l.y < g) {
        l.y = g;
        l.vy = l.vy < -1 ? l.vy * -0.35 : 0;
        l.vx *= 0.6;
        l.vz *= 0.6;
        l.om *= 0.4;
      }
      l.p = [l.x, l.y, l.z];
    } else {
      const k = Math.min(1, (l.t - l.T) / 0.32),
        e = k * k;
      l.x = lerp(l.p[0], to[0], e);
      l.y = lerp(l.p[1], to[1], e) + Math.sin(k * Math.PI) * 0.45;
      l.z = lerp(l.p[2], to[2], e);
      l.k = 1 - 0.7 * e;
      if (k >= 1) {
        l.done = 1;
        if (l.n % 2 === 0) snd('set', 0.22);
      }
    }
  }
  W.logs = W.logs.filter((l) => !l.done);
}
/* everything here that has to be drawn */
function timberItems(I) {
  const p = G.p,
    b = W.bite;
  if (b) I.push({ m: MESH.bite[b.k], x: b.x, y: b.y, z: b.z, rot: b.rot, s: b.s });
  for (const q of W.fell) {
    const d = Math.hypot(q.x - p.x, q.z - p.z),
      at = { x: q.x, y: q.y, z: q.z, rot: q.rot, s: q.s, sh: 1 };
    if (d > 260) continue;
    if (d < 140) I.push({ ...at, m: q.P.near.stump });
    if (q.st === 'gone') continue;
    const e = sstep(0.6, 1, q.th / q.te),
      o = {
        ...at,
        t: q.tint,
        far: q.tall + 4,
        tip: [q.fx, q.fz, Math.sin(q.th), Math.cos(q.th)],
        pv: [q.pr, q.h, q.y, 1],
        mv: [q.fx * q.sl[0] * e, q.sl[1] * e, q.fz * q.sl[0] * e],
        shed: q.shed,
        leaf: q.P.fall || 0,
      };
    I.push({ ...o, m: q.shed < 1 ? q.M : q.bare || (q.bare = { ...q.M, card: null }) }, { ...o, m: q.P.near.butt });
  }
  for (const l of W.logs)
    I.push({
      m: l.m,
      x: l.x,
      y: l.y,
      z: l.z,
      rot: l.rot,
      s: l.s * l.k,
      t: l.col,
      sh: 1,
      tip: [Math.sin(l.a), Math.cos(l.a), Math.sin(l.th), Math.cos(l.th)],
      pv: [0, 0, 0, 1],
      mv: [0, 0, 0],
    });
}

/* the three nearest trunks, for the grass to lie flat under */
const LOGS3 = { L: new Float32Array(12), R: [0, 0, 0] };
function logs3() {
  if (!W.fell.length) return null;
  const p = G.p,
    near = W.fell
      .filter((q) => q.st !== 'gone' && q.hits)
      .map((q) => [Math.hypot(q.bx + q.fx * q.L * 0.5 - p.x, q.bz + q.fz * q.L * 0.5 - p.z), q])
      .filter(([d]) => d < 60)
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
  if (!near.length) return null;
  for (let i = 0; i < 3; i++) {
    const q = near[i] && near[i][1],
      n = q ? Math.max(q.L, Math.min(q.tall - q.h, q.L * 1.35)) : 0;
    LOGS3.R[i] = q ? q.rc * 0.8 * q.shed : 0;
    if (q) LOGS3.L.set([q.bx, q.bz, q.fx * n, q.fz * n], i * 4);
  }
  return LOGS3;
}

/* ---------- in the way ---------- */
/* a stump and a trunk stop you and your horse, unless you jump */
function timberPush(e, r) {
  for (const q of W.fell) {
    const X = e.x - q.x,
      Z = e.z - q.z,
      D = Math.hypot(X, Z);
    if (D > 30) continue;
    const R0 = q.foot + r * 0.8;
    if (D < R0 && e.y < q.y + q.h - 0.1) {
      const k = (R0 - D) / Math.max(D, 0.01);
      e.x += X * k;
      e.z += Z * k;
    }
    if (q.st !== 'lie') continue;
    const dx = e.x - q.bx,
      dz = e.z - q.bz,
      a = dx * q.fx + dz * q.fz,
      l = dx * q.fz - dz * q.fx;
    if (a < -r || a > q.L + r) continue;
    const u = clamp(a, 0, q.L),
      w = thick(q, u),
      out = w * 0.9 + r;
    if (Math.abs(l) < out && e.y < q.by + Math.tan(q.up) * u + w - 0.14) {
      const side = out - Math.abs(l),
        end = Math.min(a + r, q.L + r - a);
      if (side <= end) {
        const k = l < 0 ? -side : side;
        e.x += q.fz * k;
        e.z -= q.fx * k;
      } else {
        const k = a < q.L / 2 ? -end : end;
        e.x += q.fx * k;
        e.z += q.fz * k;
      }
    }
  }
}
/* does a trunk that a horse could clear lie between here and there? */
const barred = (x0, z0, x1, z1) =>
  W.fell.some((q) => {
    if (q.st !== 'lie') return false;
    const at = (x, z) => [(x - q.bx) * q.fx + (z - q.bz) * q.fz, (x - q.bx) * q.fz - (z - q.bz) * q.fx],
      [a, l] = at(x0, z0),
      [b, m] = at(x1, z1),
      t = (a + b) / 2;
    return t > -0.5 && t < q.L + 0.5 && (l * m <= 0 || Math.abs(m) < 0.5) && thick(q, clamp(t, 0, q.L)) < 0.55;
  });

/* ---------- growing back ---------- */
/* so the land never stays bare, and nothing is kept in mind for long. all: put everything back now */
function regrow(all) {
  const p = G.p;
  for (const [id, c] of cutSet) {
    const P = PROPS[c.t].d,
      o = c.k * 8,
      x = P[o],
      z = P[o + 2],
      d = Math.hypot(x - p.x, z - p.z);
    if (
      !all &&
      d < REGROW.gone &&
      (d < 40 || !(d > REGROW.far || W.t > c.at) || Math.cos(angDiff(cam.yaw, Math.atan2(x - cam.eye[0], z - cam.eye[2]))) > 0.1)
    )
      continue;
    P[o + 4] = c.s;
    cutSet.delete(id);
    if (PROPS[c.t].wood) W.fell = W.fell.filter((q) => q.id !== id);
  }
}
