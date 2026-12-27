'use strict';
/* port.js — Ternhaven, the harbour town under the Skyreach cliffs: the ground it stands on, its houses, boats, lighthouse and gulls. */

const LIGHT = { x: 1139, z: -317, y: 11.2 },
  SLIP = { x: 1108, z: -180 },
  QUAY = { x: 1102, z: -228, L: 80, y: 2.42 };
const MOLE = [
    [1120, -171],
    [1136, -183],
    [1150, -202],
    [1157, -224],
  ],
  LANE = [
    [1099, -264, 2.4],
    [1097, -279, 4.2],
    [1103, -292, 6.6],
    [1115, -302, 8.8],
    [1128, -309, 10.4],
    [1137, -313, 11.2],
  ];
BRIDGE_KINDS.push({ n: 'quay', sound: 'stone' }, { n: 'pier', sound: 'wood' });

/* ---------- the ground ---------- */
const lineDist = (L, x, z) => {
  let b = 1e9,
    y = 0;
  for (let i = 0; i < L.length - 1; i++) {
    const [d, t] = segDist(x, z, L[i], L[i + 1]);
    if (d < b) {
      b = d;
      y = lerp(L[i][2] || 0, L[i + 1][2] || 0, t);
    }
  }
  return [b, y];
};
/* 1 in the middle of town, 0 well outside. The town slopes gently from its top street down to the quay */
const townAt = (x, z) => sstep(1016, 1044, x) * (1 - sstep(1106, 1108, x)) * sstep(-292, -266, z) * (1 - sstep(-184, -154, z)),
  townY = (x) => 2.3 + Math.max(0, 1094 - x) * 0.085;
const portClear = (x, z) =>
  townAt(x, z) > 0.22 ||
  Math.hypot(x - LIGHT.x, z - LIGHT.z) < 13 ||
  lineDist(LANE, x, z)[0] < 5 ||
  lineDist(MOLE, x, z)[0] < 7 ||
  (x > 1094 && x < 1124 && z > -188 && z < -170);
/* shapes the bay. Gives back a way to swap between the old ground and the new, so that everything else on the island is still laid out on the old one */
function carvePort() {
  const X0 = ti(820),
    X1 = ti(1200),
    Z0 = ti(-360),
    Z1 = ti(-30),
    was = [],
    each = (f) => {
      for (let j = Z0; j <= Z1; j++) for (let i = X0; i <= X1; i++) f(j * WN + i, (i - WN / 2) * CELL, (j - WN / 2) * CELL);
    };
  each((o) => was.push(o, H[o], ROADD[o]));
  /* the road leaves the one from Silverlake to Skyreach */
  let J = null,
    jd = 1e9;
  for (const p of ROADS[5]) {
    const d = Math.hypot(p[0] - 846, p[1] + 98);
    if (d < jd) {
      jd = d;
      J = p;
    }
  }
  const P = smoothLine([J, [884, -113], [932, -128], [986, -148], [1030, -174], [1062, -194], [1093, -208]], 9);
  let hs = P.map((p) => Math.max(2.3, hAt(...p)));
  const n = hs.length - 1;
  hs[n] = 2.3;
  for (let q = 0; q < 14; q++) hs = hs.map((h, k) => (k && k < n ? (hs[k - 1] + h * 1.2 + hs[k + 1]) / 3.2 : h));
  each((o, x, z) => {
    let d = 1e3,
      y = 0;
    for (let k = 0; k < n; k++) {
      if (Math.abs(P[k][0] - x) > 40) continue;
      const [e, t] = segDist(x, z, P[k], P[k + 1]);
      if (e < d) {
        d = e;
        y = lerp(hs[k], hs[k + 1], t);
      }
    }
    if (d < 22) {
      H[o] = lerp(H[o], y, 1 - sstep(4, 20, d));
      ROADD[o] = Math.min(ROADD[o], d * 4);
    }
    const t = townAt(x, z);
    if (t > 0) H[o] = lerp(H[o], townY(x), t);
    /* deep water close in, a slip to haul boats up, and a wall of rubble to keep the swell out */
    if (x > 1106 && x < 1150) {
      const k = sstep(-284, -270, z) * (1 - sstep(-187, -178, z));
      H[o] = lerp(H[o], Math.min(H[o], -3.2), k);
    }
    if (x > 1094 && x < 1130 && z > -190 && z < -168) {
      const k = sstep(-189, -185, z) * (1 - sstep(-175, -169, z));
      H[o] = lerp(H[o], 2.3 - (x - 1095) * 0.15, k);
    }
    const m = lineDist(MOLE, x, z)[0];
    if (m < 12) H[o] = Math.max(H[o], 1.75 - Math.max(0, m - 2.6) * 0.95);
    const l = Math.hypot(x - LIGHT.x, z - LIGHT.z);
    if (l < 20) H[o] = lerp(LIGHT.y, H[o], sstep(8.5, 20, l));
    const [w, h] = lineDist(LANE, x, z);
    if (w < 9) {
      H[o] = lerp(h, H[o], sstep(2.4, 9, w));
      ROADD[o] = Math.min(ROADD[o], Math.max(3, w * 5));
    }
  });
  ROADS.push(P);
  for (const [x, z, L, half, sx, sz, y, kind] of [
    [QUAY.x, QUAY.z, QUAY.L, 5, 0, 1, QUAY.y, 5],
    [1126, -238, 38, 2.1, 1, 0, 2.05, 6],
    [1120, -212, 26, 2.1, 1, 0, 2.05, 6],
  ])
    BRIDGES.push({ deck: 1, kind, half, x, z, L, y, arch: 0, sx, sz, span: [-L / 2, L / 2], lamps: [] });
  const now_ = [];
  each((o) => now_.push(o, H[o], ROADD[o]));
  const lay = (A) => {
    for (let i = 0; i < A.length; i += 3) {
      H[A[i]] = A[i + 1];
      ROADD[A[i]] = A[i + 2];
    }
  };
  return { old: () => lay(was), now: () => lay(now_) };
}
/* how the ground of the town is painted: worn cobbles with grass at the edges */
function paintPort(x, z, nn, c, g) {
  const t = townAt(x, z);
  if (t > 0.3) {
    const y = sstep(0.3, 0.75, t) * (1 - 0.55 * sstep(1072, 1052, x) * sstep(0.05, 0.35, nn + 0.1));
    c = mix3(c, mix3([0.7, 0.66, 0.58], [0.6, 0.57, 0.52], clamp(nn + 0.5, 0, 1)), y * 0.92);
    g *= 1 - y;
  }
  const m = lineDist(MOLE, x, z)[0];
  if (m < 9) {
    c = mix3(c, [0.6, 0.59, 0.56], 1 - sstep(4, 9, m));
    g = 0;
  }
  const l = Math.hypot(x - LIGHT.x, z - LIGHT.z);
  if (l < 11) {
    const y = 1 - sstep(5, 11, l + nn * 3);
    c = mix3(c, [0.72, 0.67, 0.56], y * 0.8);
    g *= 1 - y;
  }
  return [c, g];
}

