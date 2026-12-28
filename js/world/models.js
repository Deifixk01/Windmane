'use strict';
/* models.js — every mesh in the game, built from code: people, plants, buildings. The horses are in horse.js. */

/* ---------- people ---------- */
const PB = 11;
function buildPerson(c) {
  const s = new Skin(),
    H3 = hex,
    box = [
      [-0.5, -0.02, -0.3],
      [0.5, 1.85, 0.3],
    ];
  const Q_ = c.q || 1,
    S = (pr, col, cell = 0.026, b = box) => s.sdf(pr, b[0], b[1], cell * Q_, 0, H3(col)); // q: above 1 is quicker to build and a little coarser
  S(
    [
      { a: [0, 0.93, 0], b: [0, 0.88, 0], r0: 0.125, r1: 0.13, sx: 1.18, bone: 0, k: 0.05 },
      { mir: 1, a: [0.085, 0.86, 0], b: [0.095, 0.48, 0.008], r0: 0.092, r1: 0.064, bone: [7, 9], k: 0.05 },
      { mir: 1, a: [0.095, 0.48, 0.008], b: [0.095, 0.28, 0], r0: 0.064, r1: 0.056, bone: [8, 10], k: 0.02 },
    ],
    c.trousers,
  );
  S(
    [
      { mir: 1, a: [0.095, 0.36, -0.004], b: [0.095, 0.09, -0.012], r0: 0.074, r1: 0.06, bone: [8, 10], k: 0.04 },
      { mir: 1, a: [0.095, 0.055, 0], b: [0.098, 0.045, 0.125], r0: 0.058, r1: 0.046, bone: [11, 12], k: 0.04 },
    ],
    c.boots,
  );
  S(
    [
      { a: [0, 0.98, 0], b: [0, 1.05, 0], r0: 0.125, r1: 0.125, sx: 1.12, bone: 0, k: 0.05 },
      { a: [0, 1.08, 0], b: [0, 1.29, -0.012], r0: 0.13, r1: 0.14, sx: 1.16, bone: 1, k: 0.05 },
      {
        mir: 1,
        a: [0.165, 1.335, -0.01],
        b: [0.235, 1.09, -0.012],
        r0: c.poncho ? 0.034 : 0.062,
        r1: c.coat ? 0.056 : 0.05,
        bone: [3, 5],
        k: 0.04,
      },
      { mir: 1, a: [0.235, 1.09, -0.012], b: [0.275, 0.87, 0.02], r0: 0.05, r1: 0.046, bone: [4, 6], k: 0.02 },
    ],
    c.coat || c.shirt,
  );
  S([{ mir: 1, a: [0.282, 0.83, 0.026], b: [0.288, 0.79, 0.036], r0: 0.042, r1: 0.036, bone: [4, 6] }], c.glove, 0.02);
  S(
    [
      { a: [0, 1.34, -0.01], b: [0, 1.45, 0], r0: 0.055, r1: 0.05, bone: 2, k: 0.04 },
      { a: [0, 1.545, 0.005], b: [0, 1.555, 0], r0: 0.118, r1: 0.118, sx: 0.93, bone: 2, k: 0.04 },
      { a: [0, 1.475, 0.035], b: [0, 1.46, 0.045], r0: 0.078, r1: 0.062, bone: 2, k: 0.06 },
      { a: [0, 1.525, 0.125], b: [0, 1.508, 0.136], r0: 0.011, r1: 0.016, bone: 2, k: 0.03 },
      { mir: 1, a: [0.112, 1.53, 0], b: [0.114, 1.51, 0], r0: 0.022, r1: 0.018, sx: 0.6, bone: 2, k: 0.02 },
    ],
    c.skin,
    0.018,
  );
  S(
    [
      { a: [0, 1.585, -0.028], b: [0, 1.53, -0.055], r0: 0.126, r1: 0.112, bone: 2, k: 0.05 },
      { mir: 1, a: [0.095, 1.57, 0.035], b: [0.106, 1.48, 0.015], r0: 0.034, r1: 0.02, bone: 2, k: 0.04 },
      { mir: 1, a: [0.02, 1.655, 0.075], b: [0.075, 1.6, 0.085], r0: 0.035, r1: 0.028, bone: 2, k: 0.05 },
    ],
    c.hair,
    0.02,
  );
  const hs = c.hs || (c.braid ? 'braid' : 'short');
  if (hs === 'long')
    s.tube(
      [
        [1.55, -0.1, 0.105, 0.05],
        [1.46, -0.115, 0.125, 0.055],
        [1.36, -0.125, 0.13, 0.05],
        [1.26, -0.15, 0.118, 0.04],
        [1.18, -0.16, 0.07, 0.022],
        [1.15, -0.16, 0.02, 0.01],
      ].map(([y, z, x, d], i) => ({
        c: [0, y, z],
        r: [x, d],
        w:
          i < 2
            ? [[2, 1]]
            : [
                [2, 0.3],
                [1, 0.7],
              ],
      })),
      12,
      0,
      H3(c.hair),
    );
  if (hs === 'bun') {
    s.ball([0, 1.6, -0.155], 0.068, [[2, 1]], 0, H3(c.hair), 2);
    s.ball([0, 1.6, -0.115], [0.055, 0.05, 0.03], [[2, 1]], 0, H3(c.band || c.boots), 1);
  }
  if (hs === 'twin')
    for (const m of [1, -1])
      s.tube(
        [
          [1.47, -0.075, 0.034],
          [1.4, -0.075, 0.04],
          [1.32, -0.02, 0.035],
          [1.24, 0.075, 0.036],
          [1.16, 0.105, 0.03],
          [1.1, 0.11, 0.032],
          [1.04, 0.105, 0.007],
        ].map(([y, z, r], i) => ({
          c: [0.088 * m + (i > 2 ? 0.03 * m : 0), y, z + (c.poncho && i > 2 ? 0.09 : 0)],
          r: [r, r * 0.8],
          w: i < 2 ? [[2, 1]] : [[1, 1]],
        })),
        7,
        0,
        H3(c.hair),
      );
  if (hs === 'braid')
    s.tube(
      [
        [1.5, -0.14, 0.042],
        [1.42, -0.175, 0.05],
        [1.33, -0.19, 0.044],
        [1.24, -0.2, 0.046],
        [1.15, -0.195, 0.038],
        [1.08, -0.19, 0.04],
        [1.0, -0.185, 0.008],
      ].map(([y, z, r], i) => ({ c: [0.012, y, z], r: [r, r * 0.8], w: i < 2 ? [[2, 1]] : [[1, 1]] })),
      7,
      0,
      H3(c.hair),
    );
  for (const m of [1, -1]) {
    s.ball([0.042 * m, 1.535, 0.112], [0.0155, 0.024, 0.01], [[2, 1]], 3, [0.07, 0.05, 0.05], 2);
    s.ball([0.046 * m, 1.539, 0.108], [0.022, 0.026, 0.008], [[2, 1]], 0, [0.97, 0.95, 0.92], 1);
    s.tube(
      [
        { c: [0.022 * m, 1.578, 0.117], r: [0.004, 0.005], w: [[2, 1]] },
        { c: [0.045 * m, 1.585, 0.113], r: [0.005, 0.007], w: [[2, 1]] },
        { c: [0.068 * m, 1.575, 0.1], r: [0.003, 0.004], w: [[2, 1]] },
      ],
      5,
      0,
      H3(c.hair),
    );
  }
  s.ball([0, 1.468, 0.108], [0.02, 0.005, 0.012], [[2, 1]], 0, mix3(H3(c.skin), [0.5, 0.1, 0.1], 0.45), 1);
  const ring = (L, col, seg = 18, zz = -0.012) =>
    s.tube(
      L.map(([y, a, b, z = zz]) => ({ c: [0, y, z], r: [a, b], w: [[2, 1]] })),
      seg,
      0,
      H3(col),
    );
  if (c.hat && c.hk === 'cap') {
    ring(
      [
        [1.6, 0.136, 0.14],
        [1.632, 0.15, 0.15],
        [1.668, 0.135, 0.13],
        [1.69, 0.07, 0.07],
        [1.694, 0.01, 0.01],
      ],
      c.hat,
    );
    s.ball([0, 1.612, 0.13], [0.098, 0.012, 0.07], [[2, 1]], 0, H3(c.band), 2);
  } else if (c.hat && c.hk === 'tall') {
    ring(
      [
        [1.612, 0.2, 0.195],
        [1.622, 0.185, 0.18],
        [1.628, 0.128, 0.132],
        [1.8, 0.12, 0.124],
        [1.835, 0.098, 0.1],
        [1.842, 0.01, 0.01],
      ],
      c.hat,
    );
    ring(
      [
        [1.63, 0.133, 0.137],
        [1.672, 0.129, 0.133],
      ],
      c.band,
      16,
    );
  } else if (c.hat && c.hk === 'knit') {
    ring(
      [
        [1.565, 0.133, 0.138],
        [1.61, 0.137, 0.141],
      ],
      c.band,
    );
    ring(
      [
        [1.606, 0.131, 0.135],
        [1.66, 0.121, 0.124],
        [1.7, 0.08, 0.08],
        [1.715, 0.01, 0.01],
      ],
      c.hat,
    );
    s.ball([0, 1.735, -0.012], 0.036, [[2, 1]], 0, H3(c.band), 1);
  } else if (c.hat && c.hk === 'scarf') {
    ring(
      [
        [1.545, 0.128, 0.134, -0.03],
        [1.6, 0.134, 0.138],
        [1.65, 0.118, 0.12],
        [1.69, 0.06, 0.06],
        [1.694, 0.01, 0.01],
      ],
      c.hat,
    );
    for (const m of [1, -1])
      s.tube(
        [
          [1.53, -0.14, 0.03],
          [1.47, -0.17, 0.034],
          [1.4, -0.19, 0.012],
        ].map(([y, z, r]) => ({ c: [0.03 * m, y, z], r: [r, r * 0.5], w: [[2, 1]] })),
        6,
        0,
        H3(c.band),
      );
  } else if (c.hat && c.hk === 'crown') {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      s.ball(
        [Math.sin(a) * 0.134, 1.622 + Math.cos(a) * 0.008, Math.cos(a) * 0.138 - 0.012],
        i % 2 ? 0.03 : 0.024,
        [[2, 1]],
        0,
        H3(i % 2 ? c.hat : i % 4 ? c.band : '#7fae5a'),
        1,
      );
    }
  } else if (c.hat) {
    s.tube(
      [
        [1.612, 0.262, 0.25],
        [1.622, 0.235, 0.225],
        [1.628, 0.13, 0.135],
        [1.7, 0.118, 0.122],
        [1.742, 0.09, 0.095],
        [1.752, 0.01, 0.01],
      ].map(([y, a, b]) => ({ c: [0, y, -0.012], r: [a, b], w: [[2, 1]] })),
      18,
      0,
      H3(c.hat),
    );
    s.tube(
      [
        [1.628, 0.134, 0.139],
        [1.66, 0.128, 0.133],
      ].map(([y, a, b]) => ({ c: [0, y, -0.012], r: [a, b], w: [[2, 1]] })),
      16,
      0,
      H3(c.band),
    );
  }
  if (c.poncho) {
    const P = (a, col) =>
      s.tube(
        a.map(([y, x, z]) => ({
          c: [0, y, -0.008],
          r: [x, z],
          w:
            y > 1.3
              ? [[1, 1]]
              : [
                  [1, 0.82],
                  [0, 0.18],
                ],
        })),
        20,
        11,
        H3(col),
      );
    P(
      [
        [1.425, 0.08, 0.084],
        [1.395, 0.15, 0.125],
        [1.345, 0.238, 0.172],
        [1.24, 0.284, 0.212],
        [1.12, 0.3, 0.23],
      ],
      c.poncho,
    );
    P(
      [
        [1.12, 0.301, 0.231],
        [1.06, 0.313, 0.242],
      ],
      c.trim,
    );
    P(
      [
        [1.06, 0.314, 0.243],
        [1.02, 0.322, 0.25],
      ],
      c.poncho,
    );
    s.tube(
      [
        [1.44, 0.07, 0.072],
        [1.4, 0.094, 0.092],
        [1.375, 0.115, 0.105],
      ].map(([y, x, z]) => ({ c: [0, y, 0], r: [x, z], w: [[1, 1]] })),
      14,
      0,
      H3(c.scarf),
    );
  } else if (c.coat) {
    const P = (a, col) =>
      s.tube(
        a.map(([y, x, z, w = 0.5]) => ({
          c: [0, y, -0.006],
          r: [x, z],
          w:
            y > 1.02
              ? [[1, 1]]
              : [
                  [0, 1 - w],
                  [7, w / 2],
                  [9, w / 2],
                ],
        })),
        20,
        0,
        H3(col),
      );
    P(
      [
        [1.415, 0.088, 0.088],
        [1.385, 0.15, 0.12],
        [1.33, 0.196, 0.146],
        [1.2, 0.178, 0.15],
        [1.03, 0.158, 0.14],
        [0.94, 0.172, 0.152, 0.1],
        [0.8, 0.2, 0.17, 0.5],
        [0.66, 0.216, 0.184, 0.8],
      ],
      c.coat,
    );
    P(
      [
        [0.665, 0.217, 0.185, 0.8],
        [0.61, 0.222, 0.19, 0.85],
      ],
      c.trim,
    );
    s.tube(
      [
        [1.44, 0.072, 0.074],
        [1.405, 0.098, 0.096],
        [1.38, 0.112, 0.102],
      ].map(([y, x, z]) => ({ c: [0, y, 0], r: [x, z], w: [[1, 1]] })),
      14,
      0,
      H3(c.trim),
    );
    for (const y of [1.3, 1.2, 1.1]) s.ball([0.045, y, 0.148 - (1.3 - y) * 0.03], 0.012, [[1, 1]], 0, H3(c.trim), 1);
  } else if (c.trim)
    s.sdf(
      [{ a: [0, 0.9, 0.02], b: [0, 1.24, 0.03], r0: 0.138, r1: 0.118, sx: 1.12, bone: 1, k: 0.02 }],
      [-0.3, 0.6, 0],
      [0.3, 1.4, 0.3],
      0.03,
      0,
      H3(c.trim),
    );
  s.tube(
    [
      [0.99, 0.15, 0.134],
      [0.955, 0.152, 0.136],
    ].map(([y, x, z]) => ({ c: [0, y, 0], r: [x, z], w: [[0, 1]] })),
    14,
    0,
    H3(c.boots),
  );
  return s.build();
}
const PEOPLE = {
  rider: {
    trousers: '#3d5a66',
    boots: '#6e4630',
    shirt: '#efe4cb',
    glove: '#8a5a3a',
    skin: '#c98f68',
    hair: '#4a2a22',
    braid: 1,
    hat: '#e3c57e',
    band: '#b5482f',
    poncho: '#d8952c',
    trim: '#f3e6c4',
    scarf: '#b5482f',
  },
  maren: {
    trousers: '#6a5a7a',
    boots: '#4e3a32',
    shirt: '#d9d2c4',
    glove: '#b98565',
    skin: '#b98565',
    hair: '#d9d6d0',
    braid: 1,
    trim: '#7d4a3a',
  },
  trader: {
    trousers: '#7a5b3a',
    boots: '#4a3a30',
    shirt: '#c25b45',
    glove: '#8f5f42',
    skin: '#8f5f42',
    hair: '#2a2220',
    hat: '#6d8f7a',
    band: '#f0d58a',
    trim: '#e8dcc0',
  },
  keeper: {
    trousers: '#4f6b54',
    boots: '#5b4030',
    shirt: '#e6d3a8',
    glove: '#e0b08c',
    skin: '#e0b08c',
    hair: '#a8562c',
    braid: 1,
    hat: '#8c4a3a',
    band: '#e8c25a',
    trim: '#4b7f86',
  },
};
let PM = {};
/* ---------- posing people ----------
   Legs and arms can either swing freely or be aimed: give a hand or a foot a target and the joint between works itself out. */