/* ---------- houses ---------- */
const SEA = {
  white: [0.97, 0.95, 0.89],
  blue: [0.42, 0.63, 0.74],
  coral: [0.93, 0.6, 0.48],
  must: [0.95, 0.8, 0.46],
  mint: [0.68, 0.84, 0.74],
  rose: [0.9, 0.68, 0.66],
  slate: [0.38, 0.44, 0.52],
  tile: [0.8, 0.4, 0.28],
  tileD: [0.66, 0.34, 0.26],
  navy: [0.18, 0.3, 0.42],
  rope: [0.84, 0.74, 0.54],
  net: [0.36, 0.52, 0.5],
  tar: [0.24, 0.21, 0.2],
};
/* o: w, d, h, rh (roof), wall, roof, trim, door x, win [[x, y]], back, up: a dormer, chim x, box: flowers under the windows */
function seaHouse(g, o) {
  const { w, d, h, rh } = o,
    trim = o.trim || SEA.white,
    wall = o.wall,
    Z = d / 2;
  g.box(0, -1.4, 0, w + 0.36, 1.9, d + 0.36, C.stone);
  g.box(0, 0.5, 0, w, h - 0.2, d, wall);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * (w / 2 - 0.06), 0.5, z * (Z - 0.06), 0.3, h - 0.2, 0.3, trim);
  g.box(0, h + 0.1, 0, w + 0.22, 0.22, d + 0.22, trim);
  g.roof(0, h + 0.3, 0, w, rh, d, 0.5, o.roof, wall);
  const L = Math.hypot(Z + 0.5, (rh * (Z + 0.5)) / Z);
  for (let i = 1; i < 5; i++)
    for (const s of [-1, 1]) {
      const t = i / 5,
        y = h + 0.52 + rh * t - 0.3 * (1 - t),
        z = s * (Z + 0.5) * (1 - t);
      g.beam([-w / 2 - 0.5, y, z], [w / 2 + 0.5, y, z], 0.075, shade(o.roof, i % 2 ? 0.82 : 1.12));
    }
  g.beam([-w / 2 - 0.6, h + 0.5 + rh, 0], [w / 2 + 0.6, h + 0.5 + rh, 0], 0.19, shade(o.roof, 0.74));
  const win = (x, y, s = 1, ww = 0.92) => {
    const z = s * (Z + 0.02),
      k = s;
    g.box(x, y - 0.06, z, ww + 0.2, 1.16, 0.1, trim);
    g.box(x, y, z + 0.03 * k, ww, 1.02, 0.1, C.glow, MAT.GLOW);
    g.box(x, y, z + 0.07 * k, 0.06, 1.02, 0.05, trim);
    g.box(x, y + 0.49, z + 0.07 * k, ww, 0.06, 0.05, trim);
    for (const m of [-1, 1]) {
      g.box(x + m * (ww / 2 + 0.32), y - 0.04, z + 0.03 * k, 0.42, 1.1, 0.07, o.shut || SEA.navy);
      for (const q of [0.18, 0.5, 0.82])
        g.box(x + m * (ww / 2 + 0.32), y + q, z + 0.07 * k, 0.34, 0.05, 0.03, shade(o.shut || SEA.navy, 1.35));
    }
    if (o.box !== 0 && s > 0) {
      g.box(x, y - 0.32, z + 0.2, ww + 0.1, 0.22, 0.3, C.timberL);
      for (let i = 0; i < 5; i++)
        g.blob(
          [x - ww / 2 + 0.1 + (i * ww) / 4.6, y - 0.06, z + 0.22],
          0.11,
          0,
          [
            [0.92, 0.3, 0.26],
            [0.98, 0.8, 0.3],
            [0.96, 0.96, 0.92],
            [0.9, 0.46, 0.62],
          ][(i + (x > 0 ? 1 : 0)) % 4],
          MAT.CLOTH,
        );
    }
  };
  /* the gable ends and the back get windows as well */
  const side = (m, y, z) => {
    const X = m * (w / 2 + 0.02);
    g.box(X, y - 0.06, z, 0.1, 1.16, 1.02, trim);
    g.box(X + 0.03 * m, y, z, 0.1, 1.02, 0.82, C.glow, MAT.GLOW);
    g.box(X + 0.07 * m, y, z, 0.05, 1.02, 0.06, trim);
    g.box(X + 0.07 * m, y + 0.49, z, 0.05, 0.06, 0.82, trim);
    for (const q of [-1, 1]) g.box(X + 0.03 * m, y - 0.04, z + q * 0.72, 0.07, 1.1, 0.38, o.shut || SEA.navy);
  };
  if (o.side !== 0)
    for (const m of [-1, 1]) {
      side(m, 1.4, m * d * 0.12);
      if (h > 4.5) for (const z of [-d * 0.22, d * 0.22]) side(m, 4.0, z);
      g.cyl([m * (w / 2 - 0.02), h + rh * 0.52, 0], [m * (w / 2 + 0.1), h + rh * 0.52, 0], 0.3, 0.3, 10, trim);
      g.cyl([m * (w / 2 + 0.02), h + rh * 0.52, 0], [m * (w / 2 + 0.13), h + rh * 0.52, 0], 0.2, 0.2, 10, C.glow, MAT.GLOW);
    }
  if (o.side !== 0) {
    win(-w * 0.22, 1.4, -1, 0.8);
    if (h > 4.5) for (const q of [-0.26, 0.1]) win(w * q, 4.0, -1, 0.8);
  }
  for (const [x, y, s] of o.win || []) win(x, y, s);
  if (o.door !== null) {
    const x = o.door || 0;
    g.box(x, 0.42, Z + 0.02, 1.42, 2.44, 0.14, trim);
    g.box(x, 0.46, Z + 0.08, 1.1, 2.22, 0.1, o.doorC || C.red);
    g.box(x, 1.9, Z + 0.12, 0.7, 0.5, 0.06, C.glow, MAT.GLOW);
    g.blob([x + 0.38, 1.42, Z + 0.16], 0.055, 0, C.must);
    g.box(x, -0.5, Z + 0.55, 1.7, 0.74, 0.9, C.stone);
    g.quad2([x - 1.0, 2.86, Z + 1.05], [x + 1.0, 2.86, Z + 1.05], [x + 1.0, 3.26, Z], [x - 1.0, 3.26, Z], o.roof, 0);
    for (const m of [-0.86, 0.86]) g.beam([x + m, 2.86, Z + 0.95], [x + m, 2.3, Z + 0.06], 0.07, C.timber);
  }
  if (o.up) {
    const q = rh * 0.42;
    g.box(0, h + 0.35 + q * 0.35, Z * 0.52, 1.7, 1.25, Z * 0.9, wall);
    g.box(0, h + 0.62 + q * 0.35, Z * 0.98 + 0.02, 0.86, 0.8, 0.1, C.glow, MAT.GLOW);
    g.box(0, h + 0.62 + q * 0.35, Z * 0.98 + 0.06, 0.06, 0.8, 0.06, trim);
    g.push(M4.chain(M4.t(0, h + 1.6 + q * 0.35, Z * 0.52), M4.ry(Math.PI / 2)));
    g.roof(0, 0, 0, Z * 0.9, 0.75, 1.7, 0.22, o.roof, wall, 0.12);
    g.pop();
  }
  if (o.chim) {
    g.box(o.chim, h, -Z * 0.45, 0.85, rh + 1.3, 0.85, C.stone);
    g.box(o.chim, h + rh + 1.25, -Z * 0.45, 1.05, 0.2, 1.05, C.stoneD);
    g.cyl([o.chim, h + rh + 1.4, -Z * 0.45], [o.chim, h + rh + 1.85, -Z * 0.45], 0.19, 0.15, 8, SEA.tile);
  }
}
const crate = (g, x, y, z, s = 1, r = 0, c = C.timberL) => {
    g.push(M4.chain(M4.t(x, y, z), M4.ry(r)));
    g.box(0, 0, 0, 0.9 * s, 0.72 * s, 0.72 * s, c);
    for (const q of [0.04, 0.56]) g.box(0, q * s, 0, 0.94 * s, 0.1 * s, 0.76 * s, C.timber);
    g.pop();
  },
  sack = (g, x, y, z, s = 1, c = [0.86, 0.78, 0.6]) => {
    g.blob([x, y + 0.3 * s, z], [0.34 * s, 0.36 * s, 0.28 * s], 1, c, 0, { bump: 0.22, seed: x * 3, lo: shade(c, 0.8) });
    g.cyl([x, y + 0.58 * s, z], [x, y + 0.74 * s, z], 0.07 * s, 0.12 * s, 6, c);
  },
  coil = (g, x, y, z, r = 0.36) => {
    for (let k = 0; k < 3; k++) {
      const n = 14,
        q = r - k * 0.05;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1) / n) * TAU;
        g.cyl(
          [x + Math.cos(a) * q, y + 0.06 + k * 0.09, z + Math.sin(a) * q],
          [x + Math.cos(b) * q, y + 0.06 + k * 0.09, z + Math.sin(b) * q],
          0.05,
          0.05,
          5,
          SEA.rope,
          0,
          false,
        );
      }
    }
  },
  bollard = (g, x, y, z) => {
    g.cyl([x, y - 0.1, z], [x, y + 0.52, z], 0.17, 0.13, 9, SEA.tar);
    g.cyl([x, y + 0.5, z], [x, y + 0.66, z], 0.2, 0.22, 9, SEA.tar);
    g.blob([x, y + 0.66, z], [0.21, 0.07, 0.21], 1, SEA.tar);
  };
const pot = (g, x, y, z, r = 0) => {
  g.push(M4.chain(M4.t(x, y, z), M4.ry(r)));
  g.box(0, 0, 0, 0.92, 0.06, 0.58, C.timber);
  for (const q of [-0.42, 0, 0.42])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI,
        b = ((i + 1) / 6) * Math.PI;
      g.cyl(
        [q, 0.05 + Math.sin(a) * 0.42, Math.cos(a) * 0.27],
        [q, 0.05 + Math.sin(b) * 0.42, Math.cos(b) * 0.27],
        0.026,
        0.026,
        5,
        SEA.rope,
        0,
        false,
      );
    }
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    g.cyl(
      [-0.44, 0.05 + Math.sin(a) * 0.42, Math.cos(a) * 0.27],
      [0.44, 0.05 + Math.sin(a) * 0.42, Math.cos(a) * 0.27],
      0.014,
      0.014,
      4,
      SEA.net,
      0,
      false,
    );
  }
  g.pop();
};
const fish = (g, x, y, z, r, c, s = 1) => {
  g.push(M4.chain(M4.t(x, y, z), M4.ry(r), M4.s(s, s, s)));
  g.blob([0, 0.05, 0], [0.24, 0.055, 0.075], 1, c, 0, { lo: [0.92, 0.92, 0.9] });
  g.tri([-0.2, 0.05, 0], [-0.36, 0.06, 0.09], [-0.36, 0.06, -0.09], c, 0);
  g.blob([0.17, 0.075, 0.035], 0.014, 0, [0.1, 0.1, 0.1]);
  g.pop();
};
let quayLamps = [];
const lampPost = (g, x, y, z, ox = 0, oz = 0) => {
  g.cyl([x, y - 0.2, z], [x, y + 0.5, z], 0.13, 0.09, 8, SEA.tar);
  g.cyl([x, y + 0.5, z], [x, y + 3.0, z], 0.06, 0.05, 7, SEA.tar);
  g.cyl([x, y + 2.95, z], [x, y + 3.05, z], 0.16, 0.2, 8, SEA.tar);
  g.box(x, y + 3.05, z, 0.26, 0.38, 0.26, [1, 0.88, 0.56], MAT.GLOW, 1.2);
  g.cyl([x, y + 3.43, z], [x, y + 3.62, z], 0.24, 0.03, 8, SEA.tar);
  quayLamps.push([x + ox, y + 3.25, z + oz]);
};

/* ---------- boats ---------- (bow towards +z, waterline at y = 0) */
/* o: L long, B wide, D deep, c the topsides, c2 below the water, bare: ribs only */
function hull(g, o) {
  const { L, B, D } = o,
    n = 14,
    m = 6,
    at = (i) => {
      const t = (i / n) * 2 - 1,
        f = t > 0 ? t : 0,
        a = t < 0 ? -t : 0;
      return {
        z: (t * L) / 2,
        b: (B / 2) * (1 - f ** 2.3 * 0.985) * (1 - a ** 3 * 0.34),
        top: D * (0.62 + 0.34 * f * f + 0.12 * a * a),
        keel: -D * 0.52 * (1 - f ** 3.4 * 1.25),
      };
    },
    pt = (q, k, s, inn) => {
      const u = k / m,
        r = Math.pow(Math.sin((u * Math.PI) / 2), 0.62),
        y = lerp(q.keel, q.top, 1 - Math.cos((u * Math.PI) / 2) ** 1.25),
        x = q.b * r - (inn ? 0.07 : 0);
      return [s * Math.max(x, 0.02), y + (inn ? 0.05 : 0), q.z];
    };
  const c2 = o.c2 || [0.52, 0.2, 0.17],
    in_ = [0.7, 0.53, 0.38];
  if (o.bare) {
    for (let i = 0; i <= n; i++)
      for (const s of [1, -1])
        for (let k = 0; k < m; k++) g.beam(pt(at(i), k, s), pt(at(i), k + 1, s), 0.085, i % 2 ? [0.8, 0.62, 0.42] : [0.72, 0.54, 0.36]);
    for (let i = 0; i < n; i++) {
      const a = at(i),
        b = at(i + 1);
      g.beam([0, a.keel - 0.05, a.z], [0, b.keel - 0.05, b.z], 0.2, [0.6, 0.42, 0.28]);
      for (const s of [1, -1]) {
        g.beam(pt(a, m, s), pt(b, m, s), 0.1, [0.76, 0.56, 0.36]);
        for (const k of o.planks || []) {
          const A = pt(a, k, s),
            E = pt(a, k + 1, s),
            F = pt(b, k + 1, s),
            Q = pt(b, k, s);
          g.quad2(A, Q, F, E, [0.78, 0.59, 0.4], 0);
        }
      }
    }
    return;
  }
  for (let i = 0; i < n; i++)
    for (const s of [1, -1]) {
      const a = at(i),
        b = at(i + 1);
      for (let k = 0; k < m; k++) {
        const A = pt(a, k, s),
          E = pt(a, k + 1, s),
          F = pt(b, k + 1, s),
          Q = pt(b, k, s),
          y = (A[1] + F[1]) / 2,
          col = y < 0.02 ? c2 : k === m - 1 ? o.trim || C.cream : o.c;
        faceN(g, A, Q, F, E, [s, k < 2 ? -0.8 : -0.1, 0], shade(col, 0.94 + 0.06 * (k % 2)), 0);
        faceN(g, pt(a, k, s, 1), pt(b, k, s, 1), pt(b, k + 1, s, 1), pt(a, k + 1, s, 1), [-s, 0.3, 0], in_, 0);
      }
      g.beam(pt(a, m, s), pt(b, m, s), 0.11, o.rail || C.timber);
    }
  {
    const a = at(0);
    for (let k = 0; k < m; k++) {
      faceN(g, pt(a, k, 1), pt(a, k + 1, 1), pt(a, k + 1, -1), pt(a, k, -1), [0, 0, -1], pt(a, k, 1)[1] < 0.02 ? c2 : o.c, 0);
      faceN(g, pt(a, k, 1, 1), pt(a, k + 1, 1, 1), pt(a, k + 1, -1, 1), pt(a, k, -1, 1), [0, 0, 1], in_, 0);
    }
    g.beam(pt(a, m, 1), pt(a, m, -1), 0.12, o.rail || C.timber);
  }
  const e = at(n);
  g.beam([0, e.keel, e.z - 0.02], [0, e.top + D * 0.16, e.z + 0.06], 0.13, o.rail || C.timber);
  const dk = o.deck === undefined ? D * 0.02 : o.deck;
  for (let i = 0; i < n; i++) {
    const a = at(i),
      b = at(i + 1),
      w = (q) => q.b * 0.93;
    faceN(
      g,
      [-w(a), dk, a.z],
      [w(a), dk, a.z],
      [w(b), dk, b.z],
      [-w(b), dk, b.z],
      [0, 1, 0],
      shade([0.76, 0.58, 0.4], i % 2 ? 0.95 : 1.04),
      0,
    );
  }
}
const rig = (g, a, b, r = 0.018) => g.cyl(a, b, r, r, 4, SEA.tar, 0, false);
function buildBoats() {
  const mk = (f) => {
    const g = new Geo();
    f(g);
    return g.build();
  };
  MESH.skiff = mk((g) => {
    hull(g, { L: 4.3, B: 1.65, D: 0.92, c: SEA.blue, deck: -0.1 });
    for (const z of [-1.1, 0.1, 1.1]) g.box(0, 0.22, z, 1.35, 0.06, 0.28, C.timberL);
    for (const s of [-1, 1]) {
      g.cyl([s * 0.35, 0.33, -1.7], [s * 0.45, 0.36, 1.4], 0.028, 0.028, 5, C.timberL);
      g.box(s * 0.47, 0.34, 1.62, 0.15, 0.03, 0.5, C.timberL);
    }
    coil(g, 0, -0.06, 1.5, 0.22);
  });
  MESH.dinghy = mk((g) => {
    hull(g, { L: 3.7, B: 1.5, D: 0.85, c: C.must, c2: SEA.navy, deck: -0.1 });
    for (const z of [-0.8, 0.5]) g.box(0, 0.2, z, 1.2, 0.06, 0.28, C.timberL);
    pot(g, 0, -0.05, -0.1, 0.3);
  });
  const smack = (c, c2, sail) =>
    mk((g) => {
      hull(g, { L: 9.2, B: 3.1, D: 1.9, c, c2, deck: 0.28 });
      g.box(0, 0.28, -2.1, 1.7, 1.15, 1.8, SEA.white);
      g.box(0, 1.43, -2.1, 2.0, 0.12, 2.1, c);
      for (const x of [-0.5, 0.5]) g.box(x, 0.78, -1.18, 0.42, 0.42, 0.06, C.glow, MAT.GLOW);
      g.cyl([0, 0.1, 0.9], [0, 7.4, 0.6], 0.11, 0.06, 8, C.timberL);
      g.cyl([0, 1.75, 0.85], [0, 1.95, -3.7], 0.07, 0.05, 7, C.timberL);
      for (let i = 0; i < 9; i++) g.blob([0, 2.05 + 0.02 * i, 0.45 - i * 0.48], [0.17, 0.19, 0.3], 1, sail, MAT.CLOTH);
      rig(g, [0, 7.3, 0.6], [0, 1.6, 4.5]);
      rig(g, [0, 7.3, 0.6], [1.35, 1.1, 0.2]);
      rig(g, [0, 7.3, 0.6], [-1.35, 1.1, 0.2]);
      rig(g, [0, 7.3, 0.6], [0, 1.95, -3.7]);
      g.quad2([0.02, 7.4, 0.6], [0.75, 7.3, 0.5], [0.7, 7.0, 0.5], [0.02, 7.05, 0.6], c, MAT.CLOTH);
      for (const [x, z] of [
        [-0.7, 2.3],
        [0.5, 2.6],
      ])
        crate(g, x, 0.28, z, 0.7, x);
      g.blob([0.2, 0.42, 1.7], [0.6, 0.22, 0.5], 1, SEA.net, 0, { bump: 0.5 });
      coil(g, -0.8, 0.28, 1.4, 0.26);
    });
  MESH.smack = smack([0.24, 0.44, 0.52], [0.6, 0.24, 0.18], [0.94, 0.88, 0.74]);
  MESH.smack2 = smack([0.8, 0.34, 0.26], [0.2, 0.26, 0.32], [0.72, 0.36, 0.26]);
  /* the Petrel: ribs on the slip until Joss gets his planks, and then the prettiest boat in the harbour */
  MESH.petrel0 = mk((g) => {
    hull(g, { L: 12.5, B: 3.9, D: 2.5, bare: 1, planks: [0, 1] });
    for (const z of [-4, 0, 4])
      for (const s of [-1, 1]) {
        g.beam([s * 2.4, -1.5, z], [s * 1.45, 0.3, z], 0.13, C.timber);
        g.box(s * 0.9, -1.5, z, 0.5, 0.35, 0.5, C.timber);
      }
  });
  MESH.petrel = mk((g) => {
    hull(g, { L: 12.5, B: 3.9, D: 2.5, c: [0.96, 0.95, 0.9], c2: [0.16, 0.38, 0.44], trim: [0.9, 0.66, 0.26], deck: 0.42 });
    g.box(0, 0.42, -1.9, 1.9, 0.95, 2.6, [0.7, 0.5, 0.34]);
    g.box(0, 1.37, -1.9, 2.2, 0.12, 2.9, [0.96, 0.95, 0.9]);
    for (const s of [-1, 1])
      for (const z of [-2.6, -1.3]) g.cyl([s * 0.96, 0.92, z], [s * 0.99, 0.92, z], 0.19, 0.19, 10, C.glow, MAT.GLOW);
    g.cyl([0, 0.2, 1.1], [0, 10.6, 0.7], 0.15, 0.07, 9, C.timberL);
    g.cyl([0, 2.05, 1.0], [0, 2.3, -5.0], 0.09, 0.06, 7, C.timberL);
    g.cyl([0, 8.6, 0.75], [0, 9.9, -2.9], 0.07, 0.05, 6, C.timberL);
    g.cyl([0, 1.2, 5.6], [0, 2.0, 8.6], 0.11, 0.06, 7, C.timberL);
    /* sails, a little filled. The main has a band of colour */ const cloth = (a, b, c, d, col, u) => {
        for (const m of [1, -1]) faceN(g, a, b, c, d, V3.norm([m, 0.35, (u - 0.5) * 0.8]), shade(col, 1 - 0.1 * u), 0);
      },
      cv = [0.97, 0.94, 0.85],
      N = 7,
      M = (u, v) => {
        const a = [0, 2.15 + 0.25 * u, 0.75 - 5.6 * u],
          b = [0, 8.5 + 1.3 * u, 0.72 - 3.4 * u],
          p = [lerp(a[0], b[0], v), lerp(a[1], b[1], v), lerp(a[2], b[2], v)];
        p[0] = 0.52 * Math.sin(u * Math.PI * 0.9) * Math.sin(v * Math.PI * 0.85 + 0.3);
        return p;
      };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const q = (i, j) => M(i / N, j / N);
        cloth(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), j === 4 ? [0.86, 0.36, 0.27] : cv, i / N);
      }
    const J = (u, v) => {
      const a = [0, 2.1 - 0.1 * u, 8.2 - 6.6 * u],
        b = [0, 9.6, 1.0];
      const p = a.map((k, i) => lerp(k, b[i], v));
      p[0] = 0.42 * Math.sin(u * Math.PI) * (1 - v);
      return p;
    };
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const q = (i, j) => J(i / 5, j / 5);
        cloth(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), cv, i / 5);
      }
    rig(g, [0, 10.4, 0.7], [0, 2.0, 8.5]);
    for (const s of [-1, 1]) {
      rig(g, [0, 9.6, 0.7], [s * 1.8, 1.5, 0.3]);
      rig(g, [0, 9.6, 0.7], [s * 1.8, 1.5, -0.7]);
    }
    rig(g, [0, 10.4, 0.7], [0, 2.3, -5]);
    g.quad2([0.02, 10.6, 0.7], [1.1, 10.4, 0.5], [1.0, 9.9, 0.5], [0.02, 10.05, 0.7], [0.86, 0.36, 0.27], MAT.CLOTH);
    coil(g, -0.9, 0.42, 3.1, 0.3);
    crate(g, 0.8, 0.42, 2.6, 0.7, 0.4);
    barrel(g, -0.9, -4.6, 0.42);
  });
}