const PBM = new Float32Array(24 * 16);
const mixV = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
  at4 = (m, p) => M4.pt(m, p[0], p[1], p[2]);
/* carry the bone a-b onto A-B, turning it so that its rest direction h faces hn */
function aim(a, b, h, A, B, hn) {
  const fr = (p, q, h) => {
      const y = V3.norm(V3.sub(p, q)),
        z = V3.norm(V3.sub(h, V3.mul(y, V3.dot(h, y))));
      return [V3.cross(y, z), y, z];
    },
    R = fr(a, b, h),
    N = fr(A, B, hn),
    m = new Float32Array(16);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] = N[0][r] * R[0][c] + N[1][r] * R[1][c] + N[2][r] * R[2][c];
  for (let r = 0; r < 3; r++) m[12 + r] = A[r] - (m[r] * a[0] + m[4 + r] * a[1] + m[8 + r] * a[2]);
  m[15] = 1;
  return m;
}
/* two bones from H towards T, the joint pushed along `pole` */
function bend2(H, T, l1, l2, pole) {
  const v = V3.sub(T, H),
    d0 = Math.hypot(...v) || 1e-4,
    d = clamp(d0, Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.996),
    u = V3.mul(v, 1 / d0),
    c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1),
    p = V3.norm(V3.sub(pole, V3.mul(u, V3.dot(pole, u))));
  return [V3.add(H, V3.add(V3.mul(u, l1 * c), V3.mul(p, l1 * Math.sqrt(1 - c * c)))), V3.add(H, V3.mul(u, d))];
}
const HIPJ = (m) => [0.088 * m, 0.87, 0],
  KNEE = (m) => [0.095 * m, 0.48, 0.008],
  ANK = (m) => [0.095 * m, 0.09, -0.012],
  SHO = (m) => [0.165 * m, 1.335, -0.01],
  ELB = (m) => [0.235 * m, 1.09, -0.012],
  HAN = (m) => [0.285 * m, 0.81, 0.031],
  BALL = (m) => [0.002 * m, -0.093, 0.1];
/* one stroke: wind up, strike, land, and hold a moment. Returns 0 wound up to 1 landed */
const stroke = (q, at) =>
  q < at - 0.14
    ? 1 - sstep(0.02, at - 0.16, q)
    : q < at
      ? ((q - at + 0.14) / 0.14) ** 2
      : 1 - 0.06 * Math.sin(((q - at) / (1 - at)) * Math.PI);