/* ---------- the harbour front ---------- */
function buildQuay() {
  // built around QUAY.x, QUAY.z, y from the sea
  const g = new Geo(),
    r = rng(612),
    y = QUAY.y,
    L = QUAY.L;
  quayLamps = [];
  /* paving in rows of long slabs, a kerb along the edge, and a wall down into the water */
  for (let k = 0; k < 5; k++)
    for (let i = 0; i < 34; i++) {
      const l = L / 34,
        z = -L / 2 + (i + 0.5) * l + (k % 2 ? l / 2 : 0),
        v = 0.9 + r() * 0.16;
      if (z > L / 2) continue;
      g.box(-4 + k * 1.86, y - 0.3, z, 1.8, 0.29 + r() * 0.015, l - 0.06, [0.7 * v, 0.67 * v, 0.61 * v]);
    }
  g.box(-0.4, y - 0.6, 0, 9.6, 0.42, L, [0.46, 0.44, 0.41]);
  for (let i = 0; i < 27; i++) {
    const l = L / 27,
      v = 0.9 + r() * 0.18;
    g.box(4.75, y - 0.34, -L / 2 + (i + 0.5) * l, 0.62, 0.42, l - 0.05, [0.8 * v, 0.77 * v, 0.71 * v]);
  }
  for (let k = 0; k < 6; k++)
    for (let i = 0; i < 24; i++) {
      const l = L / 24,
        v = 0.78 + r() * 0.26 - (k < 3 ? 0.16 : 0);
      g.box(
        4.66 + (r() - 0.5) * 0.08,
        y - 1.24 - k * 0.86,
        -L / 2 + (i + 0.5) * l + (k % 2 ? l * 0.5 : 0),
        0.6,
        0.84,
        l - 0.05,
        k < 3 && r() < 0.35 ? [0.42 * v, 0.54 * v, 0.36 * v] : [0.62 * v, 0.6 * v, 0.56 * v],
      );
    }
  for (const s of [-1, 1])
    for (let k = 0; k < 6; k++)
      for (let i = 0; i < 5; i++) {
        const v = 0.8 + r() * 0.25;
        g.box(-4 + i * 2, y - 1.24 - k * 0.86, s * (L / 2 + 0.1), 1.94, 0.84, 0.5, [0.62 * v, 0.6 * v, 0.56 * v]);
      }
  for (const z of [-36, -24, -4, 4, 25, 36]) bollard(g, 4.2, y, z);
  for (const z of [-34, -17, 2, 20, 35]) lampPost(g, 3.0, y, z, QUAY.x, QUAY.z);
  /* two piers on tarred piles */
  for (const [x0, z, l] of [
    [5, -10, 38],
    [5, 16, 26],
  ]) {
    const py = 2.05;
    for (let i = 0; i < l / 0.42; i++) {
      const v = 0.82 + r() * 0.3;
      g.box(x0 + 0.2 + i * 0.42, py - 0.1, z + (r() - 0.5) * 0.1, 0.38, 0.1, 4.15 + r() * 0.18, [0.66 * v, 0.54 * v, 0.42 * v]);
    }
    for (const s of [-1.6, 1.6]) g.beam([x0, py - 0.22, z + s], [x0 + l, py - 0.22, z + s], 0.22, C.timber);
    for (let i = 0; i <= 5; i++)
      for (const s of [-1, 1]) {
        const x = x0 + 0.6 + (i * (l - 1.2)) / 5,
          q = i === 5 || i % 2 === 0;
        g.cyl([x, -5, z + s * 2.05], [x, q ? py + 0.85 : py - 0.05, z + s * 2.05], 0.17, 0.15, 8, [0.34, 0.27, 0.22]);
        if (q) {
          g.cyl([x, py + 0.55, z + s * 2.05], [x, py + 0.72, z + s * 2.05], 0.19, 0.19, 8, SEA.rope, 0, false);
          g.cyl([x, py + 0.85, z + s * 2.05], [x, py + 0.93, z + s * 2.05], 0.18, 0.1, 8, [0.92, 0.92, 0.9]);
        }
        g.beam([x, -1.2, z - 2.05], [x, py - 0.3, z + 2.05], 0.1, [0.34, 0.27, 0.22]);
      }
    lampPost(g, x0 + l - 1, py, z + 1.5, QUAY.x, QUAY.z);
    coil(g, x0 + l * 0.45, py, z - 1.3);
    crate(g, x0 + l * 0.72, py, z + 1.2, 0.85, 0.2);
    pot(g, x0 + l * 0.6, py, z + 1.35, 0.1);
    pot(g, x0 + l * 0.6 + 0.1, py + 0.48, z + 1.35, -0.1);
  }
  /* things that stand about on a quay */
  for (const [x, z, a, s] of [
    [-2.6, -26, 0.1, 1],
    [-2.7, -25.0, -0.2, 1],
    [-2.6, -25.6, 0.1, 0.8],
    [2.4, -30, 0.3, 1],
    [1.4, 9.4, 0.2, 0.9],
    [2.3, 9.0, -0.3, 1],
  ])
    crate(g, x, y + (s < 1 && z < -20 ? 0.72 : 0), z, s, a);
  for (const [x, z] of [
    [-3.2, -14.2],
    [-2.5, -13.6],
    [2.8, 10.3],
    [-3.4, 24],
    [-2.7, 24.6],
  ])
    barrel(g, x, z, y);
  for (let i = 0; i < 7; i++) pot(g, 2.6 + (i % 2) * 0.15, y + (i > 4 ? 0.96 : i > 2 ? 0.48 : 0), 27.6 + (i % 3) * 0.75, 0.1 * i);
  coil(g, 3.4, y, -21);
  coil(g, 3.3, y, 22.6, 0.42);
  /* nets hung up to dry */ for (const [x, z, a] of [
    [-2.9, -34, 0.1],
    [-3.1, 31.6, -0.1],
  ]) {
    g.push(M4.chain(M4.t(x, y, z), M4.ry(Math.PI / 2 + a)));
    for (const q of [-2.2, 0, 2.2]) {
      g.cyl([q, 0, 0], [q, 2.1, 0], 0.06, 0.05, 6, C.timberL);
    }
    g.cyl([-2.4, 2.0, 0], [2.4, 2.0, 0], 0.045, 0.045, 6, C.timberL);
    for (let i = 0; i < 12; i++) {
      const u = -2.2 + i * 0.4,
        d = 0.9 + 0.5 * Math.sin(i * 1.7) ** 2;
      g.quad2(
        [u, 2.0, 0.02],
        [u + 0.34, 2.0, 0.02],
        [u + 0.36, 2.0 - d, 0.16 + 0.1 * Math.sin(i)],
        [u + 0.02, 2.0 - d - 0.12, 0.14],
        i % 3 ? SEA.net : shade(SEA.net, 1.25),
        MAT.CLOTH,
      );
      if (i % 3 === 0) g.blob([u, 2.02 - d, 0.18], 0.08, 1, [0.94, 0.56, 0.26]);
    }
    g.pop();
  }
  /* an old anchor, and benches that look at the sea */ g.push(M4.chain(M4.t(-0.6, y, 35.4), M4.ry(0.5), M4.rz(0.42)));
  g.cyl([0, 0.1, 0], [0, 2.3, 0], 0.09, 0.08, 8, SEA.tar);
  g.cyl([-0.7, 2.0, 0], [0.7, 2.0, 0], 0.07, 0.07, 7, SEA.tar);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 1.25,
        b = ((i + 1) / 5) * 1.25;
      g.cyl(
        [s * Math.sin(a) * 1.05, 1.15 - Math.cos(a) * 1.05, 0],
        [s * Math.sin(b) * 1.05, 1.15 - Math.cos(b) * 1.05, 0],
        0.1 - i * 0.012,
        0.09 - i * 0.012,
        7,
        SEA.tar,
      );
    }
  g.pop();
  for (const z of BENCHES) {
    g.box(1.6, y + 0.36, z, 0.44, 0.07, 1.9, C.timberL);
    g.box(1.38, y + 0.58, z, 0.06, 0.34, 1.9, C.timberL);
    for (const q of [-0.8, 0.8]) {
      g.box(1.6, y, z + q, 0.36, 0.36, 0.09, C.timber);
      g.box(1.38, y + 0.3, z + q, 0.08, 0.62, 0.09, C.timber);
    }
  }
  return g.build();
}
const BENCHES = [6, -13];
/* the market: striped canvas over tables of ice */
function buildFishMarket() {
  const g = new Geo(),
    r = rng(44);
  for (const x of [-3.6, 0, 3.6]) {
    g.box(x, -0.6, 1.7, 0.18, 3.3, 0.18, C.timber);
    g.box(x, -0.6, -1.7, 0.18, 4.1, 0.18, C.timber);
  }
  for (let k = 0; k < 14; k++) {
    const a = -4.1 + (k * 8.2) / 14,
      b = a + 8.2 / 14,
      c = k % 2 ? SEA.white : [0.24, 0.5, 0.6];
    g.quad2([a, 2.6, 2.4], [b, 2.6, 2.4], [b, 3.5, -2.0], [a, 3.5, -2.0], c, 0);
    g.quad2([a, 2.22, 2.42], [b, 2.22, 2.42], [b, 2.6, 2.4], [a, 2.6, 2.4], c, MAT.CLOTH);
  }
  g.box(0, 0, 0.9, 7.2, 0.78, 1.3, SEA.blue);
  g.box(0, 0.78, 0.9, 7.4, 0.08, 1.5, C.timberL);
  for (let i = 0; i < 26; i++) g.blob([-3.3 + r() * 6.6, 0.9, 0.45 + r() * 0.9], [0.2, 0.07, 0.16], 0, [0.88, 0.95, 0.98], 0, { flat: 1 });
  for (let i = 0; i < 17; i++)
    fish(
      g,
      -3.1 + (i % 9) * 0.76 + r() * 0.1,
      0.95,
      0.6 + (i > 8 ? 0.52 : 0),
      Math.PI / 2 + (r() - 0.5) * 0.3,
      pick(
        [
          [0.52, 0.62, 0.7],
          [0.66, 0.7, 0.74],
          [0.86, 0.52, 0.4],
          [0.44, 0.54, 0.5],
        ],
        r,
      ),
      1.1,
    );
  for (let i = 0; i < 6; i++) {
    g.push(M4.chain(M4.t(-2.8 + i * 1.1, 2.2, -1.6), M4.rz(Math.PI / 2)));
    g.pop();
    g.cyl([-2.8 + i * 1.1, 3.0, -1.5], [-2.8 + i * 1.1, 2.45, -1.5], 0.012, 0.012, 4, SEA.rope, 0, false);
    g.push(M4.chain(M4.t(-2.8 + i * 1.1, 2.15, -1.5), M4.rz(-Math.PI / 2)));
    fish(g, 0, -0.05, 0, 0, i % 2 ? [0.6, 0.66, 0.7] : [0.78, 0.58, 0.42], 1.05);
    g.pop();
  }
  crate(g, -4.4, 0, 1.2, 0.9, 0.2, SEA.blue);
  crate(g, -4.5, 0, 0.2, 0.9, -0.1);
  barrel(g, 4.4, 0.9);
  g.box(0, 3.35, 2.1, 1.5, 0.62, 0.08, SEA.white);
  fish(g, 0, 3.6, 2.17, 0, SEA.navy, 2.0);
  return g.build();
}
/* the yard where the Petrel is being built */
function buildYard() {
  const g = new Geo(),
    r = rng(9);
  for (const x of [-3.4, 0, 3.4]) {
    g.box(x, -0.8, 2.3, 0.22, 3.7, 0.22, C.timber);
    g.box(x, -0.8, -2.3, 0.22, 4.5, 0.22, C.timber);
  }
  g.quad2([-4, 3.0, 3.1], [4, 3.0, 3.1], [4, 4.0, -2.9], [-4, 4.0, -2.9], [0.5, 0.55, 0.5], 0);
  for (let i = 0; i <= 8; i++) g.beam([-4 + i, 3.08, 3.12], [-4 + i, 4.08, -2.9], 0.07, [0.4, 0.45, 0.41]);
  for (let i = 0; i < 9; i++) g.box(-3.5 + i * 0.88, -0.8, -2.35, 0.84, 3.9 + (i % 2) * 0.06, 0.08, shade(C.timberL, 0.84 + r() * 0.26));
  g.box(-1.4, 0.78, -0.9, 3.2, 0.12, 1.0, C.timberL);
  for (const x of [-2.8, 0]) for (const z of [-1.3, -0.5]) g.box(x, -0.6, z, 0.14, 1.4, 0.14, C.timber);
  g.cyl([-2.2, 0.92, -0.8], [-1.3, 0.95, -1.0], 0.05, 0.05, 6, C.iron);
  g.box(-0.6, 0.9, -0.9, 0.5, 0.14, 0.2, C.timber);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5 - j; i++) g.box(2.1 + i * 0.34 + j * 0.17, j * 0.16, -0.4, 0.3, 0.15, 3.6, shade(C.timberL, 0.88 + r() * 0.25));
  barrel(g, 3.3, 1.9);
  coil(g, -3.2, 0, 1.4);
  return g.build();
}
function lighthouse() {
  const g = new Geo(),
    n = 20,
    H_ = 15,
    R0 = 2.75,
    R1_ = 1.85;
  g.cyl([0, -2, 0], [0, 0.55, 0], 3.7, 3.35, n, C.stone);
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      b = (i + 1) / 6;
    g.cyl(
      [0, 0.55 + a * H_, 0],
      [0, 0.55 + b * H_, 0],
      lerp(R0, R1_, a),
      lerp(R0, R1_, b),
      n,
      i % 2 ? [0.82, 0.3, 0.24] : [0.98, 0.97, 0.93],
      0,
      false,
    );
  }
  for (const [y, a] of [
    [4.4, 0],
    [7.8, 2.1],
    [11.2, 4.2],
    [11.2, 0],
  ]) {
    const q = lerp(R0, R1_, (y - 0.55) / H_) + 0.02;
    g.push(M4.chain(M4.ry(a), M4.t(0, y, q)));
    g.box(0, -0.1, 0, 0.78, 1.2, 0.16, SEA.navy);
    g.box(0, 0, 0.05, 0.54, 0.95, 0.12, C.glow, MAT.GLOW);
    g.pop();
  }
  g.box(0, 0.3, R0 + 0.05, 1.5, 2.5, 0.5, SEA.white);
  g.box(0, 0.4, R0 + 0.3, 1.06, 2.1, 0.12, SEA.navy);
  g.blob([0.36, 1.35, R0 + 0.38], 0.06, 0, C.must);
  g.box(0, -0.5, R0 + 0.9, 2.0, 0.9, 1.1, C.stone);
  g.quad2([-1, 2.9, R0 + 0.95], [1, 2.9, R0 + 0.95], [1, 3.3, R0], [-1, 3.3, R0], [0.82, 0.3, 0.24], 0);
  const y = 0.55 + H_;
  g.cyl([0, y - 0.7, 0], [0, y, 0], R1_, 2.75, n, [0.98, 0.97, 0.93], 0, false);
  g.cyl([0, y, 0], [0, y + 0.22, 0], 2.85, 2.85, n, SEA.navy);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      p = (q, h, r = 2.72) => [Math.sin(q) * r, y + h, Math.cos(q) * r];
    g.cyl(p(a, 0.2), p(a, 1.25), 0.035, 0.035, 5, SEA.navy);
    for (const h of [0.72, 1.25]) g.cyl(p(a, h), p(b, h), 0.032, 0.032, 5, SEA.navy, 0, false);
  }
  g.cyl([0, y + 0.2, 0], [0, y + 1.0, 0], 1.55, 1.5, n, [0.98, 0.97, 0.93]);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    g.cyl([Math.sin(a) * 1.48, y + 1, Math.cos(a) * 1.48], [Math.sin(a) * 1.48, y + 3.0, Math.cos(a) * 1.48], 0.055, 0.055, 5, SEA.navy);
  }
  g.cyl([0, y + 2.95, 0], [0, y + 3.15, 0], 1.8, 1.8, n, SEA.navy);
  g.cyl([0, y + 3.15, 0], [0, y + 4.5, 0], 1.72, 0.18, n, [0.82, 0.3, 0.24]);
  g.blob([0, y + 4.65, 0], 0.24, 1, C.must);
  g.cyl([0, y + 4.8, 0], [0, y + 5.7, 0], 0.03, 0.015, 5, SEA.tar);
  /* the keeper's rooms */ g.push(M4.chain(M4.t(-4.6, 0, -0.6), M4.ry(0.12)));
  seaHouse(g, {
    w: 4.6,
    d: 4.2,
    h: 2.7,
    rh: 1.7,
    wall: SEA.white,
    roof: SEA.slate,
    trim: SEA.navy,
    shut: [0.82, 0.3, 0.24],
    door: null,
    win: [[0, 1.3]],
    chim: -1.3,
  });
  g.pop();
  return g.build();
}
const lampGlass = (on) => {
  const g = new Geo();
  g.cyl([0, 16.6, 0], [0, 18.5, 0], 1.38, 1.38, 14, on ? [1, 0.95, 0.7] : [0.46, 0.58, 0.62], on ? MAT.GLOW : 0, false);
  if (!on) g.cyl([0, 16.7, 0], [0, 17.6, 0], 0.3, 0.3, 8, SEA.tar);
  return g.build();
};
/* the rubble of the breakwater and the rocks under the cliff */
function buildMole() {
  const g = new Geo(),
    r = rng(71),
    O = [1140, -198];
  for (let i = 0; i < MOLE.length - 1; i++) {
    const [a, b] = [MOLE[i], MOLE[i + 1]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      px = -(b[1] - a[1]) / L,
      pz = (b[0] - a[0]) / L;
    for (let t = i ? 0 : 5; t < L; t += 1.25)
      for (const s of [-1, 1])
        for (let k = 0; k < 2; k++) {
          const q = (2.9 + k * 1.9 + r() * 0.9) * s,
            x = lerp(a[0], b[0], t / L) + px * q,
            z = lerp(a[1], b[1], t / L) + pz * q,
            v = 0.82 + r() * 0.3;
          g.blob(
            [x - O[0], hAt(x, z) + 0.1, z - O[1]],
            [0.75 + r() * 0.55, 0.55 + r() * 0.35, 0.75 + r() * 0.5],
            1,
            [0.62 * v, 0.6 * v, 0.57 * v],
            0,
            { bump: 0.5, flat: 1, seed: i * 40 + t + k * 7 + s, lo: [0.4 * v, 0.43 * v, 0.38 * v] },
          );
        }
  }
  const e = MOLE[MOLE.length - 1],
    x = e[0] - O[0],
    z = e[1] - O[1];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    g.blob([x + Math.sin(a) * 3.6, 1.1, z + Math.cos(a) * 3.6], [1.0, 0.8, 0.9], 1, [0.6, 0.58, 0.55], 0, { bump: 0.5, flat: 1, seed: i });
  }
  g.cyl([x, 0.5, z], [x, 2.3, z], 1.25, 1.1, 12, C.stone);
  g.cyl([x, 2.3, z], [x, 4.6, z], 0.62, 0.48, 12, [0.24, 0.56, 0.44]);
  g.cyl([x, 4.6, z], [x, 4.72, z], 0.74, 0.74, 12, SEA.white);
  g.box(x, 4.72, z, 0.52, 0.62, 0.52, [0.66, 1, 0.78], MAT.GLOW);
  g.cyl([x, 5.34, z], [x, 5.8, z], 0.56, 0.04, 12, [0.24, 0.56, 0.44]);
  return g.build();
}

/* where everything stands. rot: the way the front looks (0 south, 1.57 east) */
const E_ = Math.PI / 2,
  HOUSES = [
    {
      at: [1087, -252],
      rot: E_,
      w: 7.0,
      d: 5.4,
      h: 3.3,
      rh: 2.2,
      wall: SEA.white,
      roof: SEA.slate,
      shut: SEA.navy,
      doorC: SEA.navy,
      door: -1.9,
      win: [
        [1.0, 1.4],
        [2.6, 1.4],
      ],
      chim: 2.3,
      sign: 'anchor',
    },
    {
      at: [1076, -229],
      rot: E_ - 0.06,
      w: 9.4,
      d: 7.0,
      h: 5.6,
      rh: 3.0,
      wall: SEA.must,
      roof: SEA.tile,
      shut: [0.3, 0.46, 0.4],
      doorC: [0.3, 0.46, 0.4],
      door: 0,
      win: [
        [-3.0, 1.4],
        [3.0, 1.4],
        [-3.0, 4.0],
        [0, 4.0],
        [3.0, 4.0],
      ],
      chim: 3.2,
      up: 1,
      sign: 'mug',
    },
    {
      at: [1084, -194],
      rot: E_ + 0.05,
      w: 6.4,
      d: 5.4,
      h: 5.0,
      rh: 2.4,
      wall: SEA.coral,
      roof: SEA.slate,
      shut: SEA.white,
      doorC: SEA.navy,
      door: 1.6,
      win: [
        [-1.2, 1.4],
        [-1.6, 3.7],
        [1.4, 3.7],
      ],
      chim: -2.0,
    },
    {
      at: [1070, -186.5],
      rot: Math.PI + 0.1,
      w: 6.0,
      d: 5.0,
      h: 3.2,
      rh: 2.3,
      wall: SEA.blue,
      roof: SEA.tile,
      shut: SEA.white,
      doorC: C.must,
      door: -1.4,
      win: [[1.4, 1.4]],
      chim: 1.8,
      up: 1,
    },
    {
      at: [1056, -178.5],
      rot: Math.PI - 0.28,
      w: 6.4,
      d: 5.0,
      h: 3.1,
      rh: 2.2,
      wall: SEA.white,
      roof: SEA.tileD,
      shut: C.red,
      doorC: C.red,
      door: 1.5,
      win: [[-1.3, 1.4]],
      chim: -2.0,
    },
    {
      at: [1062, -224],
      rot: 0.35,
      w: 6.0,
      d: 5.2,
      h: 3.2,
      rh: 2.4,
      wall: SEA.mint,
      roof: SEA.slate,
      shut: SEA.white,
      doorC: C.red,
      door: -1.4,
      win: [[1.4, 1.4]],
      chim: 1.9,
      up: 1,
    },
    {
      at: [1064, -246],
      rot: E_ - 0.2,
      w: 6.2,
      d: 5.0,
      h: 3.2,
      rh: 2.3,
      wall: SEA.rose,
      roof: SEA.tileD,
      shut: SEA.navy,
      doorC: SEA.navy,
      door: 1.4,
      win: [[-1.4, 1.4]],
      chim: -1.9,
    },
    {
      at: [1050, -236],
      rot: 0.9,
      w: 5.6,
      d: 4.8,
      h: 3.0,
      rh: 2.2,
      wall: SEA.white,
      roof: SEA.slate,
      shut: [0.3, 0.46, 0.4],
      doorC: C.must,
      door: 0,
      win: [
        [-1.9, 1.4],
        [1.9, 1.4],
      ],
      box: 0,
      chim: 1.6,
    },
    {
      at: [1088, -267],
      rot: E_ + 0.3,
      w: 4.2,
      d: 3.8,
      h: 2.7,
      rh: 1.9,
      wall: [0.36, 0.27, 0.22],
      roof: [0.3, 0.26, 0.25],
      trim: [0.28, 0.21, 0.17],
      doorC: [0.5, 0.36, 0.26],
      door: 0,
      win: [],
      side: 0,
      chim: 1.2,
      smoke: 1,
    },
  ];