/* the working poses. q runs 0-1 through each stroke, s is the stroke above. Positions are metres in front of the person */
function workPose(a) {
  const q = clamp(a.t / a.per - Math.min(Math.floor(a.t / a.per), a.n - 1), 0, 1),
    s = stroke(q, a.at),
    B = (x, y, z) => [x, y, z],
    up = sstep(a.at, a.at + 0.34, q),
    dn = sstep(0, a.at - 0.06, q);
  switch (a.k) {
    /* the lower the cut, the deeper the bend. h: how high above the feet the blade has to land */
    case 'axe': {
      const h = clamp(a.h || 1, 0.42, 1.12),
        lo = sstep(1.0, 0.5, h),
        f = lerp(2.0, -0.12, s),
        e = lerp(0.7, lerp(-0.04, -0.2, lo), s);
      return {
        drop: lerp(0.07, lerp(0.07, 0.27, lo), s),
        lean: lerp(0.02, lerp(0.26, 0.58, lo), s),
        twist: lerp(-0.8, 0.34, s),
        dir: [-Math.sin(f) * Math.cos(e), Math.sin(e), Math.cos(f) * Math.cos(e)],
        edge: [Math.cos(f), 0, Math.sin(f)],
        grip: mixV([-0.2, 1.24, 0.06], [0.03, h + lerp(0.02, 0.1, lo), 0.38], s),
        gy: 0.26,
        hold: [0.44, 0.08],
      };
    }
    case 'log':
    case 'pick': {
      const l = a.k === 'log',
        f = lerp(2.35, l ? -0.55 : -0.42, s);
      return {
        drop: lerp(0.03, l ? 0.24 : 0.15, s),
        lean: lerp(-0.16, l ? 0.62 : 0.5, s),
        twist: lerp(-0.16, 0.04, s),
        dir: [-0.05, Math.sin(f), Math.cos(f)],
        edge: [0, -Math.cos(f), Math.sin(f)],
        grip: mixV([-0.04, 1.44, 0.0], [0, l ? 0.74 : 0.84, 0.42], s),
        gy: 0.26,
        hold: [lerp(0.48, 0.34, s), 0.08],
      };
    }
    case 'sickle': {
      const f = lerp(1.15, -0.55, s);
      return {
        drop: 0.34,
        lean: 0.74,
        twist: lerp(-0.35, 0.22, s),
        dir: [-Math.sin(f) * 0.96, -0.22, Math.cos(f) * 0.96],
        edge: [Math.cos(f), 0, Math.sin(f)],
        grip: mixV([-0.42, 0.4, 0.22], [-0.02, 0.32, 0.44], s),
        gy: 0.07,
        hold: [0.07, null],
        L: B(0.13, 0.4, 0.5),
        nod: 0.1,
      };
    }
    case 'pluck':
      return {
        drop: 0.36 * dn * (1 - up * 0.8),
        lean: 0.72 * dn * (1 - up * 0.85),
        R: mixV(mixV(B(-0.22, 0.84, 0.14), B(-0.04, 0.24, 0.46), dn), B(-0.17, 0.84, 0.17), up),
        L: B(0.16, 0.56 + 0.3 * up, 0.3),
        nod: 0.1,
      };
    case 'apple': {
      const l = a.i % 2,
        r = mixV(mixV(B(-0.16, 1.62, 0.28), B(-0.1, 1.88, 0.36), dn), B(-0.18, 0.92, 0.2), up);
      return { drop: -0.035 * dn, lean: -0.1, nod: -0.55, twist: -0.12, R: r, L: B(0.17, 1.74 - 0.03 * Math.sin(q * 12), 0.38) };
    }
    case 'sow':
      return {
        drop: 0.32,
        lean: 0.66,
        twist: lerp(-0.25, 0.2, q),
        R: B(lerp(-0.24, 0.1, sstep(0.2, 0.8, q)), 0.26 + 0.1 * Math.sin(q * Math.PI * 2 + 2), 0.46),
        L: B(0.13, 0.66, 0.2),
        nod: 0.1,
      };
    case 'pull': {
      const h = sstep(a.at - 0.1, a.at + 0.16, q),
        y = lerp(0.17, 0.8, h),
        z = lerp(0.44, 0.36, h);
      return { drop: lerp(0.38, 0.1, h) * dn, lean: lerp(0.76, 0.06, h) * dn, R: B(-0.05, y, z), L: B(0.05, y, z), nod: 0.1 };
    }
    default: {
      const h = sstep(a.at - 0.2, a.at + 0.1, q);
      return {
        drop: lerp(0.22, 0.1, h),
        lean: lerp(0.55, 0.3, h),
        R: B(-0.24, lerp(0.5, 0.84, h), 0.44),
        L: B(0.24, lerp(0.5, 0.84, h), 0.44),
      };
    }
  }
}
function posePerson(p, out = PBM) {
  const A = p.an,
    s = Math.sin(p.ph * TAU),
    c = Math.cos(p.ph * TAU),
    r = clamp(p.v / 5.2, 0, 1),
    w = sstep(0.05, 0.5, p.v),
    T = p.t,
    k = A.sneak,
    seat = p.bench || p.sit,
    sit = seat ? 0 : A.ride,
    on = seat ? null : p.on,
    base = p.mount || M4.chain(M4.t(p.x, p.y, p.z), M4.ry(p.yaw));
  const act = p.act,
    wp = act ? workPose(act) : null,
    aw = act && !on ? Math.min(1, act.t / 0.13) * (1 - sstep(act.n * act.per - 0.16, act.n * act.per, act.t)) : 0,
    set = (i, m) => out.set(M4.mul(base, m), i * 16);
  /* in the saddle: rise to the trot, and stand a little off the seat at a gallop */
  const gg = on && sit > 0.5 ? HORSE.gaitAt(Math.abs(on.v), on.gg).g : 0,
    trot = on && on.v > 2.4 ? 1 - Math.min(1, Math.abs(gg - 1) * 1.5) : 0,
    gal = sstep(2.1, 3, gg),
    post = (trot * 0.06 * Math.max(0, Math.sin(TAU * (on ? on.ph : 0) + 0.6)) + gal * 0.055) * sit;
  const bob = Math.abs(c) * 0.035 * w * (1 - sit),
    hy = 0.92 + (seat ? 0 : bob) - k * 0.24 + post - (wp ? wp.drop * aw : 0) + Math.sin(T * 1.8) * 0.004,
    lean = lerp(r * 0.2 * w + k * 0.55 + A.lean, wp ? wp.lean : 0, aw);
  const hips = M4.joint(
    0,
    0.92,
    0,
    M4.mul(M4.ry(s * 0.1 * w * (1 - sit) + (wp ? (wp.twist || 0) * 0.35 * aw : 0)), M4.rx(lean * 0.25)),
    0,
    hy,
    post * 0.5 - (wp ? Math.max(0, wp.drop) * 0.35 * aw : 0),
  );
  const chest = M4.mul(
    hips,
    M4.joint(
      0,
      1.02,
      0,
      M4.chain(
        M4.ry(-s * 0.2 * w * (1 - sit) + A.twist + (wp ? (wp.twist || 0) * aw : 0)),
        M4.rz(A.roll + (wp && on && act.k !== 'apple' ? 0.5 * Math.sin(Math.PI * clamp(act.t / (act.n * act.per), 0, 1)) : 0)),
        M4.rx(lean * 0.75),
      ),
    ),
  );
  set(0, hips);
  set(1, chest);
  set(
    2,
    M4.mul(
      chest,
      M4.joint(
        0,
        1.4,
        0,
        M4.mul(M4.ry(A.look - (wp ? (wp.twist || 0) * 0.8 * aw : 0)), M4.rx(-lean * 0.8 + A.nod + (wp ? (wp.nod || 0.12) * aw : 0))),
      ),
    ),
  );

  /* the tool leads and the hands follow it */
  let hand = [null, null];
  p.held = null;
  p.hand = p.hand || [
    [0, 0, 0],
    [0, 0, 0],
  ];
  if (wp && !on) {
    if (wp.dir) {
      const y = V3.norm(wp.dir),
        z = V3.norm(V3.sub(wp.edge, V3.mul(y, V3.dot(wp.edge, y)))),
        x = V3.cross(y, z),
        o = V3.sub(wp.grip, V3.mul(y, wp.gy)),
        M = new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]),
        g = (h) => (h === null ? null : V3.add(o, V3.mul(y, h)));
      hand = [g(wp.hold[1]) || wp.L, g(wp.hold[0])];
      if (aw > 0.25) {
        p.held = TOOLS[act.tool];
        p.toolB = p.toolB || new Float32Array(24 * 16);
        p.toolB.set(M4.mul(base, M));
      }
    } else hand = [wp.L, wp.R];
  }
  const wide = on ? HORSE.girthOf(on) + 0.012 : 0;
  for (const m of [1, -1]) {
    const L = m > 0,
      sw = s * m,
      i = L ? 3 : 5,
      j = L ? 7 : 9,
      S0 = at4(chest, SHO(m));
    /* arms */
    let sh = -sw * (0.35 + r * 0.65) * w + 0.05,
      el = -(0.15 + r * 1.1 * w) - 0.05;
    if (A.reach && !on) {
      sh = lerp(sh, -1.35, A.reach);
      el = lerp(el, -0.35, A.reach);
    }
    if (A.arm && L) {
      sh = lerp(sh, -2.7, A.arm);
      el = lerp(el, -1.2, A.arm);
    }
    const U0 = M4.mul(chest, M4.joint(...SHO(m), M4.mul(M4.rz(m * 0.06), M4.rx(sh)))),
      F0 = M4.mul(U0, M4.joint(...ELB(m), M4.rx(el)));
    let tgt = hand[L ? 0 : 1],
      tw = aw,
      pole = [m * 0.55, -0.75, -0.35];
    if (on) {
      /* reins in both hands; one lets go to pat a neck or pick something */
      const n = on.an.nod + Math.sin(TAU * on.ph) * 0.04 * gal,
        st = clamp(A.rein, -1, 1),
        rein = [m * (0.062 + Math.max(0, st * m) * 0.07), 1.05 + post * 0.4, 0.33 + gal * 0.07 + n * 0.3 - Math.max(0, st * m) * 0.05];
      tgt = rein;
      tw = sit;
      if (!L) {
        if (A.reach > 0.02) tgt = mixV(rein, [-0.13, 1.04, 0.6], A.reach);
        if (act) {
          const e = Math.sin(Math.PI * clamp(act.t / (act.n * act.per), 0, 1));
          tgt = mixV(rein, act.k === 'apple' ? [-0.28, 1.92, 0.3] : [-0.58, 0.56, 0.16], e);
        }
      }
      if (L && A.arm > 0.02) tw *= 1 - A.arm;
      pole = [m * 0.5, -0.8, -0.45];
      if (sit > 0.5) HORSE.hang(on, base, 1, m, !L && (A.reach > 0.02 || act) ? [-0.03, 1.05, 0.33] : mixV(at4(F0, HAN(m)), tgt, tw));
    }
    if (seat) {
      tgt = p.bench && !p.seat0 ? [m * 0.1, 1.12, 0.33 + Math.sin(T * 6) * 0.012 * r] : [m * 0.13, 0.985, 0.3 + 0.01 * Math.sin(T * 1.3)];
      tw = L && A.arm > 0.02 ? 1 - A.arm : 1;
      pole = [m * 0.6, -0.75, -0.4];
    }
    if (p.carry && !L && !act) {
      tgt = [-0.25, 0.8, 0.05];
      tw = 1;
    }
    const ov = L ? p.lh : p.rh;
    if (ov && ov.w > 0.01) {
      tgt = tgt ? mixV(tgt, ov.p, ov.w) : ov.p;
      tw = Math.max(tw, ov.w);
    }
    if (tgt && tw > 0) {
      const h = mixV(at4(F0, HAN(m)), tgt, tw),
        [E, H1] = bend2(S0, h, 0.256, 0.288, mixV(V3.sub(at4(F0, ELB(m)), S0), pole, tw)),
        fw = V3.norm([0, 0.1, 1]);
      set(i, aim(SHO(m), ELB(m), [0, 0, 1], S0, E, fw));
      set(i + 1, aim(ELB(m), HAN(m), [0, 0, 1], E, H1, V3.norm([0, 0.55, 0.8])));
    } else {
      set(i, U0);
      set(i + 1, F0);
    }
    {
      const f = (i + 1) * 16,
        q = HAN(m);
      p.hand[L ? 0 : 1] = at4(out.subarray(f, f + 16), q);
      if (p.carry && !L && !act) {
        p.held = TOOLS.bucket;
        p.toolB = p.toolB || new Float32Array(24 * 16);
        p.toolB.set(M4.mul(M4.t(...p.hand[1]), M4.ry(p.yaw)));
      }
    }
    /* legs */
    let th = sw * (0.5 + r * 0.55) * w,
      kn = Math.max(0, L ? -c : c) * (0.5 + r * 1.2) * w + 0.05;
    th -= k * 0.95;
    kn += k * 1.35;
    if (A.jump) {
      th = lerp(th, L ? -0.9 : -0.2, A.jump);
      kn = lerp(kn, 1.0, A.jump);
    }
    const Q0 = M4.mul(hips, M4.joint(...HIPJ(m), M4.rx(th))),
      K0 = M4.mul(Q0, M4.joint(...KNEE(m), M4.rx(kn))),
      H0 = at4(hips, HIPJ(m));
    if (seat) {
      const an = [m * 0.15, p.sit ? 0.8 - p.sit + 0.09 : 0.5, p.sit ? 0.44 : 0.5],
        [K, An] = bend2(H0, an, 0.39, 0.391, [m * 0.25, 0.8, 0.6]);
      set(j, aim(HIPJ(m), KNEE(m), [0, 0, 1], H0, K, [m * 0.2, 1, 0.2]));
      set(j + 1, aim(KNEE(m), ANK(m), [0, 0, 1], K, An, [m * 0.1, 0.2, 1]));
      set(L ? 11 : 12, M4.joint(...ANK(m), M4.mul(M4.ry(m * 0.12), M4.rx(-0.35)), ...An));
    } else if (on && sit > 0.3) {
      /* boot in the stirrup: heel under hip, toe up and out, knee along the saddle flap */
      const tx = Math.max(wide, 0.24),
        dz = 0.035,
        reach = 0.675,
        dy = Math.sqrt(Math.max(0.12, reach * reach - (tx - 0.088) ** 2 - dz * dz)),
        RF = M4.mul(M4.ry(m * 0.24), M4.rx(-0.16 - gal * 0.06)),
        an = [m * tx, 0.87 - dy, dz - gal * 0.03],
        tread = V3.add(an, M4.pt(RF, ...BALL(m))),
        [K, An] = bend2(H0, an, 0.39, 0.391, [m * 0.8, 0.1, 0.62]);
      set(j, aim(HIPJ(m), KNEE(m), [0, 0, 1], H0, K, V3.norm([m * 0.45, 0.2, 0.9])));
      set(j + 1, aim(KNEE(m), ANK(m), [0, 0, 1], K, An, V3.norm([m * 0.28, 0, 1])));
      set(L ? 11 : 12, M4.joint(...ANK(m), RF, ...An));
      if (on.saddle) HORSE.hang(on, base, 0, m, tread, M4.ry(m * 0.24));
    } else {
      const a0 = at4(K0, ANK(m)),
        foot = clamp(-(th + kn) * 0.72, -0.75, 0.45);
      if (aw > 0) {
        /* planted and braced while working */ const a1 = mixV(a0, [m * 0.135, 0.09, m * 0.11 - 0.02], aw),
          [K, An] = bend2(H0, a1, 0.39, 0.391, [m * 0.22, 0.05, 1]);
        set(j, aim(HIPJ(m), KNEE(m), [0, 0, 1], H0, K, [m * 0.2, 0, 1]));
        set(j + 1, aim(KNEE(m), ANK(m), [0, 0, 1], K, An, [m * 0.2, 0, 1]));
        set(L ? 11 : 12, M4.joint(...ANK(m), M4.mul(M4.ry(m * 0.2), M4.rx(foot * (1 - aw))), ...An));
      } else {
        set(j, Q0);
        set(j + 1, K0);
        set(L ? 11 : 12, M4.mul(K0, M4.joint(...ANK(m), M4.rx(foot))));
      }
    }
  }
  return out;
}