function fixedPort() {
  const stand = (m, x, z, y, rot, R, far) => W.fixed.push({ m, x, z, y, rot, R, far }),
    wall = (x, z, rot, w, d) => W.stWalls.push({ x, z, rot, w, d });
  PORTM.lamps = [];
  const q = BRIDGES.find((b) => b.deck);
  stand(buildQuay(), QUAY.x, QUAY.z, 0, 0, 52, 1100);
  q.lamps = quayLamps;
  stand(buildMole(), 1140, -198, 0, 0, 40, 1100);
  for (const h of HOUSES) {
    const g = new Geo(),
      [x, z] = h.at,
      y = townY(x);
    seaHouse(g, h);
    if (h.sign) {
      const X = h.w / 2 - 0.4,
        Y = 2.85,
        Z = h.d / 2;
      g.beam([X, Y + 0.62, Z], [X, Y + 0.62, Z + 1.15], 0.07, SEA.tar);
      g.box(X, Y - 0.28, Z + 0.68, 0.07, 0.78, 0.86, SEA.navy);
      for (const s of [-1, 1])
        if (h.sign === 'mug') {
          g.cyl([X + s * 0.06, Y - 0.12, Z + 0.64], [X + s * 0.06, Y + 0.26, Z + 0.64], 0.15, 0.17, 8, C.must);
          g.blob([X + s * 0.06, Y + 0.28, Z + 0.64], [0.1, 0.07, 0.19], 1, SEA.white);
        } else {
          g.box(X + s * 0.05, Y - 0.14, Z + 0.68, 0.04, 0.46, 0.06, SEA.white);
          g.box(X + s * 0.05, Y + 0.22, Z + 0.68, 0.04, 0.05, 0.3, SEA.white);
          g.box(X + s * 0.05, Y - 0.16, Z + 0.68, 0.04, 0.06, 0.4, SEA.white);
        }
    }
    if (h.sign === 'anchor') {
      flag(g, -h.w / 2 - 0.7, 0, h.d / 2 + 0.4, [0.24, 0.5, 0.6], SEA.white, 7);
      g.box(h.w / 2 + 1.3, 0, 1.2, 0.14, 2.0, 0.14, C.timber);
      g.box(h.w / 2 + 1.3, 0, 2.9, 0.14, 2.0, 0.14, C.timber);
      g.box(h.w / 2 + 1.3, 0.95, 2.05, 0.1, 1.0, 1.7, C.timberL);
      for (const [a, b] of [
        [1.35, 1.7],
        [1.15, 2.3],
        [1.5, 2.55],
      ])
        g.box(h.w / 2 + 1.36, a, b, 0.04, 0.36, 0.3, C.cream);
    }
    if (h.sign === 'mug') {
      for (const s of [-1, 1]) {
        g.box(s * 3.1, 0.42, h.d / 2 + 1.5, 1.9, 0.08, 0.8, C.timberL);
        g.box(s * 3.1, 0, h.d / 2 + 1.5, 0.3, 0.42, 0.5, C.timber);
        for (const k of [-0.75, 0.75]) g.box(s * 3.1, 0.2, h.d / 2 + 1.5 + k, 1.9, 0.07, 0.3, C.timberL);
        g.cyl([s * 3.1 - 0.3, 0.5, h.d / 2 + 1.5], [s * 3.1 - 0.3, 0.7, h.d / 2 + 1.5], 0.08, 0.09, 7, C.must);
      }
      barrel(g, 4.9, h.d / 2 - 0.3);
    }
    stand(g.build(), x, z, y, h.rot, 9, 1100);
    wall(x, z, h.rot, h.w / 2 + 0.1, h.d / 2 + 0.1);
    if (h.chim) {
      const s = Math.sin(h.rot),
        c = Math.cos(h.rot),
        u = h.chim,
        v = -h.d * 0.225;
      PORTM.smoke.push([x + c * u + s * v, y + h.h + h.rh + 1.9, z - s * u + c * v, h.smoke ? 1 : 0]);
    }
  }
  stand(buildFishMarket(), 1089.5, -238.5, townY(1089.5), E_, 7, 700);
  wall(1089.8, -238.5, E_, 3.8, 0.75);
  stand(buildYard(), 1086, -178.5, townY(1086), E_ * 0.9, 7, 700);
  wall(1084.2, -178.8, E_ * 0.9, 4, 0.4);
  stand(lighthouse(), LIGHT.x, LIGHT.z, LIGHT.y, -0.55, 12, 3200);
  W.stWalls.push({ x: LIGHT.x, z: LIGHT.z, rot: 0.3, w: 2.5, d: 2.5 });
  {
    const s = Math.sin(-0.55),
      c = Math.cos(-0.55);
    wall(LIGHT.x - 4.6 * c - 0.6 * s, LIGHT.z + 4.6 * s - 0.6 * c, -0.43, 2.4, 2.2);
  }
  /* a swimmer cannot come up through the quay */ W.stWalls.push({ x: QUAY.x + 0.4, z: QUAY.z, rot: 0, w: 4.6, d: QUAY.L / 2, y: 1.1 });
  /* little flags over the street, a paddock for visitors' horses, and slipway timbers */
  {
    const g = new Geo(),
      PEN = [C.red, C.must, SEA.white, [0.24, 0.5, 0.6]],
      line = (a, b, n = 12) => {
        const P = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 1.0 * 4 * t * (1 - t) * 0.5, lerp(a[2], b[2], t)];
        for (let i = 0; i < n; i++) {
          const p = P(i / n),
            q = P((i + 1) / n),
            m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.42, (p[2] + q[2]) / 2];
          g.cyl(p, q, 0.014, 0.014, 4, SEA.tar, 0, false);
          g.tri(p, q, m, PEN[i % 4], MAT.CLOTH);
          g.tri(q, p, m, PEN[i % 4], MAT.CLOTH);
        }
      },
      at = (x, y, z) => [x - 1080, y, z + 210];
    line(at(1079.6, 8.6, -224), at(1086.8, 7.7, -197));
    line(at(1079.4, 8.2, -233), at(1089.4, 6.0, -249));
    line(at(1067, 6.9, -221.6), at(1071, 6.9, -204));
    const py = (x, z) => hAt(x + 1080, z - 210),
      r = rng(303),
      way = smoothLine(
        [
          [1040, -181],
          [1062, -194],
          [1082, -206],
          [1097, -211],
        ],
        1.05,
      );
    for (let i = 1; i < way.length - 1; i++) {
      const a = way[i - 1],
        b = way[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        px = -(b[1] - a[1]) / l,
        pz = (b[0] - a[0]) / l,
        W0 = 2.6 + sstep(1078, 1094, way[i][0]) * 2.6,
        n = Math.round((W0 * 2) / 1.02);
      for (let k = 0; k < n; k++) {
        const q = -W0 + ((k + 0.5 + (i % 2) * 0.5) * W0 * 2) / n + (r() - 0.5) * 0.12,
          x = way[i][0] + px * q,
          z = way[i][1] + pz * q,
          v = 0.86 + r() * 0.26;
        if ((Math.abs(q) > W0 - 0.6 && r() < 0.4) || x > 1096.6) continue;
        g.push(M4.chain(M4.t(x - 1080, hAt(x, z) - 0.1, z + 210), M4.ry(Math.atan2(px, pz) + (r() - 0.5) * 0.12), M4.rz(0)));
        g.box(0, 0, 0, 0.94 + r() * 0.08, 0.15 + r() * 0.02, 0.92 + r() * 0.08, [0.7 * v, 0.66 * v, 0.58 * v], 0, 0.93);
        g.pop();
      }
    }
    fenceRun(
      g,
      [
        [-46, -2],
        [-34, -2],
        [-34, -13],
        [-46, -13],
        [-46, -6],
      ],
      py,
      1.15,
    );
    hayBale(g, -43.6, py(-43.6, -11.4), -11.4);
    hayBale(g, -42.3, py(-42.3, -11.6), -11.6, 0.2);
    g.box(-37.5, py(-37.5, -11.6), -11.6, 2.6, 0.55, 0.7, C.timberL);
    g.blob([-37.5, py(-37.5, -11.6) + 0.45, -11.6], [1.1, 0.22, 0.28], 1, C.hay);
    for (let i = 0; i < 9; i++) {
      const x = 16 + i * 2.6;
      g.box(x, hAt(x + 1080, -180) - 0.06, 30, 0.34, 0.2, 5.6, i > 5 ? [0.34, 0.36, 0.28] : C.timber);
    }
    for (const s of [-1.5, 1.5])
      g.beam([15, hAt(1095, -180) + 0.14, 30 + s], [38, hAt(1118, -180) + 0.14, 30 + s], 0.2, [0.46, 0.36, 0.28]);
    stand(g.build(), 1080, -210, 0, 0, 50, 700);
  }
  buildBoats();
  buildTrove();
  buildFolk();
  PORTM.on = lampGlass(1);
  PORTM.off = lampGlass(0);
  MESH.hay =
    MESH.hay ||
    (() => {
      const g = new Geo();
      hayBale(g, 0, 0, 0);
      return g.build();
    })();
  for (const [n, w] of [
    ['gullU', 0.3],
    ['gullD', -0.12],
    ['gullG', 0.1],
  ]) {
    const g = new Geo(),
      c = [0.97, 0.97, 0.95],
      k = [0.64, 0.7, 0.76],
      t = [0.16, 0.17, 0.2];
    g.blob([0, 0, 0], [0.1, 0.085, 0.25], 1, c);
    g.blob([0, 0.05, 0.24], 0.075, 1, c);
    g.box(0, 0.035, 0.33, 0.03, 0.03, 0.09, [0.98, 0.74, 0.24]);
    g.quad2([-0.05, 0.02, -0.2], [0.05, 0.02, -0.2], [0.09, 0.03, -0.38], [-0.09, 0.03, -0.38], c, 0);
    for (const m of [1, -1]) {
      g.quad2([m * 0.07, 0.05, 0.13], [m * 0.42, 0.05 + w * 0.62, 0.15], [m * 0.42, 0.05 + w * 0.62, -0.06], [m * 0.07, 0.05, -0.12], k, 0);
      g.quad2(
        [m * 0.42, 0.05 + w * 0.62, 0.15],
        [m * 0.78, 0.05 + w, 0.02],
        [m * 0.76, 0.05 + w, -0.08],
        [m * 0.42, 0.05 + w * 0.62, -0.06],
        k,
        0,
      );
      g.quad2(
        [m * 0.74, 0.052 + w * 0.96, 0.035],
        [m * 0.9, 0.05 + w * 1.05, -0.04],
        [m * 0.86, 0.05 + w * 1.05, -0.09],
        [m * 0.74, 0.052 + w * 0.96, -0.075],
        t,
        0,
      );
    }
    MESH[n] = g.build();
  }
  {
    const g = new Geo(),
      c = [0.97, 0.97, 0.95];
    g.blob([0, 0.2, 0], [0.1, 0.1, 0.22], 1, c);
    g.blob([0, 0.2, -0.06], [0.105, 0.085, 0.2], 1, [0.64, 0.7, 0.76]);
    g.blob([0, 0.36, 0.15], 0.075, 1, c);
    g.box(0, 0.33, 0.24, 0.03, 0.03, 0.09, [0.98, 0.74, 0.24]);
    g.box(0, 0.19, -0.3, 0.07, 0.03, 0.16, [0.16, 0.17, 0.2]);
    for (const m of [-0.045, 0.045]) {
      g.cyl([m, 0, 0.02], [m, 0.12, 0.02], 0.01, 0.01, 4, [0.96, 0.64, 0.3]);
      g.blob([m + (m > 0 ? 0.02 : -0.02), 0.37, 0.2], 0.012, 0, [0.1, 0.1, 0.1]);
    }
    MESH.gullS = g.build();
  }
}
const PORTM = { on: null, off: null, smoke: [] };