/* ---------- hand tools ---------- (handle runs up +y from the butt, the working edge faces +z) */
let TOOLS = {};
function buildTools() {
  const W = [[0, 1]],
    wood = [0.62, 0.43, 0.27],
    dark = [0.36, 0.24, 0.16],
    steel = [0.66, 0.7, 0.74],
    edge = [0.9, 0.93, 0.95],
    mk = (f) => {
      const s = new Skin();
      f(s);
      return s.build();
    },
    bar = (s, P, col, seg = 8, side = [1, 0, 0]) =>
      s.tube(
        P.map(([x, y, z, a, b]) => ({ c: [x, y, z], r: [a, b], w: W })),
        seg,
        0,
        col,
        side,
      );
  TOOLS.axe = mk((s) => {
    bar(
      s,
      [
        [0, 0, -0.012, 0.021, 0.026],
        [0, 0.05, -0.004, 0.016, 0.021],
        [0, 0.3, 0.006, 0.015, 0.02],
        [0, 0.62, 0, 0.015, 0.02],
        [0, 0.83, 0, 0.014, 0.019],
      ],
      wood,
    );
    bar(
      s,
      [
        [0, 0.02, -0.008, 0.018, 0.023],
        [0, 0.16, 0, 0.018, 0.023],
      ],
      dark,
    );
    bar(
      s,
      [
        [0, 0.765, -0.06, 0.021, 0.03],
        [0, 0.765, 0.03, 0.024, 0.034],
        [0, 0.76, 0.09, 0.014, 0.05],
        [0, 0.752, 0.13, 0.007, 0.076],
      ],
      steel,
    );
    bar(
      s,
      [
        [0, 0.752, 0.13, 0.007, 0.076],
        [0, 0.75, 0.152, 0.002, 0.086],
      ],
      edge,
    );
  });
  TOOLS.pick = mk((s) => {
    bar(
      s,
      [
        [0, 0, 0, 0.019, 0.023],
        [0, 0.4, 0, 0.015, 0.02],
        [0, 0.84, 0, 0.017, 0.022],
      ],
      wood,
    );
    bar(
      s,
      [
        [0, 0.02, 0, 0.02, 0.024],
        [0, 0.16, 0, 0.019, 0.023],
      ],
      dark,
    );
    bar(
      s,
      [
        [0, 0.7, 0.3, 0.004, 0.005],
        [0, 0.752, 0.2, 0.012, 0.014],
        [0, 0.785, 0.085, 0.018, 0.02],
        [0, 0.792, 0, 0.025, 0.028],
        [0, 0.785, -0.085, 0.018, 0.02],
        [0, 0.756, -0.19, 0.02, 0.012],
        [0, 0.715, -0.27, 0.03, 0.005],
      ],
      steel,
    );
    s.ball([0, 0.79, 0], [0.03, 0.034, 0.036], W, 0, steel, 1);
  });
  TOOLS.bucket = mk((s) => {
    bar(
      s,
      [
        [0, -0.42, 0, 0.105, 0.105],
        [0, -0.4, 0, 0.112, 0.112],
        [0, -0.14, 0, 0.14, 0.14],
        [0, -0.13, 0, 0.128, 0.128],
        [0, -0.17, 0, 0.122, 0.122],
      ],
      [0.7, 0.48, 0.3],
      12,
    );
    bar(
      s,
      [
        [0, -0.36, 0, 0.122, 0.122],
        [0, -0.32, 0, 0.126, 0.126],
      ],
      [0.42, 0.43, 0.48],
      12,
    );
    bar(
      s,
      [
        [0, -0.2, 0, 0.139, 0.139],
        [0, -0.165, 0, 0.143, 0.143],
      ],
      [0.42, 0.43, 0.48],
      12,
    );
    const P = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      P.push([Math.cos(a) * 0.135, -0.16 + Math.sin(a) * 0.16, 0, 0.008, 0.008]);
    }
    bar(s, P, [0.42, 0.43, 0.48], 5, [0, 0, 1]);
  });
  TOOLS.sickle = mk((s) => {
    bar(
      s,
      [
        [0, -0.02, 0, 0.015, 0.017],
        [0, 0.14, 0, 0.014, 0.016],
      ],
      wood,
    );
    const P = [];
    for (let i = 0; i <= 9; i++) {
      const a = -0.55 + (i / 9) * 3.0;
      P.push([0, 0.2 + 0.125 * (1 - Math.cos(a)) * 0.9 + 0.02, -0.02 + Math.sin(a) * 0.125 + 0.03, 0.003, lerp(0.02, 0.004, i / 9)]);
    }
    bar(
      s,
      [
        [0, 0.13, 0, 0.008, 0.009],
        [0, 0.21, -0.03, 0.006, 0.012],
      ],
      steel,
      6,
    );
    bar(s, P, edge, 6);
  });
}

/* the wagon: bone 0 body, 1 wheels. Origin on the ground under the axle, shafts forward */
let CART = null;
function buildCart() {
  const s = new Skin(),
    B = [[0, 1]],
    tim = [0.55, 0.37, 0.24],
    pale = [0.7, 0.5, 0.33],
    red = [0.72, 0.29, 0.21],
    iron = [0.36, 0.37, 0.42],
    gold = [0.9, 0.66, 0.26],
    cream = [0.95, 0.9, 0.78];
  const box = (x, y, z, w, h, d, col, bn = B) => s.box([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], bn, col);
  box(0, 0.82, -0.12, 1.5, 0.09, 2.3, tim);
  for (const m of [1, -1]) {
    box(m * 0.74, 0.91, -0.12, 0.07, 0.15, 2.3, red);
    box(m * 0.76, 1.1, -0.12, 0.07, 0.15, 2.3, red);
    for (const z of [-1.2, -0.45, 0.35, 0.98]) box(m * 0.8, 0.8, z, 0.06, 0.52, 0.09, tim);
    box(m * 0.76, 1.26, -0.12, 0.11, 0.045, 2.36, gold);
  }
  box(0, 0.91, -1.26, 1.46, 0.34, 0.06, red);
  box(0, 1.02, -1.3, 0.5, 0.1, 0.02, cream);
  box(0, 0.91, 1.02, 1.46, 0.22, 0.06, red);
  box(0, 1.3, 0.6, 1.34, 0.07, 0.44, pale);
  box(0, 1.44, 0.36, 1.34, 0.26, 0.06, pale);
  for (const m of [1, -1]) {
    box(m * 0.58, 0.9, 0.6, 0.08, 0.4, 0.38, tim);
    box(m * 0.58, 1.3, 0.37, 0.07, 0.3, 0.05, tim);
  }
  box(0, 0.84, 1.24, 1.3, 0.05, 0.46, pale);
  s.tube(
    [
      { c: [-0.92, 0.62, 0], r: [0.055, 0.055], w: B },
      { c: [0.92, 0.62, 0], r: [0.055, 0.055], w: B },
    ],
    7,
    0,
    iron,
    [0, 0, 1],
  );
  box(0, 0.62, 0, 1.2, 0.2, 0.16, tim);
  for (const m of [1, -1])
    s.tube(
      [
        [0.56, 0.84, 0.6],
        [0.55, 0.86, 1.4],
        [0.5, 0.96, 2.0],
        [0.44, 1.05, 2.6],
        [0.44, 1.06, 2.9],
      ].map(([x, y, z], i) => ({ c: [m * x, y, z], r: [0.042 - i * 0.004, 0.042 - i * 0.004], w: B })),
      7,
      0,
      pale,
    );
  for (const m of [1, -1]) {
    const x = m * 0.9,
      W1 = [[1, 1]],
      R = 0.62,
      P = (r, n = 20) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * TAU;
          return { c: [x, 0.62 + Math.cos(a) * r, Math.sin(a) * r], r: [0.036, 0.042], w: W1 };
        });
    s.tube(P(R - 0.05), 6, 0, red, [1, 0, 0]);
    s.tube(
      P(R - 0.012).map((q) => ({ ...q, r: [0.04, 0.012] })),
      6,
      0,
      iron,
      [1, 0, 0],
    );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      s.tube(
        [
          { c: [x, 0.62 + Math.cos(a) * 0.08, Math.sin(a) * 0.08], r: [0.024, 0.024], w: W1 },
          { c: [x, 0.62 + Math.cos(a) * 0.57, Math.sin(a) * 0.57], r: [0.018, 0.018], w: W1 },
        ],
        5,
        0,
        i % 2 ? gold : red,
        [1, 0, 0],
      );
    }
    s.tube(
      [
        { c: [x - 0.09, 0.62, 0], r: [0.095, 0.095], w: W1 },
        { c: [x + 0.09, 0.62, 0], r: [0.095, 0.095], w: W1 },
      ],
      9,
      0,
      gold,
      [0, 0, 1],
    );
  }
  CART = s.build();
}

/* what lies on it: bones 2-7, one for each piece, so that they can hop and be taken off one by one. A bell, a lens and a hood are all of a piece */
const LOADS = {},
  WHOLE = ['bell', 'lens'];
function buildLoads() {
  const pale = [0.7, 0.5, 0.33],
    tim = [0.55, 0.37, 0.24],
    iron = [0.36, 0.37, 0.42],
    rope = [0.86, 0.74, 0.52],
    six = (f) => {
      const s = new Skin();
      for (let i = 0; i < 6; i++) f(s, i % 2 ? 0.35 : -0.35, -0.92 + (i >> 1) * 0.54, [[2 + i, 1]], i);
      return s.build();
    },
    box = (s, x, y, z, w, h, d, col, W) => s.box([x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2], W, col),
    one = (f) => {
      const s = new Skin();
      f(s, [[2, 1]]);
      return s.build();
    };
  const keg = (s, x, z, W, col) => {
    s.tube(
      [
        [0, 0.2],
        [0.14, 0.24],
        [0.35, 0.252],
        [0.56, 0.24],
        [0.7, 0.2],
      ].map(([y, r]) => ({ c: [x, 0.91 + y, z], r: [r, r], w: W })),
      11,
      0,
      col,
    );
    for (const y of [0.13, 0.53])
      s.tube(
        [
          { c: [x, 0.91 + y, z], r: [0.243, 0.243], w: W },
          { c: [x, 0.95 + y, z], r: [0.246, 0.246], w: W },
        ],
        11,
        0,
        iron,
      );
  };
  LOADS.crate = six((s, x, z, W, i) => {
    const col = i % 3 === 1 ? [0.8, 0.62, 0.4] : pale;
    if (i === 3 || i === 4) return keg(s, x, z, W, col);
    const ch = 0.58 + (i % 2) * 0.1;
    box(s, x, 0.91, z, 0.54, ch, 0.46, col, W);
    for (const q of [0.08, ch - 0.15]) box(s, x, 0.91 + q, z, 0.57, 0.06, 0.49, tim, W);
  });
  LOADS.barrel = six((s, x, z, W, i) => keg(s, x, z, W, i % 2 ? [0.72, 0.48, 0.3] : [0.64, 0.42, 0.27]));
  LOADS.sack = six((s, x, z, W, i) => {
    s.ball([x, 1.17, z], [0.29, 0.3, 0.25], W, 0, i % 2 ? [0.88, 0.8, 0.62] : [0.8, 0.72, 0.54], 2);
    s.tube(
      [
        { c: [x, 1.42, z], r: [0.06, 0.06], w: W },
        { c: [x, 1.56, z], r: [0.12, 0.12], w: W },
      ],
      7,
      0,
      [0.86, 0.78, 0.6],
    );
    s.tube(
      [
        { c: [x, 1.42, z], r: [0.075, 0.075], w: W },
        { c: [x, 1.45, z], r: [0.075, 0.075], w: W },
      ],
      7,
      0,
      [0.62, 0.34, 0.24],
    );
  });
  LOADS.hay = six((s, x, z, W, i) => {
    const y = i < 4 ? 0.91 : 1.44,
      X = i < 4 ? x : x * 0.9,
      Z = i < 4 ? -0.86 + (i >> 1) * 0.8 : -0.48;
    box(s, X, y, Z, 0.66, 0.52, 0.74, i % 2 ? [0.9, 0.76, 0.4] : [0.86, 0.71, 0.36], W);
    for (const q of [-0.18, 0.18]) box(s, X, y - 0.01, Z + q, 0.68, 0.54, 0.05, [0.62, 0.46, 0.24], W);
  });
  LOADS.ice = six((s, x, z, W, i) => {
    box(s, x, 0.93, z, 0.56, 0.5, 0.44, i % 2 ? [0.8, 0.93, 0.98] : [0.72, 0.89, 0.97], W);
    box(s, x - 0.1, 1.425, z + 0.06, 0.22, 0.012, 0.1, [0.97, 1, 1], W);
    box(s, x, 0.905, z, 0.64, 0.05, 0.52, [0.86, 0.74, 0.44], W);
  });
  LOADS.log = six((s, x, z, W, i) => {
    const X = -0.55 + (i % 3) * 0.55,
      Y = i < 3 ? 1.02 : 1.24;
    for (const [a, b] of [
      [-0.12, 0],
      [0.12, 0.02],
      [0, 0.19],
    ])
      s.tube(
        [
          { c: [X + a, Y + b, -1.36], r: [0.1, 0.1], w: W },
          { c: [X + a, Y + b, 0.42], r: [0.09, 0.09], w: W },
        ],
        7,
        0,
        i % 2 ? [0.62, 0.44, 0.28] : [0.7, 0.51, 0.34],
      );
  });
  LOADS.lens = one((s, W) => {
    const g = [0.66, 0.88, 0.94],
      b = [0.86, 0.66, 0.3];
    for (const x of [-0.62, 0.62]) for (const z of [-1.05, 0.15]) box(s, x, 0.91, z, 0.09, 1.55, 0.09, pale, W);
    for (const y of [0.96, 2.36]) {
      for (const x of [-0.62, 0.62]) box(s, x, y, -0.45, 0.08, 0.08, 1.24, pale, W);
      for (const z of [-1.05, 0.15]) box(s, 0, y, z, 1.26, 0.08, 0.08, pale, W);
    }
    for (let i = 0; i < 9; i++) {
      const u = (i / 8) * 2 - 1,
        r = 0.5 * Math.sqrt(Math.max(0.05, 1 - (u * 0.86) ** 2)),
        y = 1.68 + u * 0.56;
      s.tube(
        [
          { c: [0, y - 0.058, -0.45], r: [r, r], w: W },
          { c: [0, y, -0.45], r: [r + 0.045, r + 0.045], w: W },
          { c: [0, y + 0.058, -0.45], r: [r, r], w: W },
        ],
        16,
        0,
        i % 2 ? g : [0.8, 0.96, 1],
      );
    }
    for (const y of [1.06, 2.3])
      s.tube(
        [
          { c: [0, y - 0.03, -0.45], r: [0.36, 0.36], w: W },
          { c: [0, y + 0.03, -0.45], r: [0.36, 0.36], w: W },
        ],
        14,
        0,
        b,
      );
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      s.ball([Math.cos(a) * 0.5, 0.98, -0.45 + Math.sin(a) * 0.46], [0.17, 0.1, 0.17], W, 0, [0.9, 0.78, 0.44], 1);
    }
  });
  LOADS.bell = one((s, W) => {
    const b = [0.8, 0.58, 0.26];
    s.tube(
      [
        [1.92, 0.1],
        [1.86, 0.24],
        [1.74, 0.3],
        [1.48, 0.35],
        [1.24, 0.43],
        [1.06, 0.56],
        [0.98, 0.6],
      ].map(([y, r]) => ({ c: [0, y, -0.42], r: [r, r], w: W })),
      18,
      0,
      b,
    );
    s.tube(
      [
        [1.12, 0.53],
        [1.09, 0.555],
      ].map(([y, r]) => ({ c: [0, y, -0.42], r: [r + 0.01, r + 0.01], w: W })),
      18,
      0,
      [0.62, 0.43, 0.18],
    );
    box(s, 0, 1.9, -0.42, 0.16, 0.16, 0.1, [0.62, 0.43, 0.18], W);
    for (const m of [-1, 1])
      s.tube(
        [
          { c: [0, 1.96, -0.42], r: [0.018, 0.018], w: W },
          { c: [m * 0.72, 1.06, -0.42], r: [0.018, 0.018], w: W },
        ],
        5,
        0,
        rope,
      );
    for (const z of [-0.92, 0.08]) box(s, 0, 0.91, z, 1.2, 0.12, 0.12, tim, W);
  });
  /* a pedlar's hood: striped canvas on hoops, with pans hung along the side */
  LOADS.hood = one((s, W0) => {
    const W = [[0, 1]],
      n = 9,
      m = 6,
      at = (i, j, r = 0) => {
        const a = (i / n) * Math.PI;
        return [Math.cos(a) * (0.8 + r), 1.3 + Math.sin(a) * (0.98 + r), -1.34 + (j / m) * 1.72];
      };
    for (let j = 0; j < m; j++) {
      const c = j % 2 ? [0.96, 0.9, 0.78] : [0.74, 0.34, 0.28];
      for (let i = 0; i < n; i++) {
        const o = s.v.length,
          a = ((i + 0.5) / n) * Math.PI,
          N = [Math.cos(a), Math.sin(a), 0];
        for (const k of [1, -1]) {
          const b = s.v.length;
          for (const [u, v] of [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ])
            s.vert(
              at(u, v, k > 0 ? 0 : -0.02),
              N.map((q) => q * k),
              W,
              0,
              c,
            );
          k > 0 ? s.i.push(b, b + 2, b + 1, b, b + 3, b + 2) : s.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      }
    }
    for (const z of [-1.0, -0.55, -0.1]) {
      s.ball([0.88, 1.12, z], [0.03, 0.13, 0.13], W, 0, [0.72, 0.52, 0.3], 1);
      s.tube(
        [
          { c: [0.87, 1.25, z], r: [0.014, 0.014], w: W },
          { c: [0.87, 1.4, z], r: [0.014, 0.014], w: W },
        ],
        5,
        0,
        iron,
      );
    }
  });
}

/* ---------- plants, rocks, props ---------- */
const C = {
  bark: [0.47, 0.34, 0.24],
  barkL: [0.6, 0.45, 0.32],
  birch: [0.93, 0.91, 0.86],
  stone: [0.68, 0.66, 0.62],
  stoneD: [0.5, 0.49, 0.49],
  plaster: [0.95, 0.89, 0.76],
  timber: [0.5, 0.33, 0.22],
  timberL: [0.66, 0.46, 0.3],
  roof: [0.23, 0.5, 0.53],
  roofB: [0.74, 0.36, 0.25],
  must: [0.88, 0.63, 0.22],
  cream: [0.96, 0.91, 0.79],
  red: [0.74, 0.29, 0.21],
  hay: [0.9, 0.76, 0.4],
  iron: [0.36, 0.37, 0.42],
  soil: [0.42, 0.29, 0.2],
  glow: [1, 0.86, 0.55],
  leaf: [0.4, 0.62, 0.25],
};
const LT = [1, 1, 1],
  RACE_C = [0.36, 0.95, 1],
  RACE_S = [0.02, 0.38, 1],
  RACE_D = [0.06, 0.17, 0.22];
let MESH = {};
function buildProps() {
  const mk = (f) => {
    const g = new Geo();
    f(g);
    return g.build();
  };
  const ap = (g, det) => {
    const r = rng(5);
    for (let i = 0; i < 13; i++) {
      const a = r() * TAU,
        y = 1.95 + r() * 1.5,
        q = 1.62 - Math.abs(y - 2.6) * 0.45;
      g.blob([Math.cos(a) * q, y, Math.sin(a) * q], 0.155, det, [0.93, 0.22, 0.16], 0, { lo: [0.74, 0.12, 0.12] });
    }
  };
  MESH.fruit = mk((g) => ap(g, 1));
  MESH.fruitF = mk((g) => ap(g, 0));
  MESH.flax = mk((g) => {
    const r = rng(9);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        q = r() * 0.28,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        hh = 0.7 + r() * 0.4,
        tx = x * 1.8,
        tz = z * 1.8;
      g.cyl([x, 0, z], [tx, hh, tz], 0.016, 0.01, 3, [0.62, 0.68, 0.32], MAT.CLOTH, false);
      g.blob([tx, hh, tz], [0.055, 0.04, 0.055], 0, [0.55, 0.66, 0.96], MAT.CLOTH);
      g.blob([tx * 0.8, hh * 0.72, tz * 0.8], 0.035, 0, [0.8, 0.68, 0.4], MAT.CLOTH);
    }
  });
  MESH.flower = mk((g) => {
    const r = rng(4);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + r(),
        q = 0.06 + r() * 0.26,
        x = Math.cos(a) * q,
        z = Math.sin(a) * q,
        y = 0.32 + r() * 0.26;
      g.cyl([x * 0.4, 0, z * 0.4], [x, y, z], 0.012, 0.009, 3, [0.36, 0.56, 0.26], MAT.CLOTH, false);
      for (let k = 0; k < 5; k++) {
        const b = (k / 5) * TAU;
        g.blob([x + Math.cos(b) * 0.055, y, z + Math.sin(b) * 0.055], [0.045, 0.018, 0.045], 0, LT, MAT.TINT);
      }
      g.blob([x, y + 0.015, z], 0.026, 0, [1, 0.9, 0.5], MAT.CLOTH);
    }
  });
  MESH.log = mk((g) => {
    g.cyl([-1.25, 0.26, 0], [1.25, 0.3, 0.08], 0.28, 0.24, 9, C.bark, 0, true);
    g.cyl([-1.27, 0.26, 0], [-1.24, 0.26, 0], 0.22, 0.22, 9, [0.86, 0.7, 0.48]);
    g.cyl([1.24, 0.3, 0.08], [1.27, 0.3, 0.08], 0.19, 0.19, 9, [0.86, 0.7, 0.48]);
    g.cyl([0.3, 0.4, 0.1], [0.55, 0.85, 0.3], 0.08, 0.05, 5, C.bark);
    g.blob([-0.4, 0.5, 0.05], [0.35, 0.08, 0.2], 1, C.leaf);
  });
  MESH.ore = mk((g) => {
    g.blob([0, 0.45, 0], [0.95, 0.8, 0.85], 1, C.stone, MAT.TINT, { bump: 0.5, flat: 1, seed: 12, lo: C.stoneD });
    const r = rng(8);
    for (let i = 0; i < 9; i++) {
      const a = r() * TAU,
        y = 0.3 + r() * 0.7,
        q = 0.82 - Math.max(0, y - 0.5) * 0.7;
      g.box(Math.cos(a) * q, y, Math.sin(a) * q, 0.2, 0.2, 0.2, [0.93, 0.72, 0.42], 0, 0.4);
    }
  });
  MESH.spire = mk((g) => {
    const r = rng(6);
    let y = -1;
    [
      [4.5, 2.7],
      [4.1, 2.9],
      [3.7, 1.7],
      [3.85, 1.0],
      [3.3, 3.2],
      [3.0, 1.9],
      [3.15, 0.9],
      [2.5, 2.2],
    ].forEach(([w, h], i) => {
      const n = 10,
        sh = i % 2 ? [0.98, 0.92, 0.86] : [0.88, 0.82, 0.8];
      const P = [],
        Q = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU,
          q = w * (0.82 + r() * 0.3);
        P.push([Math.cos(a) * q, y, Math.sin(a) * q]);
        Q.push([Math.cos(a) * q * 0.95, y + h, Math.sin(a) * q * 0.95]);
      }
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        g.quad(P[j], P[k], Q[k], Q[j], sh, MAT.TINT);
        g.tri(Q[j], Q[k], [0, y + h + 0.3, 0], LT, MAT.TINT);
      }
      y += h;
    });
  });
  MESH.cactus = mk((g) => {
    const c = [0.42, 0.6, 0.36];
    const t = (a, b, r) => {
      g.cyl(a, b, r, r * 0.92, 8, c, 0, false);
      g.blob(b, r * 0.93, 1, c);
    };
    t([0, -0.2, 0], [0, 2.3, 0], 0.26);
    t([0, 1.0, 0], [0.65, 1.1, 0], 0.15);
    t([0.65, 1.05, 0], [0.68, 1.8, 0], 0.15);
    t([0, 1.3, 0], [-0.55, 1.4, 0.1], 0.13);
    t([-0.55, 1.35, 0.1], [-0.58, 2.0, 0.1], 0.13);
    g.blob([0, 2.55, 0], 0.1, 1, [0.95, 0.45, 0.5]);
  });
  buildTrees();
  PROPS.forEach((p) => {
    p.near = MESH[p.m[0]];
    p.far = p.m[1] && MESH[p.m[1]];
    p.gone = MESH[p.m[0] + 'D'];
    p.max = p.m[2] || 1500;
  });
  MESH.apple1 = single(MESH.apple);
  MESH.fruit1 = single(MESH.fruit);

  /* carrots by growth stage, and loose items */
  const carrot = (g, k, gold) => {
    const c = gold ? [1, 0.8, 0.24] : [0.96, 0.5, 0.16];
    g.cyl([0, -0.05, 0], [0, 0.06 + k * 0.06, 0], 0.05 + k * 0.05, 0.06 + k * 0.05, 7, c);
    for (let i = 0; i < 5 + k * 3; i++) {
      const a = i * 2.4,
        q = 0.1 + k * 0.12,
        h = 0.18 + k * 0.22;
      g.cyl([0, 0.08, 0], [Math.cos(a) * q, h, Math.sin(a) * q], 0.014, 0.008, 3, [0.4, 0.64, 0.26], MAT.CLOTH, false);
      g.blob([Math.cos(a) * q, h, Math.sin(a) * q], [0.05 + k * 0.03, 0.035, 0.05 + k * 0.03], 0, [0.45, 0.7, 0.28], MAT.CLOTH);
    }
  };
  MESH.carrots = [
    mk((g) => {
      g.blob([0, 0.03, 0], [0.05, 0.03, 0.05], 0, [0.5, 0.72, 0.3]);
    }),
    mk((g) => carrot(g, 0.2)),
    mk((g) => carrot(g, 0.9)),
    mk((g) => carrot(g, 1.5)),
    mk((g) => carrot(g, 1.6, 1)),
  ];
  MESH.soil = mk((g) => {
    g.blob([0, 0.02, 0], [0.8, 0.17, 0.62], 2, C.soil, 0, { bump: 0.3, lo: [0.34, 0.23, 0.16] });
  });
  MESH.shoe = mk((g) => {
    for (let i = 0; i < 10; i++) {
      const a = -0.6 + (i / 10) * 4.35,
        b = -0.6 + ((i + 1) / 10) * 4.35,
        p = (q) => [Math.cos(q) * 0.24, 0.62 + Math.sin(q) * 0.28, 0];
      g.cyl(p(a), p(b), 0.05, 0.05, 6, [1, 0.82, 0.32], MAT.GLOW, i === 0 || i === 9);
    }
  });
  const chest = (open) =>
    mk((g) => {
      g.box(0, 0, 0, 1.15, 0.5, 0.72, C.timberL);
      g.push(open ? M4.chain(M4.t(0, 0.5, -0.36), M4.rx(-1.25), M4.t(0, 0, 0.36)) : M4.t(0, 0.5, 0));
      g.box(0, 0, 0, 1.19, 0.24, 0.76, C.timber, 0, 0.82);
      g.box(-0.4, -0.02, 0, 0.1, 0.28, 0.8, C.must, 0, 0.84);
      g.box(0.4, -0.02, 0, 0.1, 0.28, 0.8, C.must, 0, 0.84);
      g.pop();
      for (const x of [-0.4, 0.4]) g.box(x, 0, 0, 0.1, 0.5, 0.76, C.must);
      if (!open) g.box(0, 0.36, 0.37, 0.2, 0.24, 0.08, C.must);
    });
  MESH.chest = chest(0);
  MESH.chestO = chest(1);
  MESH.ruin = mk((g) => {
    const r = rng(21);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU,
        x = Math.cos(a) * 5,
        z = Math.sin(a) * 5,
        h = [2.8, 1.2, 3.4, 0.7, 2.2, 3.1, 1.0][i];
      g.push(M4.chain(M4.t(x, -0.3, z), M4.ry(a + r()), M4.rz((r() - 0.5) * 0.16)));
      g.box(0, 0, 0, 1.0, h, 0.6, C.stone, 0, 0.88);
      if (h > 2) g.box(0, h - 0.5, 0.31, 0.5, 0.1, 0.04, [0.5, 0.75, 0.72]);
      g.pop();
    }
    g.cyl([0, -0.4, 0], [0, 0.06, 0], 2.2, 2.05, 12, C.stoneD);
  });
  MESH.gate = mk((g) => {
    for (const x of [-2.6, 2.6]) {
      g.cyl([x, -1, 0], [x, 3.4, 0], 0.11, 0.09, 7, C.cream);
      for (let k = 0; k < 4; k++) g.cyl([x, 0.3 + k * 0.8, 0], [x, 0.7 + k * 0.8, 0], 0.125, 0.125, 7, C.red);
      g.blob([x, 3.5, 0], 0.18, 1, C.must);
    }
    for (let i = 0; i < 8; i++) {
      const f = (t) => [lerp(-2.6, 2.6, t), 3.3 - Math.sin(t * Math.PI) * 0.45, 0],
        a = f(i / 8),
        b = f((i + 1) / 8),
        m = f((i + 0.5) / 8);
      g.cyl(a, b, 0.02, 0.02, 3, C.timber);
      const c = [C.red, C.must, C.roof][i % 3];
      g.tri(a, b, [m[0], m[1] - 0.5, 0], c, MAT.CLOTH);
      g.tri(b, a, [m[0], m[1] - 0.5, 0], c, MAT.CLOTH);
    }
  });
  MESH.birdU = mk((g) => {
    const c = [0.36, 0.33, 0.34],
      w = [0.93, 0.92, 0.9];
    g.blob([0, 0, 0], [0.07, 0.06, 0.16], 1, c);
    g.blob([0, 0.05, 0.15], 0.055, 1, c);
    g.box(0, 0.03, 0.22, 0.02, 0.02, 0.06, [0.95, 0.7, 0.25]);
    for (const m of [1, -1]) {
      g.quad2([m * 0.04, 0.03, 0.08], [m * 0.34, 0.26, 0.02], [m * 0.34, 0.26, -0.08], [m * 0.04, 0.03, -0.08], c, 0);
      g.quad2([m * 0.2, 0.15, 0.05], [m * 0.35, 0.27, 0.02], [m * 0.35, 0.27, -0.08], [m * 0.2, 0.15, -0.08], w, 0);
    }
  });
  MESH.birdD = mk((g) => {
    const c = [0.36, 0.33, 0.34],
      w = [0.93, 0.92, 0.9];
    g.blob([0, 0, 0], [0.07, 0.06, 0.16], 1, c);
    g.blob([0, 0.05, 0.15], 0.055, 1, c);
    g.box(0, 0.03, 0.22, 0.02, 0.02, 0.06, [0.95, 0.7, 0.25]);
    for (const m of [1, -1]) {
      g.quad2([m * 0.04, 0.03, 0.08], [m * 0.36, -0.14, 0.02], [m * 0.36, -0.14, -0.08], [m * 0.04, 0.03, -0.08], c, 0);
      g.quad2([m * 0.2, -0.05, 0.05], [m * 0.37, -0.145, 0.02], [m * 0.37, -0.145, -0.08], [m * 0.2, -0.05, -0.08], w, 0);
    }
  });
  for (const [n, y1, y2] of [
    ['finchU', 0.26, 0.15],
    ['finchD', -0.14, -0.05],
  ])
    MESH[n] = mk((g) => {
      const T = MAT.TINT,
        w = [0.72, 0.7, 0.7];
      g.blob([0, 0, 0], [0.075, 0.066, 0.15], 1, LT, T, { lo: [0.92, 0.86, 0.78] });
      g.blob([0, 0.05, 0.15], 0.058, 1, LT, T);
      g.box(0, 0.04, 0.21, 0.02, 0.02, 0.05, [0.95, 0.7, 0.25]);
      g.quad2([-0.03, 0.02, -0.12], [0.03, 0.02, -0.12], [0.05, 0.03, -0.26], [-0.05, 0.03, -0.26], w, T);
      for (const m of [1, -1]) {
        g.quad2([m * 0.04, 0.03, 0.08], [m * 0.34, y1, 0.02], [m * 0.34, y1, -0.08], [m * 0.04, 0.03, -0.08], w, T);
        g.quad2([m * 0.2, y2, 0.05], [m * 0.35, y1 + 0.01, 0.02], [m * 0.35, y1 + 0.01, -0.08], [m * 0.2, y2, -0.08], [0.5, 0.48, 0.48], T);
      }
    });
  for (const [n, hd, bd, br] of [
    ['drake', [0.1, 0.4, 0.27], [0.72, 0.72, 0.7], [0.46, 0.27, 0.19]],
    ['hen', [0.62, 0.47, 0.33], [0.62, 0.48, 0.34], [0.58, 0.43, 0.3]],
  ])
    for (const [q, y1, y2] of [
      ['U', 0.34, 0.17],
      ['D', -0.2, -0.08],
    ])
      MESH[n + q] = mk((g) => {
        g.blob([0, 0, -0.02], [0.115, 0.095, 0.25], 2, bd);
        g.blob([0, 0.01, 0.17], [0.088, 0.08, 0.11], 1, br);
        g.cyl([0, 0.02, 0.22], [0, 0.045, 0.37], 0.045, 0.034, 7, hd, 0, false);
        g.blob([0, 0.055, 0.4], [0.048, 0.046, 0.062], 1, hd);
        g.box(0, 0.036, 0.475, 0.04, 0.016, 0.075, [0.95, 0.76, 0.26]);
        g.quad2([-0.06, 0.02, -0.22], [0.06, 0.02, -0.22], [0.085, 0.03, -0.36], [-0.085, 0.03, -0.36], [0.18, 0.16, 0.18], 0);
        for (const m of [1, -1]) {
          g.quad2([m * 0.08, 0.04, 0.13], [m * 0.34, y2, 0.13], [m * 0.34, y2, -0.09], [m * 0.08, 0.04, -0.12], [0.58, 0.53, 0.48], 0);
          g.quad2([m * 0.34, y2, 0.13], [m * 0.66, y1, 0.02], [m * 0.62, y1, -0.1], [m * 0.34, y2, -0.09], [0.34, 0.3, 0.28], 0);
          g.quad2(
            [m * 0.12, 0.045, -0.06],
            [m * 0.33, y2 + 0.004, -0.045],
            [m * 0.33, y2 + 0.004, -0.09],
            [m * 0.12, 0.045, -0.115],
            [0.25, 0.38, 0.8],
            0,
          );
        }
      });
  MESH.well = mk((g) => {
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 3; k++) {
        const a = ((i + (k % 2) * 0.5) / 12) * TAU;
        g.push(M4.chain(M4.t(Math.sin(a) * 0.82, k * 0.3 - 0.12, Math.cos(a) * 0.82), M4.ry(a)));
        g.box(0, 0, 0, 0.44, 0.29, 0.28, (i + k) % 3 ? C.stone : C.stoneD, 0, 0.94);
        g.pop();
      }
    g.cyl([0, 0.1, 0], [0, 0.34, 0], 0.72, 0.72, 14, [0.16, 0.38, 0.46]);
    for (const x of [-0.95, 0.95]) g.box(x, 0, 0, 0.16, 2.2, 0.16, C.timber);
    g.cyl([-1.1, 1.62, 0], [1.1, 1.62, 0], 0.07, 0.07, 7, C.timberL);
    g.cyl([-0.25, 1.62, 0], [0.25, 1.62, 0], 0.12, 0.12, 8, [0.85, 0.74, 0.52]);
    g.cyl([1.1, 1.62, 0], [1.1, 1.32, 0], 0.03, 0.03, 5, C.iron);
    g.roof(0, 2.15, 0, 1.9, 0.75, 1.3, 0.28, C.roof, C.plaster);
    g.cyl([0.08, 1.55, 0.02], [0.08, 0.95, 0.02], 0.015, 0.015, 4, [0.85, 0.74, 0.52]);
    g.cyl([0.08, 0.68, 0.02], [0.08, 0.95, 0.02], 0.12, 0.15, 9, C.timberL);
  });
  MESH.trough = mk((g) => {
    g.box(0, 0.16, 0.36, 2.5, 0.46, 0.1, C.timberL);
    g.box(0, 0.16, -0.36, 2.5, 0.46, 0.1, C.timberL);
    for (const x of [-1.2, 1.2]) g.box(x, 0.12, 0, 0.12, 0.54, 0.82, C.timber);
    g.box(0, 0.14, 0, 2.4, 0.1, 0.7, C.timber);
    for (const x of [-0.8, 0.8]) g.box(x, -0.1, 0, 0.16, 0.3, 0.95, C.stoneD);
  });
  MESH.pool = mk((g) => {
    g.box(0, 0, 0, 2.28, 0.02, 0.62, [0.46, 0.78, 0.82]);
    g.box(0.3, 0.012, 0.1, 0.7, 0.012, 0.05, [0.92, 0.98, 0.98]);
    g.box(-0.5, 0.012, -0.12, 0.5, 0.012, 0.04, [0.92, 0.98, 0.98]);
  });
  MESH.brush = mk((g) => {
    g.blob([0, 0, 0.06], [0.115, 0.07, 0.04], 2, C.timberL);
    g.box(0, -0.052, 0.012, 0.19, 0.104, 0.05, [0.95, 0.88, 0.7]);
    g.beam([-0.09, 0.045, 0.09], [0.09, 0.045, 0.09], 0.022, C.red);
  });
  MESH.clod = mk((g) => {
    g.blob([0, 0, 0], [0.022, 0.014, 0.02], 1, [0.34, 0.24, 0.15], 0, { bump: 0.5 });
  });
  MESH.hpick = mk((g) => {
    g.cyl([0, 0.02, 0], [0, 0.2, 0], 0.02, 0.024, 7, C.red);
    g.cyl([0, 0.02, 0], [0, -0.1, 0.02], 0.01, 0.008, 5, [0.78, 0.82, 0.86]);
    g.cyl([0, -0.1, 0.02], [0, -0.12, -0.05], 0.008, 0.003, 5, [0.9, 0.93, 0.95]);
  });
  /* the next gate in a race: lit posts and a lit lintel; and one arrow of the line that leads there (dark edged, so that it shows on grass and sand; a deeper blue on snow) */
  for (const [k, RC] of [
    ['', RACE_C],
    ['Snow', RACE_S],
  ]) {
    MESH['gateOn' + k] = mk((g) => {
      for (const x of [-2.6, 2.6]) {
        g.cyl([x, -1, 0], [x, 3.7, 0], 0.21, 0.21, 8, RC, MAT.GLOW);
        g.blob([x, 3.8, 0], 0.36, 1, mix3(RC, [1, 1, 1], 0.6), MAT.GLOW);
      }
      g.cyl([-2.6, 3.8, 0], [2.6, 3.8, 0], 0.15, 0.15, 7, RC, MAT.GLOW);
    });
    MESH['chev' + k] = mk((g) => {
      const t = 0.62,
        c = Math.cos(t),
        s = Math.sin(t),
        P = (x, z, d) => [x, z * s - d * c, z * c + d * s],
        arrow = (e, d, col, m) => {
          const A = P(0, 0.66 + e * 1.45, d),
            B = P(0.7 + e, -0.02 + e * 0.35, d),
            E = P(0.7 + e, -0.5 - e * 1.1, d),
            D = P(0, 0.18 - e * 1.45, d),
            F = P(-0.7 - e, -0.5 - e * 1.1, d),
            H_ = P(-0.7 - e, -0.02 + e * 0.35, d);
          g.quad2(A, B, E, D, col, m);
          g.quad2(A, D, F, H_, col, m);
        };
      arrow(0, 0, RC, MAT.GLOW);
      arrow(0.1, 0.03, RACE_D, MAT.SOLID);
    });
  }
}