/* ---------- alive ---------- */
const lit = () => G && (G.qd.includes('p_lens') || (G.q.p_lens || [])[2] > 0),
  portD = () => Math.hypot(G.p.x - 1095, G.p.z + 225);
/* what lies at the piers: mesh, x, z, heading, how it rides, how far to draw it */
const FLEET = [
  ['smack', 1122, -233.2, E_, 1, 7],
  ['smack2', 1121, -207.4, -E_, 0.9, 7],
  ['skiff', 1136.5, -234.2, E_ + 0.1, 1.7, 4],
  ['dinghy', 1112.5, -216.0, E_ - 0.12, 1.8, 4],
  ['skiff', 1150, -262, 2.2, 1.7, 4],
];
function portItems(I) {
  const d = portD(),
    on = lit();
  if (d < 3200) I.push({ m: on ? PORTM.on : PORTM.off, x: LIGHT.x, y: LIGHT.y, z: LIGHT.z, rot: 0, far: 22 });
  if (d > 900) return;
  const T = W.t,
    wind = Math.min(2.2, W.wx.gust),
    ride = (m, x, z, rot, k, far) => {
      const a = (0.02 + 0.012 * wind) * k * Math.sin(T * 1.15 + x),
        s = Math.cos(rot),
        c = -Math.sin(rot);
      I.push({
        m,
        x,
        y: (0.05 + 0.03 * wind) * Math.sin(T * 0.9 + z) + 0.02,
        z,
        rot: rot + 0.02 * Math.sin(T * 0.43 + x),
        tip: [s, c, Math.sin(a), Math.cos(a)],
        pv: [0, 0, 0, 1],
        mv: [0, 0, 0],
        far,
        sh: d < 90,
      });
    };
  for (const [m, x, z, r, k, f] of FLEET) ride(MESH[m], x, z, r, k, f);
  if (G.qd.includes('p_hull')) ride(MESH.petrel, 1127, -245.2, E_, 0.7, 12);
  else
    I.push({
      m: MESH.petrel0,
      x: SLIP.x - 1,
      y: hAt(SLIP.x - 1, SLIP.z) + 1.9,
      z: SLIP.z,
      rot: E_,
      tip: [1, 0, 0.138, 0.99],
      pv: [0, 0, 0, 1],
      mv: [0, 0, 0],
      far: 9,
      sh: d < 90,
    });
  for (const q of W.gulls)
    if (!q.gone)
      I.push({
        m: q.st === 'sit' ? MESH.gullS : MESH[['gullG', 'gullU', 'gullG', 'gullD'][q.flap > 0 ? Math.floor(q.ph) % 4 : 0]],
        x: q.x,
        y: q.y,
        z: q.z,
        rot: q.yaw,
        s: 1.25,
        sh: q.st === 'sit' && d < 80,
      });
}
const PERCH = [
  [1107.6, 2.98, -240.05],
  [1143.4, 2.98, -235.95],
  [1106.2, 3.08, -252],
  [1106.2, 3.08, -192],
  [1132.4, 2.98, -209.95],
  [1157, 5.8, -224],
  [1080, 10.2, -229],
];
W.gulls = [];
let gullT = 3,
  seaT = 0,
  seaV = 0,
  seaW = 0;