/* ---------- buildings (all face +z, base at y = 0) ---------- */
function fenceRun(g, pts, y = 0, h = 1.15, col = C.timberL) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i],
      b = pts[i + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(L / 2.6));
    for (let k = 0; k <= n; k++) {
      const x = lerp(a[0], b[0], k / n),
        z = lerp(a[1], b[1], k / n),
        yy = typeof y === 'function' ? y(x, z) : y;
      g.box(x, yy - 0.3, z, 0.2, h + 0.3, 0.2, C.timber);
      if (k < n) {
        const X = lerp(a[0], b[0], (k + 1) / n),
          Z = lerp(a[1], b[1], (k + 1) / n),
          Y = typeof y === 'function' ? y(X, Z) : y;
        for (const q of [0.45, 0.88]) g.beam([x, yy + h * q, z], [X, Y + h * q, Z], 0.11, col);
      }
    }
  }
}
function house(g, w, d, h, rh, o = {}) {
  g.box(0, -0.3, 0, w + 0.4, 0.7, d + 0.4, C.stone);
  g.box(0, 0.3, 0, w, h, d, o.wall || C.plaster);
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.box((x * w) / 2, 0, (z * d) / 2, 0.3, h + 0.3, 0.3, C.timber);
  for (const z of [-1, 1]) {
    g.box(0, h + 0.05, (z * d) / 2, w + 0.3, 0.28, 0.28, C.timber);
    g.box(0, h * 0.5, (z * d) / 2, w, 0.16, 0.1, C.timber);
  }
  for (const x of [-1, 1]) {
    g.box((x * w) / 2, h + 0.05, 0, 0.28, 0.28, d + 0.3, C.timber);
    g.beam([x * (w / 2 + 0.03), 0.5, -d / 2], [x * (w / 2 + 0.03), h, 0], 0.14, C.timber);
    g.beam([x * (w / 2 + 0.03), 0.5, d / 2], [x * (w / 2 + 0.03), h, 0], 0.14, C.timber);
  }
  g.roof(0, h + 0.3, 0, w, rh, d, 0.7, o.roof || C.roof, o.wall || C.plaster);
  g.beam([-w / 2 - 0.8, h + 0.42 + rh, 0], [w / 2 + 0.8, h + 0.42 + rh, 0], 0.2, C.must);
  if (o.door !== 0) {
    const x = o.door || 0;
    g.box(x, 0.3, d / 2 + 0.03, 1.3, 2.2, 0.14, C.timber);
    g.box(x, 0.3, d / 2 + 0.08, 1.05, 2.05, 0.12, C.red);
    g.blob([x + 0.36, 1.3, d / 2 + 0.18], 0.06, 0, C.must);
    g.box(x, -0.3, d / 2 + 0.6, 1.8, 0.5, 0.9, C.stone);
  }
  for (const [x, y, s] of o.win || []) {
    const z = s ? s * (d / 2 + 0.04) : d / 2 + 0.04;
    g.box(x, y, z, 1.05, 1.0, 0.1, C.timber);
    g.box(x, y + 0.1, z + 0.03 * (s || 1), 0.85, 0.8, 0.1, C.glow, MAT.GLOW);
    g.box(x, y + 0.1, z + 0.07 * (s || 1), 0.07, 0.8, 0.06, C.timber);
    g.box(x, y - 0.12, z + 0.12, 1.15, 0.14, 0.3, C.timberL);
  }
  if (o.chim) {
    g.box(o.chim, h, -d / 4, 0.9, rh + 1.3, 0.9, C.stone);
    g.box(o.chim, h + rh + 1.2, -d / 4, 1.1, 0.25, 1.1, C.stoneD);
  }
}
const hayBale = (g, x, y, z, r = 0) => {
  g.push(M4.chain(M4.t(x, y, z), M4.ry(r)));
  g.box(0, 0, 0, 1.1, 0.62, 0.7, C.hay);
  g.box(-0.3, -0.01, 0, 0.06, 0.65, 0.72, C.timber);
  g.box(0.3, -0.01, 0, 0.06, 0.65, 0.72, C.timber);
  g.pop();
};
const barrel = (g, x, z, y = 0) => {
  g.cyl([x, y, z], [x, y + 0.45, z], 0.3, 0.37, 9, C.timberL);
  g.cyl([x, y + 0.45, z], [x, y + 0.9, z], 0.37, 0.3, 9, C.timberL);
  for (const q of [0.14, 0.7]) g.cyl([x, y + q, z], [x, y + q + 0.08, z], 0.37, 0.37, 9, C.iron, 0, false);
};
const flag = (g, x, y, z, c1, c2, h = 3) => {
  g.cyl([x, y, z], [x, y + h, z], 0.06, 0.05, 6, C.timber);
  g.quad2([x, y + h - 0.1, z], [x + 1.3, y + h - 0.25, z], [x + 1.2, y + h - 0.75, z], [x, y + h - 0.9, z], c1, MAT.CLOTH);
  g.quad2(
    [x, y + h - 0.4, z + 0.02],
    [x + 1.25, y + h - 0.45, z + 0.02],
    [x + 1.24, y + h - 0.56, z + 0.02],
    [x, y + h - 0.6, z + 0.02],
    c2,
    MAT.CLOTH,
  );
};

const BMESH = {
  cottage: (t) => (g) => {
    house(g, 7.5, 6, 3, 2.6, {
      win: [
        [-2.4, 1.3],
        [2.4, 1.3],
        [0, 1.3, -1],
      ],
      chim: 2.4,
      roof: C.roofB,
    });
    if (t > 1) {
      g.push(M4.t(-5.6, 0, -0.4));
      house(g, 4.6, 4.8, 2.4, 1.9, { door: 0, win: [[0, 1.1]], roof: C.roofB });
      g.pop();
      flag(g, 4.6, 0, 3.6, C.must, C.cream, 4.6);
    }
    if (t > 2) {
      g.push(M4.t(5.9, 0, -0.6));
      house(g, 4, 4, 5.6, 2.6, {
        door: 0,
        win: [
          [0, 1.1],
          [0, 3.8],
        ],
        roof: C.roofB,
      });
      g.pop();
    }
    barrel(g, -3, 3.8);
    g.box(3, 0, 3.9, 1.6, 0.5, 0.5, C.timberL);
    for (const x of [2.5, 3, 3.5]) g.blob([x, 0.62, 3.9], 0.22, 1, [0.9, 0.4, 0.4], 0, { bump: 0.3 });
  },
  stable: (t) => (g) => {
    const n = [0, 3, 5, 7, 9][t],
      w = n * 2.9,
      d = 6.2,
      h = 3.1;
    g.box(0, -0.3, 0, w + 0.6, 0.42, d + 0.6, C.stone);
    g.box(0, 0, -d / 2, w, h, 0.25, C.timberL);
    for (const x of [-1, 1]) g.box((x * w) / 2, 0, 0, 0.25, h, d, C.timberL);
    for (let i = 0; i <= n; i++) {
      const x = -w / 2 + i * 2.9;
      g.box(x, 0, d / 2, 0.32, h, 0.32, C.timber);
      if (i && i < n) g.box(x, 0, -0.3, 0.14, 1.7, d - 1, C.timberL);
      if (i < n) {
        g.box(x + 1.45, 0.15, d / 2, 2.5, 0.95, 0.12, t > 2 ? C.roof : C.red);
        g.beam([x + 0.3, 0.25, d / 2 + 0.09], [x + 2.6, 1.0, d / 2 + 0.09], 0.12, C.cream);
        g.blob([x + 1.45, 0.1, -1.4], [1.1, 0.3, 1], 1, C.hay, 0, { bump: 0.4 });
        g.box(x + 1.45, h - 0.55, d / 2 + 0.02, 0.8, 0.45, 0.1, C.must);
      }
    }
    g.box(0, h - 0.1, d / 2, w + 0.4, 0.3, 0.34, C.timber);
    g.roof(0, h + 0.1, 0, w, 2.7, d, 0.9, C.roof, C.plaster, 0.22);
    g.beam([-w / 2 - 1, h + 0.45 + 2.7, 0], [w / 2 + 1, h + 0.45 + 2.7, 0], 0.24, C.must);
    if (t > 1) {
      g.box(0, h + 2.4, 0, 1.8, 1.5, 1.8, C.plaster);
      g.roof(0, h + 3.9, 0, 1.8, 1.0, 1.8, 0.35, C.roofB, C.plaster);
    }
    if (t > 2) for (const x of [-1, 1]) flag(g, x * (w / 2 + 0.6), 0, d / 2 + 0.8, C.must, C.red, 5);
    if (t > 3)
      for (const x of [-1, 1]) {
        g.box((x * w) / 4, h + 2.3, 0, 1.4, 1.2, 1.4, C.plaster);
        g.roof((x * w) / 4, h + 3.5, 0, 1.4, 0.8, 1.4, 0.3, C.must, C.plaster);
      }
    hayBale(g, w / 2 + 1.2, 0, 1.2);
    hayBale(g, w / 2 + 1.3, 0, 0.3, 0.2);
    hayBale(g, w / 2 + 1.2, 0.62, 0.8, 0.1);
    barrel(g, -w / 2 - 0.8, 2.4);
  },
  workshop: (t) => (g) => {
    house(g, 7, 5.4, 2.9, 2.3, { door: -1.8, win: [[1.6, 1.2]], wall: C.timberL, chim: -2.2 });
    g.box(5, 2.6, 1, 3.2, 0.16, 4.6, C.roofB);
    for (const z of [-0.9, 3]) g.box(6.4, 0, z, 0.2, 2.6, 0.2, C.timber);
    g.box(5, 0.75, 1, 1.8, 0.14, 1.1, C.timberL);
    for (const [x, z] of [
      [4.2, 0.6],
      [5.8, 0.6],
      [4.2, 1.4],
      [5.8, 1.4],
    ])
      g.box(x, 0, z, 0.12, 0.75, 0.12, C.timber);
    g.blob([5, 1.05, 1], [0.42, 0.22, 0.32], 1, [0.62, 0.34, 0.2]);
    if (t > 1) {
      g.box(-4.7, 0, 0.6, 2, 1.5, 0.14, C.timber);
      ['#d8952c', '#3f8086', '#bd4a35'].forEach((c, i) => g.box(-5.3 + i * 0.62, 0.35, 0.72, 0.52, 1.1, 0.1, hex(c), MAT.CLOTH));
    }
    if (t > 2) {
      flag(g, 3.6, 0, 3.6, C.roof, C.cream, 4.6);
      g.cyl([5, 0, 3.4], [5, 0.55, 3.4], 0.2, 0.34, 7, C.iron);
      g.box(5, 0.55, 3.4, 0.95, 0.28, 0.34, C.iron);
    }
  },
  field: (t) => (g) => {
    const c = [0, 4, 6, 8][t],
      w = c * 2.2 + 1.6,
      d = 4 * 2.1 + 1.6;
    g.box(0, -0.28, 0, w, 0.32, d, [0.52, 0.38, 0.26]);
    fenceRun(
      g,
      [
        [w / 2 + 0.5, d / 2 + 0.5],
        [w / 2 + 0.5, -d / 2 - 0.5],
        [-w / 2 - 0.5, -d / 2 - 0.5],
        [-w / 2 - 0.5, d / 2 + 0.5],
        [-2, d / 2 + 0.5],
      ],
      0,
      0.9,
    );
    g.box(-w / 2 + 0.5, 0, -d / 2, 0.14, 2.5, 0.14, C.timber);
    g.box(-w / 2 + 0.5, 1.55, -d / 2, 1.5, 0.12, 0.12, C.timber);
    g.blob([-w / 2 + 0.5, 2.2, -d / 2], 0.28, 1, C.hay);
    g.box(-w / 2 + 0.5, 1.0, -d / 2, 0.65, 0.85, 0.32, C.red, 0, 0.8);
    g.box(-w / 2 + 0.5, 2.38, -d / 2, 0.8, 0.05, 0.8, C.timberL);
    if (t > 1) barrel(g, w / 2 + 1.3, 0);
  },
  ring: (t) => (g) => {
    const n = 26,
      R = 15;
    g.cyl([0, -0.3, 0], [0, 0.05, 0], R, R - 0.1, 40, [0.8, 0.69, 0.5]);
    const P = [];
    for (let i = 2; i <= n - 1; i++) {
      const a = (i / n) * TAU + 0.16;
      P.push([Math.sin(a) * R, Math.cos(a) * R]);
    }
    fenceRun(g, P);
    flag(g, 3.6, 0, 14.6, C.red, C.cream, 3.6);
    flag(g, -2.6, 0, 14.8, C.red, C.cream, 3.6);
    if (t > 1) for (const a of [1, 2.2, 3.4, 4.6]) barrel(g, Math.sin(a) * 6, Math.cos(a) * 6);
    if (t > 2) {
      g.push(M4.chain(M4.t(17.6, 0, 0), M4.ry(-TAU / 4)));
      for (let i = 0; i < 3; i++) g.box(0, 0, -i * 1.1, 9, 0.5 + i * 0.5, 1.1, C.timberL);
      for (const x of [-4.4, 4.4]) {
        g.box(x, 0, -2.6, 0.24, 4.6, 0.24, C.timber);
        g.box(x, 0, 0.6, 0.24, 3.8, 0.24, C.timber);
      }
      g.quad2([-4.8, 3.7, 0.9], [4.8, 3.7, 0.9], [4.8, 4.7, -2.9], [-4.8, 4.7, -2.9], C.must, MAT.CLOTH);
      g.pop();
    }
  },
  orchard: (t) => (g) => {
    const w = 9,
      d = t > 1 ? 9 : 5;
    fenceRun(
      g,
      [
        [-w, d],
        [-w, -d],
        [w, -d],
        [w, d],
      ],
      0,
      0.8,
    );
    g.box(-1.2, 0, d, 1, 0.5, 0.6, C.timberL);
    for (const [x, z] of [
      [-0.2, 0.1],
      [0, -0.1],
      [0.2, 0.1],
    ])
      g.blob([-1.2 + x, 0.56, d + z], 0.13, 1, [0.9, 0.24, 0.17]);
  },
  foaling: (t) => (g) => {
    house(g, 7, 5.6, 2.8, 2.7, { door: -1.9, win: [[1.5, 1.2]], wall: [0.86, 0.55, 0.42], roof: C.roof });
    g.box(1.5, 0.1, 2.95, 0.01, 0.01, 0.01, C.red);
    fenceRun(
      g,
      [
        [3.5, 3.4],
        [10.5, 3.4],
        [10.5, -3],
        [3.6, -3],
      ],
      0,
      0.95,
    );
    hayBale(g, 5, 0, -1.8);
    g.blob([7.4, 0.05, 0], [1.3, 0.25, 1.2], 1, C.hay, 0, { bump: 0.4 });
    if (t > 1) {
      g.box(0, 5.2, 0, 1.6, 1.3, 1.6, C.plaster);
      g.roof(0, 6.5, 0, 1.6, 0.9, 1.6, 0.3, C.must, C.plaster);
      flag(g, -4.2, 0, 3.2, [0.95, 0.7, 0.75], C.cream, 4);
    }
  },
  market: (t) => (g) => {
    for (let i = 0; i < 2 + (t > 1 ? 1 : 0); i++) {
      g.push(M4.t(i * 4.4 - 2.2, 0, 0));
      for (const x of [-1.7, 1.7]) {
        g.box(x, 0, 1.2, 0.16, 2.5, 0.16, C.timber);
        g.box(x, 0, -1.2, 0.16, 3.1, 0.16, C.timber);
      }
      for (let k = 0; k < 6; k++) {
        const a = -2 + (k * 4) / 6,
          b = a + 4 / 6,
          c = k % 2 ? C.cream : [C.red, C.must, C.roof][i];
        g.quad2([a, 2.45, 1.7], [b, 2.45, 1.7], [b, 3.2, -1.4], [a, 3.2, -1.4], c, 0);
        g.quad2([a, 2.15, 1.72], [b, 2.15, 1.72], [b, 2.45, 1.7], [a, 2.45, 1.7], c, MAT.CLOTH);
      }
      g.box(0, 0, 0.6, 3.4, 0.9, 0.9, C.timberL);
      for (let k = 0; k < 5; k++)
        g.blob(
          [-1.3 + k * 0.62, 1.02, 0.6],
          0.2,
          1,
          [
            [0.92, 0.28, 0.2],
            [0.95, 0.55, 0.2],
            [0.55, 0.7, 0.3],
            [0.9, 0.75, 0.35],
            [0.6, 0.4, 0.7],
          ][(k + i) % 5],
          0,
          { bump: 0.3 },
        );
      g.pop();
    }
    barrel(g, -4.8, 0.6);
    g.box(-5, 0, -0.8, 0.9, 0.8, 0.9, C.timberL);
  },
  lodge: (t) => (g) => {
    house(g, 7.4, 5.4, 2.7, 2.4, { door: -1.6, win: [[1.8, 1.2]], wall: C.timber, roof: [0.46, 0.56, 0.34], chim: 2.5 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4 - j; i++)
        g.cyl(
          [5 + i * 0.5 + j * 0.25, 0.24 + j * 0.43, -1.6],
          [5 + i * 0.5 + j * 0.25, 0.24 + j * 0.43, 1.4],
          0.24,
          0.24,
          8,
          j % 2 ? C.barkL : C.bark,
        );
    g.box(-5, 0, 0.8, 1.4, 0.7, 1.2, C.stone);
    if (t > 1) {
      g.box(-5, 0.7, 0.8, 1, 0.5, 0.9, C.stoneD);
      g.blob([-5.2, 0.2, 2.4], 0.5, 1, C.stone, 0, { bump: 0.5, flat: 1 });
    }
    if (t > 2) flag(g, 4.4, 0, 3.4, [0.46, 0.56, 0.34], C.cream, 4.4);
  },
  board: (t) => (g) => {
    for (const x of [-1.15, 1.15]) g.box(x, 0, 0, 0.18, 2.4, 0.18, C.timber);
    g.box(0, 0.9, 0, 2.3, 1.2, 0.1, C.timberL);
    g.roof(0, 2.35, 0, 2.5, 0.5, 0.7, 0.2, C.roof, C.plaster, 0.1);
    [
      [-0.7, 1.2, C.cream],
      [-0.1, 1.35, [0.95, 0.85, 0.6]],
      [0.6, 1.1, C.cream],
      [0.35, 1.65, [0.9, 0.75, 0.6]],
    ].forEach(([x, y, c]) => g.box(x, y, 0.06, 0.42, 0.5, 0.02, c));
  },
  plot: (t) => (g) => {
    for (const [x, z] of [
      [-3, -2.4],
      [3, -2.4],
      [3, 2.4],
      [-3, 2.4],
    ])
      g.box(x, 0, z, 0.14, 0.8, 0.14, C.timberL);
    const P = [
      [-3, -2.4],
      [3, -2.4],
      [3, 2.4],
      [-3, 2.4],
      [-3, -2.4],
    ];
    for (let i = 0; i < 4; i++) g.beam([P[i][0], 0.65, P[i][1]], [P[i + 1][0], 0.65, P[i + 1][1]], 0.04, C.cream);
    g.box(0, 0, 2.6, 0.14, 1.4, 0.14, C.timber);
    g.box(0, 1.0, 2.7, 1.4, 0.8, 0.1, C.timberL);
    g.box(0, 1.1, 2.76, 1.1, 0.1, 0.02, C.timber);
    g.box(0, 1.35, 2.76, 1.1, 0.1, 0.02, C.timber);
    g.box(-1.4, 0, -1, 1.6, 0.4, 0.8, C.timberL);
  },
};
function buildStation() {
  const g = new Geo(),
    n = 12,
    R = 6.2,
    y = 3.0;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      p = (q, r, h) => [Math.sin(q) * r, h, Math.cos(q) * r],
      c = i % 2 ? C.cream : C.must;
    g.quad(p(a, R, y), p(b, R, y), p(b, 2.0, y + 2.1), p(a, 2.0, y + 2.1), c, 0);
    g.quad(p(b, R, y), p(a, R, y), p(a, 2.0, y + 2.1), p(b, 2.0, y + 2.1), mix3(c, C.timber, 0.35), 0);
    g.quad(p(a, 2.0, y + 2.1), p(b, 2.0, y + 2.1), p(b, 0.15, y + 4.6), p(a, 0.15, y + 4.6), i % 2 ? C.must : C.roof, 0);
    g.quad2(p(a, R + 0.05, y - 0.5), p(b, R + 0.05, y - 0.5), p(b, R, y), p(a, R, y), i % 2 ? C.must : C.cream, MAT.CLOTH);
    if (i % 2 === 0) g.cyl(p(a, R - 0.15, 0), p(a, R - 0.15, y + 0.05), 0.13, 0.11, 6, C.timber);
  }
  flag(g, 0, y + 4.3, 0, C.red, C.cream, 3);
  g.box(0, 0, -2.6, 6, 1.0, 0.9, C.timberL);
  g.box(0, 1.0, -2.6, 6.2, 0.1, 1.1, C.timber);
  hayBale(g, -3.4, 0, 0.8, 0.4);
  hayBale(g, -3.8, 0, -0.6, 0.1);
  barrel(g, 3.6, 0.2);
  barrel(g, 4.1, -0.7);
  fenceRun(g, [
    [8.5, 5],
    [15.5, 5],
    [15.5, -5],
    [8.5, -5],
    [8.5, -1],
  ]);
  g.box(12, 0, -4.2, 2.6, 0.55, 0.7, C.timberL);
  g.blob([12, 0.45, -4.2], [1.1, 0.22, 0.28], 1, C.hay);
  for (const x of [-9.5, -6.8]) g.box(x, 0, 6, 0.2, 1.2, 0.2, C.timber);
  g.beam([-9.8, 1.1, 6], [-6.5, 1.1, 6], 0.14, C.timber);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    g.blob([Math.cos(a) * 0.7 - 6, 0.1, Math.sin(a) * 0.7 + 10], 0.24, 0, C.stone, 0, { flat: 1 });
  }
  g.blob([-6, 0.25, 10], [0.3, 0.5, 0.3], 1, [1, 0.62, 0.22], MAT.GLOW, { bump: 0.5 });
  return g.build();
}