/* how loud the surf is here: 1 on the beach, 0 out of earshot. Only the sea has waves */
function seaNear(dt) {
  if ((seaT -= dt) < 0) {
    seaT = 0.5;
    const p = G.p;
    seaW = 0;
    if (Math.hypot(p.x, p.z) > 1000)
      for (const [R0, v] of [
        [6, 1],
        [14, 0.82],
        [26, 0.55],
        [42, 0.32],
        [62, 0.15],
      ]) {
        for (let i = 0; i < 10 && !seaW; i++) {
          const a = (i / 10) * TAU,
            x = p.x + Math.sin(a) * R0,
            z = p.z + Math.cos(a) * R0;
          if (hAt(x, z) < -0.7 && Math.hypot(x, z) > 1040) seaW = v;
        }
        if (seaW) break;
      }
  }
  return (seaV = damp(seaV, seaW, 1.2, dt));
}
function portStep(dt) {
  const d = portD(),
    p = G.p;
  if (d > 420) {
    W.gulls.length = 0;
    return;
  }
  if (!W.gulls.length)
    for (let i = 0; i < 9; i++)
      W.gulls.push(
        i < 5
          ? { st: 'sit', i, x: PERCH[i][0], y: PERCH[i][1], z: PERCH[i][2], yaw: Math.random() * TAU, T: 0 }
          : {
              st: 'fly',
              i,
              cx: 1118 + R1() * 40,
              cz: -225 + R1() * 60,
              r: 12 + Math.random() * 22,
              h: 11 + Math.random() * 12,
              a: Math.random() * TAU,
              w: (Math.random() < 0.5 ? -1 : 1) * (0.22 + Math.random() * 0.14),
              x: 0,
              y: 14,
              z: 0,
              yaw: 0,
              flap: 0,
              ph: 0,
            },
      );
  const foul = W.wx.rain > 0.5 || W.hour > 20.5 || W.hour < 5;
  for (const q of W.gulls) {
    q.gone = foul && q.st === 'fly';
    if (q.st === 'sit') {
      if (Math.random() < dt * 0.25) q.yaw += R1() * 1.6;
      if (Math.hypot(q.x - p.x, q.z - p.z) < 5.5 && !foul) {
        q.st = 'fly';
        q.cx = q.x + R1() * 20;
        q.cz = q.z + R1() * 20;
        q.r = 10 + Math.random() * 14;
        q.h = 9 + Math.random() * 8;
        q.a = Math.atan2(q.x - q.cx, q.z - q.cz);
        q.w = 0.3;
        q.flap = 2.5;
        q.ph = 0;
        q.back = 25 + Math.random() * 30;
        snd('gull', 0.7);
        snd('flap', 0.5);
      }
      continue;
    }
    q.a += q.w * dt;
    const X = q.cx + Math.sin(q.a) * q.r,
      Z = q.cz + Math.cos(q.a) * q.r,
      Y = q.h + Math.sin(W.t * 0.31 + q.i) * 2.4;
    if (!q.x) {
      q.x = X;
      q.z = Z;
      q.y = Y;
    }
    const ox = q.x,
      oz = q.z;
    q.x = damp(q.x, X, 1.4, dt);
    q.z = damp(q.z, Z, 1.4, dt);
    q.y = damp(q.y, Y, 0.8, dt);
    if (Math.hypot(q.x - ox, q.z - oz) > 0.001) q.yaw = dampAng(q.yaw, Math.atan2(q.x - ox, q.z - oz), 4, dt);
    q.flap = q.flap > 0 ? q.flap - dt : Math.random() < dt * 0.22 ? 1.2 + Math.random() : 0;
    q.ph += dt * 13;
    if (q.back && (q.back -= dt) < 0) {
      const s = PERCH[q.i];
      if (Math.hypot(s[0] - p.x, s[2] - p.z) > 16) {
        q.st = 'sit';
        [q.x, q.y, q.z] = s;
        q.back = 0;
      } else q.back = 6;
    }
  }
  if (d < 130 && !foul && (gullT -= dt) < 0) {
    gullT = 4 + Math.random() * 9;
    snd('gull', 0.55 * (1 - d / 150));
  }
  if (d < 200)
    for (const [x, y, z, k] of PORTM.smoke)
      if (Math.random() < dt * (k ? 3.2 : 0.9))
        part(
          x + R1() * 0.2,
          y,
          z + R1() * 0.2,
          W.wx.wind[0] * 0.5 + R1() * 0.2,
          0.8 + Math.random() * 0.4,
          W.wx.wind[1] * 0.5 + R1() * 0.2,
          0.34 + Math.random() * 0.3,
          k ? [0.8, 0.8, 0.82] : [0.9, 0.9, 0.92],
          4 + Math.random() * 2,
          0.28,
          -0.05,
        );
}
/* the beam, and a star of light at the top of the tower */
function lightGlow(o) {
  W.beams = [];
  if (!lit()) return;
  const n = Math.max(sstep(18.2, 19.6, W.hour) + 1 - sstep(5, 6.6, W.hour), W.wx.fog * 0.8, W.wx.rain * 0.5),
    d = portD();
  if (n < 0.05 || d > 1700) return;
  const y = LIGHT.y + 17.5,
    a0 = W.t * 0.42,
    e = cam.eye,
    to = Math.atan2(e[0] - LIGHT.x, e[2] - LIGHT.z),
    near_ = clamp(1.6 - d / 1000, 0.5, 1);
  o.push(
    { x: LIGHT.x, y, z: LIGHT.z, s: 2.6, c: [1, 0.93, 0.66], a: 0.5 * n, l: 1, L: 1 },
    { x: LIGHT.x, y, z: LIGHT.z, s: 7 + d * 0.006, c: [1, 0.86, 0.55], a: 0.13 * n, l: 1, L: 1 },
  );
  for (const k of [0, Math.PI]) {
    const a = a0 + k,
      g = Math.max(0, Math.cos(angDiff(a, to))) ** 60;
    if (g > 0.05) o.push({ x: LIGHT.x, y, z: LIGHT.z, s: 3 + d * 0.018 * g, c: [1, 0.97, 0.82], a: 0.75 * g * n, l: 1, L: 1 });
    W.beams.push([LIGHT.x, y, LIGHT.z, a, 0.34 * n * near_]);
  }
}
function portCtx(add) {
  const q = G.q.p_lens;
  if (q && goalMet(QM.p_lens, 1) && !goalMet(QM.p_lens, 2)) {
    const s = Math.sin(-0.55),
      c = Math.cos(-0.55),
      x = LIGHT.x + s * 3.9,
      z = LIGHT.z + c * 3.9,
      d = Math.hypot(x - G.p.x, z - G.p.z);
    if (d < (W.ride ? 6 : 3.4)) add(0.1, 'Light the lamp', lightLamp, x, LIGHT.y + 2, z, { hot: 1 });
  }
}
/* the moment it comes on: dusk, and the camera steps back to look */
function lightLamp() {
  if (W.ride) dismount();
  UI.fade(() => {
    ev('lit');
    W.hour = W.hour > 6 && W.hour < 19.3 ? 19.6 : W.hour;
    const p = G.p;
    p.x = LIGHT.x - 14;
    p.z = LIGHT.z + 15;
    p.y = groundAt(p.x, p.z);
    p.fl0 = undefined;
    p.yaw = Math.atan2(LIGHT.x - p.x, LIGHT.z - p.z);
    snd('win');
    let t = 0;
    W.camFn = (dt) => {
      t += dt;
      const a = 2.5 + t * 0.035,
        D = 30 + t * 1.6;
      cam.eye = [LIGHT.x + Math.sin(a) * D, LIGHT.y + 21 + t * 1.3, LIGHT.z + Math.cos(a) * D];
      cam.eye[1] = Math.max(cam.eye[1], hAt(cam.eye[0], cam.eye[2]) + 7.5);
      cam.tgt = [LIGHT.x, LIGHT.y + 11.5, LIGHT.z];
      cam.fov = 0.95;
      if (t > 6.5 || (t > 1 && stick()[2] > 0.3)) {
        W.camFn = null;
        W.fx = null;
        W.clear = null;
        cam.yaw = p.yaw;
      }
    };
    W.clear = [0, -999, 0];
    UI.banner('The lamp is lit', 'You can see it from half the island.');
    save();
  });
}
/* the people of the harbour. Wilma comes to stay once she has seen the sea */
function townFolk() {
  const pan = () => ({
      sneak: 0,
      stoop: 0,
      lean: 0,
      twist: 0,
      roll: 0,
      look: 0,
      nod: 0,
      ride: 0,
      rein: 0,
      reach: 0,
      arm: 0,
      act: 0,
      jump: 0,
    }),
    man = (npc, look, x, z, yaw, o = {}) => ({
      npc,
      look,
      x,
      z,
      y: groundAt(x, z),
      yaw,
      v: 0,
      ph: 0,
      t: Math.random() * 9,
      an: pan(),
      ...o,
    });
  W.people = W.people.filter((n) => !n.look);
  W.people.push(
    man('port', 'ines', 1096.6, -250.4, E_),
    man('perla', 'perla', 1095.2, -236.4, E_),
    man('joss', 'joss', 1094.2, -184.6, 1.1),
  );
  if (G.qd.includes('w_ride') || (G.q.w_ride && goalMet(QM.w_ride, 1)))
    W.people.push(man('wilma', 'wilma', QUAY.x + 1.62, QUAY.z + BENCHES[0], E_, { sit: 0.43 }));
  W.all = W.people;
}
