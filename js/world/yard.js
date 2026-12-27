'use strict';
/* yard.js — what you can set down anywhere on your own land: fences, gates, paths, lanterns, flower beds and jumps.
   What each costs, how it is built, how paths and lamplight are painted on the ground, and what it does to a horse. plan.js is where you place them. */

/* LAND: how far your land reaches from the middle of the yard. YM: half the width of the square that paths and lamplight are painted on. All of it is level */
const LAND = 84,
  YM = 88,
  YN = 512,
  YL = 256,
  YCAP = 420;
/* g: which shelf it is on. run: laid in a line of lengths this long. h: how high it stands in the way, d: half how thick, w: half how wide.
   soft: a rail that falls when it is hit. cost: for one length or one piece, and flowers besides in the colour chosen. v: what there is to choose from */
const PIECE = {
  rail: { g: 'fence', n: 'Split rail', run: 3, h: 1.2, d: 0.12, cost: { wood: 1 } },
  board: { g: 'fence', n: 'White boards', run: 3, h: 1.25, d: 0.11, cost: { wood: 2 } },
  picket: { g: 'fence', n: 'Picket fence', run: 2.4, h: 0.92, d: 0.08, cost: { wood: 1 } },
  drywall: { g: 'fence', n: 'Stone wall', run: 2.4, h: 0.98, d: 0.24, cost: { stone: 2 } },
  hedge: { g: 'fence', n: 'Hedge', run: 2.4, h: 1.15, d: 0.38, cost: { fibre: 2 } },
  gate: { g: 'gate', n: 'Farm gate', w: 1.85, h: 1.25, d: 0.1, cost: { wood: 5 } },
  pair: { g: 'gate', n: 'White gates', w: 2.1, h: 1.3, d: 0.1, cost: { wood: 7 } },
  arch: { g: 'gate', n: 'Ranch arch', w: 2.7, cost: { wood: 10, stone: 4 } },
  rose: { g: 'gate', n: 'Rose arch', w: 1.6, cost: { wood: 5, fibre: 3, poppy: 2 } },
  gravel: { g: 'path', n: 'Gravel', run: 3, w: 1.25, cost: { stone: 1 }, lay: 1 },
  cobble: { g: 'path', n: 'Cobbles', run: 3, w: 1.3, cost: { stone: 2 }, lay: 2 },
  brick: { g: 'path', n: 'Brick', run: 3, w: 1.1, cost: { stone: 2 }, lay: 3 },
  step: { g: 'path', n: 'Stepping stones', run: 3, w: 0.62, cost: { stone: 1 }, lay: 4 },
  walk: { g: 'path', n: 'Boardwalk', run: 3, w: 1.15, cost: { wood: 2 }, lay: 5 },
  lamp: { g: 'lamp', n: 'Post lantern', w: 0.16, h: 2.2, d: 0.16, cost: { wood: 2, stone: 1 } },
  crook: { g: 'lamp', n: 'Hanging lantern', w: 0.14, h: 2.2, d: 0.14, cost: { iron: 1 } },
  toro: { g: 'lamp', n: 'Stone lantern', w: 0.34, h: 1.5, d: 0.34, cost: { stone: 4 } },
  string: { g: 'lamp', n: 'String of lights', run: 6, h: 0, d: 0.1, cost: { wood: 2, fibre: 2 }, v: ['Warm', 'Coloured'] },
  bed: { g: 'bed', n: 'Long bed', w: 1.5, h: 0.4, d: 0.55, cost: { wood: 2 }, fl: 2 },
  round: { g: 'bed', n: 'Round bed', w: 1.1, h: 0.4, d: 1.1, cost: { stone: 3 }, fl: 3 },
  tub: { g: 'bed', n: 'Barrel', w: 0.42, h: 0.6, d: 0.42, cost: { wood: 2 }, fl: 1 },
  barrow: { g: 'bed', n: 'Wheelbarrow', w: 0.85, h: 0.7, d: 0.42, cost: { wood: 3 }, fl: 2 },
  cross: { g: 'jump', n: 'Cross rails', w: 1.8, h: 0.55, d: 0.12, soft: 1, cost: { wood: 2 } },
  upright: { g: 'jump', n: 'Upright', w: 1.8, h: 1.02, d: 0.12, soft: 1, cost: { wood: 3 } },
  oxer: { g: 'jump', n: 'Wide oxer', w: 1.8, h: 1.05, d: 0.55, soft: 1, cost: { wood: 5 } },
  blocks: { g: 'jump', n: 'Painted wall', w: 1.8, h: 1.05, d: 0.2, soft: 1, cost: { wood: 3, stone: 2 } },
  logs: { g: 'jump', n: 'Log pile', w: 1.7, h: 0.72, d: 0.45, cost: { wood: 4 } },
  bales: { g: 'jump', n: 'Straw bales', w: 1.75, h: 0.88, d: 0.4, soft: 1, cost: { fibre: 4, wood: 1 } },
};
const SHELF = [
  ['fence', 'Fences'],
  ['gate', 'Gates'],
  ['path', 'Paths'],
  ['lamp', 'Lanterns'],
  ['bed', 'Flowers'],
  ['jump', 'Jumps'],
];
/* flower beds: which blooms, and what they are planted with */
const POSY = [
  ['Mixed', ['bluebell', 'marigold', 'poppy']],
  ['Blue', ['bluebell']],
  ['Gold', ['marigold']],
  ['Red', ['poppy']],
  ['White', ['frostbloom']],
];
/* jump poles: two paints */
const PAINT = [
  ['Red', [0.8, 0.22, 0.17], [0.96, 0.95, 0.92]],
  ['Blue', [0.18, 0.38, 0.68], [0.96, 0.95, 0.92]],
  ['Gold', [0.93, 0.68, 0.16], [0.2, 0.3, 0.36]],
  ['Green', [0.2, 0.52, 0.36], [0.97, 0.92, 0.76]],
];
const choices = (k) =>
  PIECE[k].v || (PIECE[k].g === 'bed' ? POSY.map((p) => p[0]) : PIECE[k].g === 'jump' && k !== 'logs' ? PAINT.map((p) => p[0]) : null);
/* what one length or piece takes, with its flowers */
function costOf(k, v = 0) {
  const p = PIECE[k],
    c = { ...p.cost };
  if (p.fl) {
    const F = POSY[v][1];
    for (let i = 0; i < Math.max(p.fl, F.length > 1 && p.fl > 1 ? F.length : 1); i++) {
      const f = F[i % F.length];
      c[f] = (c[f] || 0) + 1;
    }
  }
  return c;
}

/* ---------- how they are built ---------- each in its own frame: x along the length, z across, y up from the ground */
const shade = (c, k) => c.map((v) => v * k),
  WHITE = [0.955, 0.94, 0.895],
  IRONW = [0.24, 0.24, 0.28],
  OLDW = [
    [0.63, 0.5, 0.37],
    [0.57, 0.45, 0.34],
    [0.69, 0.56, 0.42],
    [0.6, 0.48, 0.38],
  ],
  GREY = (r) => {
    const v = 0.86 + r() * 0.26,
      w = (r() - 0.5) * 0.05;
    return [0.67 * v + w, 0.655 * v, 0.61 * v - w];
  };
/* a slice of a stake with a pointed top, for pickets */
function paling(g, x, z, w, h, t, c) {
  const a = x - w / 2,
    b = x + w / 2,
    y0 = 0.07,
    p = h + w * 0.62,
    lo = shade(c, 0.84);
  for (const s of [1, -1]) {
    const q = z + (s * t) / 2,
      N = [0, 0, s],
      k = g.vert([a, y0, q], N, lo);
    g.vert([b, y0, q], N, lo);
    g.vert([b, h, q], N, c);
    g.vert([x, p, q], N, c);
    g.vert([a, h, q], N, c);
    s > 0
      ? g.i.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 3, k + 4)
      : g.i.push(k + 1, k, k + 4, k + 1, k + 4, k + 3, k + 1, k + 3, k + 2);
  }
  for (const [X, s] of [
    [a, -1],
    [b, 1],
  ]) {
    faceN(g, [X, y0, z - t / 2], [X, y0, z + t / 2], [X, h, z + t / 2], [X, h, z - t / 2], [s, 0, 0], shade(c, 0.8));
    faceN(g, [X, h, z - t / 2], [X, h, z + t / 2], [x, p, z + t / 2], [x, p, z - t / 2], V3.norm([s, 0.8, 0]), shade(c, 1.03));
  }
}
/* a flat stone set in the grass */
function flag2(g, x, z, a, b, rot, h, c, r) {
  const n = 7,
    P = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU + rot,
      k = 0.84 + r() * 0.26,
      X = Math.cos(t) * a * k,
      Z = Math.sin(t) * b * k;
    P.push([X * Math.cos(rot) - Z * Math.sin(rot), X * Math.sin(rot) + Z * Math.cos(rot)]);
  }
  const o = g.vert([x, h, z], [0, 1, 0], shade(c, 1.05));
  for (const p of P) g.vert([x + p[0] * 0.9, h - 0.004, z + p[1] * 0.9], V3.norm([p[0] * 0.5, 1, p[1] * 0.5]), c);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    g.i.push(o, o + 1 + j, o + 1 + i);
    const A = P[i],
      B = P[j],
      N = V3.norm([A[0] + B[0], 0.55, A[1] + B[1]]);
    faceN(
      g,
      [x + A[0], -0.05, z + A[1]],
      [x + B[0], -0.05, z + B[1]],
      [x + B[0] * 0.9, h - 0.004, z + B[1] * 0.9],
      [x + A[0] * 0.9, h - 0.004, z + A[1] * 0.9],
      N,
      shade(c, 0.62),
      0,
      shade(c, 0.88),
    );
  }
}
/* flat petals round a heart. e: every other point drawn in, for a daisy or a star */
function rosette(g, p, R0, n, c, heart, e = 0.56, up = 0.012) {
  const o = g.vert([p[0], p[1] + up * 0.4, p[2]], [0, 1, 0], shade(c, 0.86), MAT.CLOTH),
    m = n * 2;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * TAU,
      q = i % 2 ? R0 * e : R0;
    g.vert(
      [p[0] + Math.cos(a) * q, p[1] + (i % 2 ? 0 : up), p[2] + Math.sin(a) * q],
      V3.norm([Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4]),
      i % 2 ? shade(c, 0.8) : c,
      MAT.CLOTH,
    );
  }
  for (let i = 0; i < m; i++) g.i.push(o, o + 1 + ((i + 1) % m), o + 1 + i);
  const h = g.vert([p[0], p[1] + up + 0.012, p[2]], [0, 1, 0], heart, MAT.CLOTH),
    w = R0 * 0.3;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    g.vert(
      [p[0] + Math.cos(a) * w, p[1] + up * 0.8, p[2] + Math.sin(a) * w],
      V3.norm([Math.cos(a), 1, Math.sin(a)]),
      shade(heart, 0.84),
      MAT.CLOTH,
    );
  }
  for (let i = 0; i < 5; i++) g.i.push(h, h + 1 + ((i + 1) % 5), h + 1 + i);
}
const BLUES = [
    [0.36, 0.48, 0.95],
    [0.52, 0.42, 0.92],
    [0.44, 0.66, 0.98],
  ],
  GOLDS = [
    [0.98, 0.74, 0.16],
    [0.98, 0.58, 0.14],
    [1, 0.88, 0.42],
  ],
  REDS = [
    [0.9, 0.24, 0.18],
    [0.96, 0.4, 0.34],
    [0.86, 0.2, 0.34],
  ],
  SNOWS = [
    [0.97, 0.97, 1],
    [0.86, 0.92, 1],
    [1, 0.95, 0.9],
  ];
/* one flower of a colour family. big: how tall it grows. A bed asleep in winter shows only its cut stems */
function flowerUp(g, x, y, z, fam, big, r, asleep) {
  const h = big * (0.8 + r() * 0.4),
    a = r() * TAU,
    X = x + Math.cos(a) * h * 0.2,
    Z = z + Math.sin(a) * h * 0.2,
    Y = y + h,
    cl = MAT.CLOTH;
  if (asleep) {
    g.cyl([x, y, z], [x + (X - x) * 0.5, y + h * 0.42, z + (Z - z) * 0.5], 0.012, 0.008, 3, [0.5, 0.42, 0.28], cl, false);
    return;
  }
  g.cyl([x, y, z], [X, Y, Z], 0.012, 0.009, 3, [0.33, 0.53, 0.25], cl, false);
  const q = r();
  if (fam === 'bluebell') {
    const c = pick(BLUES, r);
    if (q < 0.62) {
      g.cyl([X, Y - h * 0.34, Z], [X, Y - h * 0.08, Z], 0.034, 0.042, 5, shade(c, 0.74), cl, false, c);
      g.cyl([X, Y - h * 0.08, Z], [X + 0.01, Y + 0.1, Z], 0.042, 0.006, 5, c, cl, false, shade(c, 1.12));
    } else
      for (let i = 0; i < 3; i++) {
        const t = i / 3,
          b = a + i * 2.1,
          u = [X + Math.cos(b) * 0.045, Y - t * h * 0.34, Z + Math.sin(b) * 0.045];
        g.cyl([u[0], u[1], u[2]], [u[0], u[1] - 0.055, u[2]], 0.01, 0.034, 5, c, cl, false, shade(c, 1.1));
      }
  } else if (fam === 'marigold') {
    const c = pick(GOLDS, r);
    if (q < 0.58) g.blob([X, Y, Z], [0.066, 0.052, 0.066], 0, c, cl, { bump: 0.35, seed: q * 9, lo: shade(c, 0.7) });
    else rosette(g, [X, Y, Z], 0.082, 8, [1, 0.95, 0.84], [0.96, 0.7, 0.14], 0.62);
  } else if (fam === 'poppy') {
    const c = pick(REDS, r);
    if (q < 0.55) {
      g.cyl([X, Y - 0.01, Z], [X, Y + 0.042, Z], 0.022, 0.08, 6, shade(c, 0.74), cl, false, c);
      rosette(g, [X, Y + 0.012, Z], 0.07, 6, c, [0.16, 0.12, 0.16], 0.86, 0.026);
    } else {
      g.cyl([X, Y - 0.02, Z], [X, Y + 0.045, Z], 0.022, 0.046, 6, shade(c, 0.8), cl, false, c);
      g.cyl([X, Y + 0.045, Z], [X, Y + 0.095, Z], 0.046, 0.018, 6, c, cl, true, shade(c, 1.14));
    }
  } else {
    const c = pick(SNOWS, r);
    if (q < 0.7) rosette(g, [X, Y, Z], 0.085, 5, c, [0.98, 0.86, 0.48], 0.42);
    else g.blob([X, Y, Z], [0.056, 0.046, 0.056], 0, c, cl, { bump: 0.3, seed: q * 9, lo: shade(c, 0.82) });
  }
}
/* fills a patch of soil. P: points [x, z, height]; leaves go in L */
function plant2(g, L, P, y, q) {
  const F = POSY[q.v][1],
    sleep = q.si === 3 && q.v !== 4;
  P.forEach(([x, z, big], i) => {
    const f = F[(i + (F.length > 1 ? Math.floor(q.r() * 2) : 0)) % F.length],
      n = big > 0.42 ? 1 : 2;
    for (let k = 0; k < n; k++) flowerUp(g, x + (q.r() - 0.5) * 0.2, y, z + (q.r() - 0.5) * 0.2, f, big, q.r, sleep);
    if (!sleep || i % 3 === 0)
      L.card(
        [x, y + big * (sleep ? 0.16 : 0.34), z],
        V3.norm([(q.r() - 0.5) * 0.6, 1, (q.r() - 0.5) * 0.6]),
        (sleep ? 0.15 : 0.2) + big * 0.2,
        i % 3 ? TL.TUFT : TL.SMALL,
        (q.r() * 8) | 0,
        0.34 + q.r() * 0.45,
      );
  });
}
/* a striped pole lying along x */
function pole2(g, x0, x1, y, z, c, o = {}) {
  const n = o.n || 7,
    R0 = o.r || 0.058,
    y1 = o.y1 ?? y;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      b = (i + 1) / n;
    g.cyl(
      [lerp(x0, x1, a), lerp(y, y1, a), z],
      [lerp(x0, x1, b), lerp(y, y1, b), z],
      R0,
      R0,
      7,
      i % 2 ? c[2] : c[1],
      0,
      i === 0 || i === n - 1,
    );
  }
}
/* the stand at one side of a jump. s: which side; h: how tall */
function stand2(g, x, z, s, h, c) {
  const W = WHITE,
    o = s * 0.46;
  for (const [X, H1] of [
    [x, h],
    [x + o, h * 0.72],
  ]) {
    g.box(X, 0, z, 0.085, H1, 0.085, W);
    g.box(X, 0, z, 0.1, 0.055, 0.58, shade(W, 0.86));
    g.box(X, H1, z, 0.11, 0.045, 0.11, c[1]);
  }
  sweep(
    g,
    [
      [x, h - 0.1, z],
      [x + o, h * 0.72 - 0.07, z],
    ],
    0.05,
    0.09,
    c[1],
    0,
    [0, 0, 1],
  );
  for (const y of [0.22, 0.48, 0.74])
    if (y < h * 0.7)
      sweep(
        g,
        [
          [x, y + 0.05, z],
          [x + o, y, z],
        ],
        0.035,
        0.075,
        y > 0.4 && y < 0.6 ? c[1] : W,
        0,
        [0, 0, 1],
      );
}
/* the light of a lantern: a glass in an iron frame, y is its base */
function lampHead(g, x, y, z, k = 1) {
  lamps.push([x, y + 0.16 * k, z]);
  const w = 0.13 * k,
    h = 0.27 * k;
  g.box(x, y - 0.03 * k, z, w * 2.35, 0.035 * k, w * 2.35, IRONW);
  g.box(x, y, z, w * 1.72, h, w * 1.72, [1, 0.86, 0.52], MAT.GLOW, 1.12);
  for (const i of [-1, 1]) for (const j of [-1, 1]) g.box(x + i * w, y, z + j * w, 0.022 * k, h, 0.022 * k, IRONW);
  g.box(x, y + h, z, w * 2.7, 0.03 * k, w * 2.7, IRONW);
  g.box(x, y + h + 0.03 * k, z, w * 2.5, 0.12 * k, w * 2.5, shade(IRONW, 1.15), 0, 0.22);
  g.cyl([x, y + h + 0.14 * k, z], [x, y + h + 0.22 * k, z], 0.022 * k, 0.022 * k, 5, IRONW);
}

/* the post at a joint, shared by the lengths on either side of it. end: nothing beyond */
const POSTS = {
  rail(g, L, q) {
    const r = q.r,
      c = pick(OLDW, r),
      t = (r() - 0.5) * 0.07;
    limb(
      g,
      [
        [0, -0.3, 0],
        [t * 0.4, 0.55, 0],
        [t, 1.3 + r() * 0.07, (r() - 0.5) * 0.04],
      ],
      [0.13, 0.118, 0.102],
      shade(c, 0.74),
      0,
      6,
      { cap: [0.8, 0.66, 0.48], top: shade(c, 0.9) },
    );
  },
  board(g) {
    g.box(0, -0.2, 0, 0.14, 1.5, 0.14, shade(WHITE, 0.97));
    g.box(0, 1.3, 0, 0.19, 0.045, 0.19, WHITE);
    g.box(0, 1.345, 0, 0.17, 0.1, 0.17, WHITE, 0, 0.08);
  },
  picket(g) {
    g.box(0, -0.2, 0, 0.1, 1.22, 0.1, shade(WHITE, 0.97));
    g.box(0, 1.02, 0, 0.135, 0.035, 0.135, WHITE);
    g.blob([0, 1.105, 0], 0.062, 1, WHITE, 0, { lo: shade(WHITE, 0.82) });
  },
  drywall(g, L, q) {
    if (!q.end && !q.turn) return;
    const r = q.r;
    let y = -0.1;
    for (let i = 0; i < 4; i++) {
      const h = 0.27 + r() * 0.04;
      setBox(
        g,
        (r() - 0.5) * 0.03,
        y,
        (r() - 0.5) * 0.03,
        (r() - 0.5) * 0.12,
        0,
        0,
        [0.6 - i * 0.02, h - 0.012, 0.6 - i * 0.02],
        GREY(r),
        0,
        0.95,
      );
      y += h;
    }
    setBox(g, 0, y, 0, 0.1, 0, 0, [0.72, 0.1, 0.72], shade(GREY(r), 1.08), 0, 0.94);
    if (r() < 0.6) g.blob([0.08, y + 0.09, 0.06], [0.24, 0.055, 0.22], 1, [0.44, 0.54, 0.24], 0, { bump: 0.6, seed: r() * 9 });
  },
  hedge(g, L, q) {
    if (!q.end && !q.turn) return;
    const r = q.r,
      e = q.end ? 1.22 : 1.06;
    g.blob([0, 0.56 * e, 0], [0.4, 0.62 * e, 0.4], 1, [0.2, 0.33, 0.15], MAT.LEAF, { bump: 0.12, seed: r() * 9, lo: [0.12, 0.2, 0.11] });
    for (let i = 0; i < (q.end ? 15 : 9); i++) {
      const a = i * 2.4,
        y = 0.16 + ((i + 0.5) / (q.end ? 15 : 9)) * 1.1 * e,
        w = 0.37 * (y > 1.0 * e ? 0.62 : 1);
      L.card(
        [Math.cos(a) * w, y, Math.sin(a) * w],
        V3.norm([Math.cos(a), y > e ? 1.4 : 0.35, Math.sin(a)]),
        0.27,
        TL.SMALL,
        (r() * 8) | 0,
        clamp(0.22 + y * 0.48 + r() * 0.14, 0, 1),
      );
    }
  },
  string(g, L, q) {
    const r = q.r,
      c = pick(OLDW, r);
    limb(
      g,
      [
        [0, -0.4, 0],
        [(r() - 0.5) * 0.05, 1.8, 0],
        [0, 3.62, 0],
      ],
      [0.095, 0.08, 0.06],
      shade(c, 0.9),
      5,
      7,
      { cap: [0.82, 0.68, 0.49] },
    );
    lash(g, 0, 3.36, 0, 0.078, 3);
    g.blob([0, 3.68, 0], 0.085, 1, [0.88, 0.68, 0.28], 0, { lo: [0.62, 0.44, 0.18] });
  },
};
/* the piece itself. q: l half its length, v the choice, r dice of its own, si the season, up: the rails are in their cups */
const FORMS = {
  rail(g, L, q) {
    const r = q.r,
      l = q.l;
    [0.36, 0.73, 1.08].forEach((y, i) => {
      const c = shade(pick(OLDW, r), 0.92 + r() * 0.2),
        z = i % 2 ? 0.055 : -0.055,
        R0 = 0.056 + r() * 0.014,
        w = () => (r() - 0.5) * 0.07;
      limb(
        g,
        [
          [-l - 0.17, y + w(), z + w() * 0.4],
          [(r() - 0.5) * l, y - 0.02 + w() * 0.6, z],
          [l + 0.17, y + w(), z + w() * 0.4],
        ],
        [R0, R0 * 0.94, R0 * 0.84],
        c,
        0,
        5,
        { cap: [0.84, 0.7, 0.5], top: shade(c, 1.12) },
      );
      g.v.length;
    });
  },
  board(g, L, q) {
    const r = q.r;
    for (const y of [0.28, 0.64, 1.0])
      g.box(0, y + (r() - 0.5) * 0.008, 0.088, q.l * 2 - 0.012, 0.17, 0.036, shade(WHITE, 0.955 + r() * 0.05));
    g.box(0, 0.24, 0.112, 0.1, 0.98, 0.014, shade(WHITE, 0.93));
  },
  picket(g, L, q) {
    const l = q.l,
      n = Math.max(3, Math.round((l * 2) / 0.185)),
      W = WHITE;
    for (const y of [0.24, 0.6]) g.box(0, y, -0.035, l * 2, 0.075, 0.035, shade(W, 0.92));
    for (let i = 0; i < n; i++) {
      const x = -l + ((i + 0.5) / n) * l * 2,
        k = Math.abs(x / l);
      paling(g, x, 0, 0.095, 0.7 + 0.13 * k * k, 0.022, shade(W, 0.955 + q.r() * 0.05));
    }
  },
  drywall(g, L, q) {
    const r = q.r,
      l = q.l;
    let y = -0.08;
    for (let k = 0; k < 4; k++) {
      const h = [0.29, 0.26, 0.22, 0.19][k],
        t = [0.5, 0.46, 0.42, 0.38][k];
      let x = -l + (k % 2 ? -0.02 : -0.16 * r());
      while (x < l - 0.02) {
        let w = 0.3 + r() * 0.4;
        if (l - x - w < 0.2) w = l - x;
        const c = GREY(r),
          a = x + 0.009,
          b = x + w - 0.009,
          y0 = y + r() * 0.012,
          y1 = y + h - 0.012 + (r() - 0.5) * 0.012,
          u = t / 2 + r() * 0.025,
          v = t / 2 + r() * 0.025,
          lo = shade(c, 0.84);
        faceN(g, [a, y0, u], [b, y0, u], [b - 0.01, y1, u - 0.012], [a + 0.01, y1, u - 0.012], [0, 0.06, 1], lo, 0, c);
        faceN(g, [a, y0, -v], [b, y0, -v], [b - 0.01, y1, -v + 0.012], [a + 0.01, y1, -v + 0.012], [0, 0.06, -1], lo, 0, c);
        faceN(
          g,
          [a + 0.01, y1, -v + 0.012],
          [b - 0.01, y1, -v + 0.012],
          [b - 0.01, y1, u - 0.012],
          [a + 0.01, y1, u - 0.012],
          [0, 1, 0],
          shade(c, 1.05),
        );
        x += w;
      }
      y += h;
    }
    g.box(0, -0.1, 0, l * 2 - 0.01, y + 0.06, 0.36, [0.36, 0.35, 0.32], 0, 0.86);
    for (let x = -l + 0.04; x < l - 0.06;) {
      const w = 0.15 + r() * 0.12,
        h = 0.13 + r() * 0.06;
      setBox(
        g,
        x + w / 2,
        y - 0.015,
        0,
        (r() - 0.5) * 0.1,
        (r() - 0.5) * 0.08,
        (r() - 0.5) * 0.16,
        [w - 0.014, h, 0.4 + r() * 0.05],
        shade(GREY(r), 1.06),
        0,
        0.82,
      );
      x += w;
    }
    for (let i = 0; i < 2; i++)
      if (r() < 0.62) {
        const s = r() < 0.5 ? -1 : 1;
        g.blob(
          [(r() - 0.5) * l * 1.7, r() < 0.5 ? y + 0.1 : 0.1 + r() * 0.3, s * (0.1 + r() * 0.12)],
          [0.16 + r() * 0.16, 0.045 + r() * 0.05, 0.12],
          0,
          [0.43, 0.53, 0.24],
          0,
          { bump: 0.5, seed: r() * 9 },
        );
      }
    for (let i = 0; i < 2; i++)
      L.card([(r() - 0.5) * l * 1.8, 0.1, (r() < 0.5 ? -1 : 1) * 0.3], [0, 1, 0], 0.2 + r() * 0.1, TL.TUFT, (r() * 8) | 0, 0.4 + r() * 0.3);
  },
  hedge(g, L, q) {
    const r = q.r,
      l = q.l,
      n = Math.max(2, Math.round((l * 2) / 0.8)),
      hi = 1.1,
      D = [0.2, 0.33, 0.15],
      lo = [0.12, 0.2, 0.11];
    for (let i = 0; i < n; i++) {
      const a = lerp(-l, l, i / n),
        b = lerp(-l, l, (i + 1) / n),
        w = 0.355;
      for (const s of [-1, 1]) {
        faceN(g, [a, -0.05, s * w], [b, -0.05, s * w], [b, hi - 0.14, s * w], [a, hi - 0.14, s * w], [0, 0, s], lo, MAT.LEAF, D);
        faceN(
          g,
          [a, hi - 0.14, s * w],
          [b, hi - 0.14, s * w],
          [b, hi - 0.02, s * w * 0.62],
          [a, hi - 0.02, s * w * 0.62],
          V3.norm([0, 1, s]),
          D,
          MAT.LEAF,
        );
      }
      faceN(
        g,
        [a, hi - 0.02, -w * 0.62],
        [b, hi - 0.02, -w * 0.62],
        [b, hi - 0.02, w * 0.62],
        [a, hi - 0.02, w * 0.62],
        [0, 1, 0],
        shade(D, 1.1),
        MAT.LEAF,
      );
    }
    const m = Math.round((l * 2) / 0.285);
    for (let i = 0; i < m; i++) {
      const x = -l + ((i + 0.5) / m) * l * 2;
      for (const s of [-1, 1])
        for (const [y, k] of [
          [0.2, 0],
          [0.55, 1],
          [0.88, 0],
        ])
          L.card(
            [x + (k ? 0.13 : 0) + (r() - 0.5) * 0.1, y + (r() - 0.5) * 0.12, s * (0.37 + r() * 0.03)],
            V3.norm([(r() - 0.5) * 0.5, 0.25, s]),
            0.245 + r() * 0.05,
            TL.SMALL,
            (r() * 8) | 0,
            clamp(0.2 + y * 0.46 + (r() - 0.5) * 0.18, 0, 1),
          );
      for (const z of [-0.19, 0.19])
        L.card(
          [x + (r() - 0.5) * 0.14, hi + 0.01 + r() * 0.035, z + (r() - 0.5) * 0.08],
          V3.norm([(r() - 0.5) * 0.5, 1, z]),
          0.25 + r() * 0.05,
          TL.SMALL,
          (r() * 8) | 0,
          0.74 + r() * 0.24,
        );
    }
  },
  gate(g) {
    for (const s of [-1, 1]) {
      const x = s * 1.85;
      g.box(x, -0.3, 0, 0.27, 1.95, 0.27, [0.46, 0.33, 0.23], 0, 0.94);
      g.box(x, 1.62, 0, 0.33, 0.06, 0.33, [0.4, 0.28, 0.2]);
      g.box(x, 1.68, 0, 0.29, 0.12, 0.29, [0.55, 0.4, 0.28], 0, 0.2);
      g.box(x, -0.02, 0, 0.36, 0.12, 0.36, [0.6, 0.59, 0.55], 0, 0.9);
    }
    for (const y of [0.34, 1.1]) g.box(-1.7, y, 0, 0.06, 0.1, 0.16, IRONW);
    g.box(1.7, 0.92, 0.02, 0.05, 0.16, 0.12, IRONW);
  },
  pair(g) {
    for (const s of [-1, 1]) {
      const x = s * 2.1;
      g.box(x, -0.3, 0, 0.24, 1.96, 0.24, shade(WHITE, 0.97));
      g.box(x, 1.64, 0, 0.32, 0.06, 0.32, WHITE);
      g.blob([x, 1.83, 0], 0.135, 1, WHITE, 0, { lo: shade(WHITE, 0.8) });
      g.box(x, -0.02, 0, 0.34, 0.14, 0.34, shade(WHITE, 0.82));
      for (const y of [0.34, 1.06]) g.box(x - s * 0.14, y, 0, 0.06, 0.1, 0.14, IRONW);
    }
  },
  arch(g, L, q) {
    const r = q.r,
      W = [0.52, 0.37, 0.26],
      cut = [0.84, 0.69, 0.49];
    for (const s of [-1, 1]) {
      const x = s * 2.7;
      limb(
        g,
        [
          [x + s * 0.06, -0.5, 0],
          [x + s * 0.03, 1.6, 0],
          [x, 4.86, 0],
        ],
        [0.255, 0.225, 0.185],
        W,
        5,
        9,
        { cap: cut, flute: 0.05 },
      );
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU;
        hew(g, [x + Math.cos(a) * 0.36, 0.1, Math.sin(a) * 0.36], [0.21, 0.2 + r() * 0.08, 0.19], 70 + i + s, {
          det: 1,
          faces: 9,
          col: GREY(r),
          lo: [0.42, 0.42, 0.4],
          m: 0,
        });
      }
      sweep(
        g,
        [
          [x - s * 0.1, 3.55, 0],
          [x - s * 0.78, 4.42, 0],
        ],
        0.13,
        0.15,
        shade(W, 0.92),
        0,
        [0, 0, 1],
      );
      lash(g, x, 4.3, 0, 0.232, 4);
    }
    limb(
      g,
      [
        [-3.45, 4.56, 0],
        [-1.2, 4.63, 0.01],
        [1.2, 4.64, -0.01],
        [3.45, 4.58, 0],
      ],
      [0.165, 0.172, 0.172, 0.16],
      shade(W, 1.05),
      0,
      8,
      { cap: cut },
    );
    g.cyl([-3.45, 4.56, 0], [-3.47, 4.56, 0], 0.165, 0.165, 8, cut);
    limb(
      g,
      [
        [-3.05, 4.98, 0],
        [0, 5.04, 0],
        [3.05, 4.98, 0],
      ],
      [0.075, 0.08, 0.075],
      shade(W, 0.9),
      0,
      6,
      { cap: cut },
    );
    for (const x of [-0.86, 0.86]) for (const z of [-0.04, 0.04]) g.cyl([x, 4.5, z], [x, 4.12, z], 0.018, 0.018, 4, IRONW, 0, false);
    g.box(0, 3.42, 0, 2.35, 0.72, 0.09, [0.62, 0.44, 0.3]);
    for (const y of [3.4, 4.08]) g.box(0, y, 0, 2.47, 0.085, 0.135, [0.42, 0.29, 0.2]);
    for (const x of [-1.19, 1.19]) g.box(x, 3.4, 0, 0.085, 0.76, 0.135, [0.42, 0.29, 0.2]);
    for (const z of [-1, 1]) {
      const P = [],
        n = 11;
      for (let i = 0; i <= n; i++) {
        const a = lerp(-0.72, Math.PI + 0.72, i / n);
        P.push([Math.cos(a) * 0.185, 3.8 + Math.sin(a) * 0.215, z * 0.062]);
      }
      for (let i = 0; i < n; i++) g.cyl(P[i], P[i + 1], 0.034, 0.034, 5, [0.96, 0.76, 0.3], 0, i === 0 || i === n - 1);
      for (const s of [-1, 1]) {
        g.box(s * 0.66, 3.76, z * 0.052, 0.52, 0.035, 0.014, [0.96, 0.76, 0.3]);
        g.blob([s * 0.98, 3.777, z * 0.055], [0.045, 0.045, 0.02], 0, [0.96, 0.76, 0.3]);
      }
    }
    for (const s of [-1, 1]) {
      sweep(
        g,
        [
          [s * 2.62, 3.22, 0],
          [s * 2.22, 3.3, 0],
        ],
        0.05,
        0.05,
        IRONW,
        0,
        [0, 0, 1],
      );
      g.cyl([s * 2.24, 3.28, 0], [s * 2.24, 3.13, 0], 0.012, 0.012, 4, IRONW, 0, false);
      lampHead(g, s * 2.24, 2.7, 0, 1.05);
    }
  },
  rose(g, L, q) {
    const r = q.r,
      W = shade(WHITE, 0.97),
      w = 1.45,
      D = 0.42,
      spring = 2.35,
      arc = (t) => {
        const a = t * Math.PI;
        return [-Math.cos(a) * w, spring + Math.sin(a) * 1.3];
      },
      N = 14;
    for (const z of [-D, D]) {
      for (const s of [-1, 1]) g.box(s * w, -0.2, z, 0.085, spring + 0.22, 0.085, W);
      const P = [];
      for (let i = 0; i <= N; i++) {
        const [x, y] = arc(i / N);
        P.push([x, y, z]);
      }
      sweep(g, P, 0.06, 0.085, W, 0, [0, 0, 1]);
    }
    for (const s of [-1, 1]) for (let y = 0.32; y < spring; y += 0.34) g.box(s * w, y, 0, 0.045, 0.05, D * 2, W);
    for (let i = 1; i < N; i++) {
      const [x, y] = arc(i / N);
      g.box(x, y - 0.02, 0, 0.05, 0.045, D * 2 + 0.12, W);
    }
    for (const s of [-1, 1]) g.box(s * w, 0, 0, 0.34, 0.15, 1.1, [0.55, 0.4, 0.28]);
    const ROSY = [
        [0.96, 0.52, 0.6],
        [0.98, 0.8, 0.8],
        [0.88, 0.26, 0.3],
        [1, 0.94, 0.86],
      ],
      sleep = q.si === 3;
    for (let i = 0; i < 74; i++) {
      const u = r(),
        t = u * (spring * 2 + 4.1);
      let x, y, n;
      if (t < spring) {
        x = -w;
        y = t;
        n = [-1, 0.15, 0];
      } else if (t > spring + 4.1) {
        x = w;
        y = t - spring - 4.1;
        n = [1, 0.15, 0];
      } else {
        const a = (t - spring) / 4.1;
        [x, y] = arc(a);
        n = [-Math.cos(a * Math.PI), Math.sin(a * Math.PI) + 0.2, 0];
      }
      const z = (r() - 0.5) * 2 * (D + 0.1),
        o = 0.06 + r() * 0.1;
      if (y < 0.2) continue;
      const p = [x + n[0] * o, y + n[1] * o, z];
      if (!sleep || i % 3 === 0)
        L.card(
          p,
          V3.norm([n[0], n[1] + 0.3, z]),
          0.22 + r() * 0.1,
          TL.SMALL,
          (r() * 8) | 0,
          clamp((sleep ? 0.12 : 0.3) + y * 0.15 + r() * 0.2, 0, 1),
        );
      if (!sleep && i % 2) {
        const c = pick(ROSY, r);
        g.blob([p[0] + n[0] * 0.1, p[1] + n[1] * 0.1, p[2] + (z > 0 ? 0.06 : -0.06)], [0.072, 0.066, 0.072], 0, c, 0, {
          bump: 0.3,
          seed: i,
          lo: shade(c, 0.76),
        });
      }
    }
    for (const s of [-1, 1])
      for (const z of [-0.3, 0.3])
        limb(
          g,
          [
            [s * (w + 0.05), 0.1, z],
            [s * (w + 0.1), 1.0, -z * 0.6],
            [s * (w + 0.04), 2.2, z * 0.5],
          ],
          [0.026, 0.02, 0.012],
          [0.4, 0.32, 0.22],
          5,
          4,
        );
  },
  gravel() {},
  cobble() {},
  brick() {},
  step(g, L, q) {
    const r = q.r,
      n = Math.max(1, Math.round((q.l * 2) / 0.72));
    for (let i = 0; i < n; i++)
      flag2(
        g,
        -q.l + ((i + 0.5) / n) * q.l * 2 + (r() - 0.5) * 0.1,
        (i % 2 ? 0.2 : -0.2) + (r() - 0.5) * 0.12,
        0.36 + r() * 0.07,
        0.29 + r() * 0.07,
        r() * TAU,
        0.055 + r() * 0.015,
        shade(GREY(r), 1.04),
        r,
      );
  },
  walk(g, L, q) {
    const r = q.r,
      n = Math.max(2, Math.round((q.l * 2) / 0.27)),
      H1 = 1.12;
    for (const z of [-0.72, 0.72]) g.box(0, -0.04, z, q.l * 2, 0.09, 0.14, [0.4, 0.3, 0.22]);
    for (let i = 0; i < n; i++) {
      const a = -q.l + (i / n) * q.l * 2,
        b = -q.l + ((i + 1) / n) * q.l * 2;
      setBox(
        g,
        (a + b) / 2,
        0.05 + r() * 0.006,
        (r() - 0.5) * 0.05,
        (r() - 0.5) * 0.02,
        0,
        0,
        [b - a - 0.022, 0.04, (H1 + r() * 0.05) * 2],
        shade(pick(WOODS, r), 0.84 + r() * 0.16),
      );
    }
  },
  lamp(g, L, q) {
    const W = [0.5, 0.36, 0.25];
    g.box(0, -0.3, 0, 0.15, 2.36, 0.15, W, 0, 0.82);
    g.box(0, -0.02, 0, 0.3, 0.16, 0.3, [0.62, 0.61, 0.57], 0, 0.86);
    for (const s of [-1, 1])
      sweep(
        g,
        [
          [s * 0.05, 1.72, 0],
          [s * 0.19, 1.98, 0],
        ],
        0.035,
        0.045,
        shade(W, 0.85),
        0,
        [0, 0, 1],
      );
    g.box(0, 2.02, 0, 0.46, 0.05, 0.3, shade(W, 0.9));
    lampHead(g, 0, 2.1, 0, 1.12);
  },
  crook(g) {
    const P = [
      [0, -0.3, 0],
      [0, 1.0, 0],
      [0, 2.05, 0],
    ];
    for (let i = 1; i <= 9; i++) {
      const a = (i / 9) * Math.PI * 1.12;
      P.push([0.27 - Math.cos(a) * 0.27, 2.05 + Math.sin(a) * 0.32, 0]);
    }
    limb(
      g,
      P,
      P.map((p, i) => (i < 3 ? 0.034 - i * 0.003 : 0.026)),
      IRONW,
      0,
      6,
      { cap: IRONW },
    );
    const e = P[P.length - 1];
    g.blob([e[0], e[1] - 0.02, 0], 0.036, 0, IRONW);
    for (const s of [-1, 1]) g.cyl([0, 0.46, 0], [s * 0.17, -0.02, s * 0.1], 0.016, 0.016, 4, IRONW, 0, false);
    g.cyl([0.54, 1.95, 0], [0.54, 1.8, 0], 0.01, 0.01, 4, IRONW, 0, false);
    lampHead(g, 0.54, 1.4, 0, 0.98);
  },
  toro(g, L, q) {
    const st = [0.65, 0.64, 0.6],
      r = q.r;
    setBox(g, 0, -0.15, 0, 0.1, 0, 0, [0.66, 0.3, 0.66], shade(st, 0.92), 0, 0.9);
    g.cyl([0, 0.13, 0], [0, 0.72, 0], 0.16, 0.125, 8, shade(st, 0.96));
    g.box(0, 0.7, 0, 0.5, 0.11, 0.5, shade(st, 1.05));
    g.box(0, 0.81, 0, 0.32, 0.3, 0.32, [1, 0.86, 0.52], MAT.GLOW);
    lamps.push([0, 0.97, 0]);
    for (const i of [-1, 1]) for (const j of [-1, 1]) g.box(i * 0.165, 0.81, j * 0.165, 0.075, 0.3, 0.075, st);
    g.box(0, 1.11, 0, 0.8, 0.05, 0.8, shade(st, 1.02));
    g.box(0, 1.16, 0, 0.78, 0.22, 0.78, st, 0, 0.26);
    g.blob([0, 1.46, 0], [0.085, 0.125, 0.085], 1, st);
    g.blob([0.12, 1.24, 0.1], [0.24, 0.06, 0.2], 1, [0.44, 0.54, 0.24], 0, { bump: 0.5, seed: r() * 9 });
  },
  string(g, L, q) {
    const n = Math.max(3, Math.round((q.l * 2) / 0.68)),
      sag = 0.1 + q.l * 0.085,
      P = (t) => [lerp(-q.l, q.l, t), 3.46 - sag * 4 * t * (1 - t), 0],
      C2 = [
        [1, 0.52, 0.44],
        [1, 0.84, 0.42],
        [0.56, 0.9, 0.62],
        [0.5, 0.76, 1],
        [0.96, 0.62, 0.92],
      ];
    for (let i = 0; i < n * 2; i++) g.cyl(P(i / n / 2), P((i + 1) / n / 2), 0.013, 0.013, 4, [0.26, 0.24, 0.24], 0, false);
    for (let i = 0; i < n; i++) {
      const p = P((i + 0.5) / n),
        c = q.v ? C2[(i + (q.sd | 0)) % 5] : [1, 0.87, 0.56];
      g.cyl([p[0], p[1], 0], [p[0], p[1] - 0.055, 0], 0.02, 0.026, 5, IRONW, 0, false);
      g.blob([p[0], p[1] - (q.v ? 0.15 : 0.1), 0], q.v ? [0.105, 0.115, 0.105] : [0.06, 0.068, 0.06], q.v ? 1 : 0, c, MAT.GLOW);
      lamps.push([p[0], p[1] - 0.12, 0, q.v ? 0.42 : 0.3, c]);
    }
  },
  bed(g, L, q) {
    const W = [0.55, 0.4, 0.28],
      P = [];
    for (const s of [-1, 1]) {
      g.box(0, -0.08, s * 0.53, 3.08, 0.28, 0.1, W);
      g.box(s * 1.49, -0.08, 0, 0.1, 0.28, 1.14, shade(W, 0.92));
    }
    for (const i of [-1, 1]) for (const j of [-1, 1]) g.box(i * 1.49, -0.08, j * 0.53, 0.14, 0.34, 0.14, shade(W, 0.8));
    g.box(0, 0, 0, 2.94, 0.15, 1.02, [0.34, 0.24, 0.17], 0, 0.97);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++)
        P.push([-1.28 + i * 0.32 + (q.r() - 0.5) * 0.1, (j - 1) * 0.33 + (q.r() - 0.5) * 0.08, j === 1 ? 0.46 : 0.32]);
    plant2(g, L, P, 0.13, q);
  },
  round(g, L, q) {
    const r = q.r,
      P = [];
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * TAU + r() * 0.08;
      hew(g, [Math.cos(a) * 1.02, 0.07, Math.sin(a) * 1.02], [0.23 + r() * 0.04, 0.14 + r() * 0.05, 0.15 + r() * 0.03], 30 + i, {
        det: 1,
        faces: 8,
        col: GREY(r),
        lo: [0.44, 0.43, 0.4],
        m: 0,
      });
    }
    g.blob([0, -0.1, 0], [1.0, 0.34, 1.0], 1, [0.34, 0.24, 0.17]);
    for (const [R0, n, h] of [
      [0, 1, 0.66],
      [0.3, 5, 0.54],
      [0.56, 9, 0.4],
      [0.8, 13, 0.28],
    ])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + R0 * 3;
        P.push([Math.cos(a) * R0, Math.sin(a) * R0, h]);
      }
    P.forEach((p, i) => {
      const y = 0.23 - 0.19 * Math.hypot(p[0], p[1]) ** 2;
      q.v0 = 1;
      plant2(g, L, [p], y, { ...q, r });
    });
  },
  tub(g, L, q) {
    const W = [0.62, 0.45, 0.31],
      P = [[0, 0, 0.4]];
    g.cyl([0, 0, 0], [0, 0.5, 0], 0.335, 0.42, 12, W, 0, false, shade(W, 1.12));
    for (const y of [0.09, 0.37]) g.cyl([0, y, 0], [0, y + 0.055, 0], 0.35 + y * 0.17, 0.36 + y * 0.17, 12, IRONW, 0, false);
    g.cyl([0, 0.4, 0], [0, 0.455, 0], 0.39, 0.39, 12, [0.34, 0.24, 0.17]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = ((i + 1) / 12) * TAU,
        p = (t, k) => [Math.cos(t) * k, 0.5, Math.sin(t) * k];
      faceN(g, p(a, 0.42), p(b, 0.42), p(b, 0.365), p(a, 0.365), [0, 1, 0], shade(W, 1.2));
      faceN(
        g,
        p(a, 0.365),
        p(b, 0.365),
        [Math.cos(b) * 0.36, 0.44, Math.sin(b) * 0.36],
        [Math.cos(a) * 0.36, 0.44, Math.sin(a) * 0.36],
        [-Math.cos(a), 0, -Math.sin(a)],
        shade(W, 0.6),
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      P.push([Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.28]);
    }
    plant2(g, L, P, 0.44, q);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4;
      L.card([Math.cos(a) * 0.4, 0.47, Math.sin(a) * 0.4], V3.norm([Math.cos(a), 0.5, Math.sin(a)]), 0.17, TL.SMALL, i, 0.55);
    }
  },
  barrow(g, L, q) {
    const W = [0.4, 0.56, 0.5],
      T = [0.6, 0.44, 0.31],
      P = [];
    for (const s of [-1, 1]) {
      sweep(
        g,
        [
          [0.86, 0.13, s * 0.1],
          [0.1, 0.3, s * 0.24],
          [-1.1, 0.6, s * 0.3],
        ],
        0.055,
        0.06,
        T,
      );
      faceN(
        g,
        [-0.52, 0.36, s * 0.27],
        [0.44, 0.3, s * 0.22],
        [0.58, 0.66, s * 0.34],
        [-0.6, 0.7, s * 0.38],
        V3.norm([0, -0.2, s]),
        shade(W, 0.84),
        0,
        W,
      );
      faceN(
        g,
        [-0.5, 0.37, s * 0.25],
        [0.42, 0.31, s * 0.2],
        [0.55, 0.66, s * 0.32],
        [-0.57, 0.7, s * 0.36],
        V3.norm([0, 0.2, -s]),
        shade(W, 0.6),
      );
      sweep(
        g,
        [
          [-0.42, 0.48, s * 0.27],
          [-0.58, -0.02, s * 0.3],
        ],
        0.05,
        0.05,
        T,
      );
    }
    faceN(g, [-0.52, 0.36, -0.27], [-0.52, 0.36, 0.27], [-0.6, 0.7, 0.38], [-0.6, 0.7, -0.38], [-1, 0.1, 0], shade(W, 0.84), 0, W);
    faceN(g, [0.44, 0.3, -0.22], [0.44, 0.3, 0.22], [0.58, 0.66, 0.34], [0.58, 0.66, -0.34], [1, 0, 0], shade(W, 0.84), 0, W);
    faceN(g, [-0.52, 0.36, -0.27], [0.44, 0.3, -0.22], [0.44, 0.3, 0.22], [-0.52, 0.36, 0.27], [0, -1, 0], shade(W, 0.5));
    g.box(-0.01, 0.52, 0, 1.06, 0.07, 0.6, [0.34, 0.24, 0.17]);
    g.cyl([0.86, 0.2, -0.05], [0.86, 0.2, 0.05], 0.205, 0.205, 12, T);
    g.cyl([0.86, 0.2, -0.055], [0.86, 0.2, 0.055], 0.06, 0.06, 7, IRONW);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) P.push([-0.4 + i * 0.27, (j - 0.5) * 0.3, 0.28 + (i % 2) * 0.08]);
    plant2(g, L, P, 0.57, q);
    for (let i = 0; i < 6; i++)
      L.card([-0.45 + i * 0.2, 0.68, (i % 2 ? 1 : -1) * 0.36], V3.norm([0, 0.5, i % 2 ? 1 : -1]), 0.16, TL.SMALL, i, 0.55);
  },
  cross(g, L, q) {
    const c = PAINT[q.v];
    for (const s of [-1, 1]) stand2(g, s * 1.92, 0, s, 1.15, c);
    if (q.up) {
      pole2(g, -1.86, 1.86, 0.18, -0.055, c, { y1: 0.86 });
      pole2(g, -1.86, 1.86, 0.86, 0.055, c, { y1: 0.18 });
    }
  },
  upright(g, L, q) {
    const c = PAINT[q.v];
    for (const s of [-1, 1]) stand2(g, s * 1.92, 0, s, 1.42, c);
    if (q.up) for (const y of [0.36, 0.69, 1.02]) pole2(g, -1.86, 1.86, y, 0.07, y === 0.69 ? [0, c[2], c[1]] : c);
    for (const s of [-1, 1]) for (const y of [0.31, 0.64, 0.97]) g.box(s * 1.86, y, 0.06, 0.08, 0.04, 0.12, IRONW);
  },
  oxer(g, L, q) {
    const c = PAINT[q.v];
    for (const z of [-0.45, 0.45])
      for (const s of [-1, 1]) {
        stand2(g, s * 1.92, z, s, 1.38, c);
      }
    if (q.up) {
      for (const y of [0.34, 0.64, 0.94]) pole2(g, -1.86, 1.86, y, -0.45, y === 0.64 ? [0, c[2], c[1]] : c);
      pole2(g, -1.86, 1.86, 1.05, 0.45, c);
    }
    g.box(0, 0, 0, 3.0, 0.26, 0.34, [0.55, 0.4, 0.28]);
    const P = [];
    for (let i = 0; i < 9; i++) P.push([-1.3 + i * 0.325, 0, 0.2]);
    plant2(g, L, P, 0.24, { ...q, v: [3, 1, 2, 4][q.v] });
  },
  blocks(g, L, q) {
    const c = PAINT[q.v],
      r = q.r;
    for (const s of [-1, 1]) {
      g.box(s * 1.98, -0.1, 0, 0.4, 1.42, 0.46, WHITE);
      g.box(s * 1.98, 1.32, 0, 0.5, 0.08, 0.56, c[1]);
      g.box(s * 1.98, 1.4, 0, 0.44, 0.2, 0.5, c[1], 0, 0.2);
    }
    for (let k = 0; k < 3; k++)
      for (let i = -1; i < 6; i++) {
        const w = 0.6,
          a = Math.max(-1.78, -1.8 + i * w + ((k % 2) * w) / 2),
          b = Math.min(1.78, -1.8 + (i + 1) * w + ((k % 2) * w) / 2);
        if (b - a < 0.08) continue;
        g.box((a + b) / 2, k * 0.27, 0, b - a - 0.018, 0.262, 0.34, shade((i + k) % 2 ? c[2] : c[1], 0.95 + r() * 0.07));
      }
    if (q.up) for (let i = 0; i < 6; i++) cope2(g, -1.5 + i * 0.6, 0.81, 0, c, i);
  },
  logs(g, L, q) {
    const r = q.r,
      cut = [0.86, 0.71, 0.5],
      P = [
        [0, 0.17],
        [-0.34, 0.17],
        [0.34, 0.17],
        [-0.17, 0.46],
        [0.17, 0.46],
        [0, 0.7],
      ];
    P.forEach(([z, y], i) => {
      const R0 = 0.165 + r() * 0.02,
        o = (r() - 0.5) * 0.22,
        c = shade([0.5, 0.38, 0.28], 0.88 + r() * 0.3);
      g.cyl([-1.72 + o, y, z], [1.72 + o, y, z], R0, R0 * 0.95, 9, c, 0, true);
      for (const s of [-1, 1]) {
        const x = s * 1.722 + o;
        g.cyl([x, y, z], [x + s * 0.006, y, z], R0 * 0.93, R0 * 0.93, 9, cut);
        g.cyl([x + s * 0.006, y, z], [x + s * 0.01, y, z], R0 * 0.42, R0 * 0.42, 7, shade(cut, 0.84));
      }
    });
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) g.box(s * 1.05, -0.2, z, 0.11, 0.82, 0.11, [0.44, 0.32, 0.23]);
    g.blob([0.4, 0.84, 0.02], [0.42, 0.05, 0.13], 1, [0.43, 0.53, 0.24], 0, { bump: 0.5, seed: 3 });
  },
  bales(g, L, q) {
    const c = PAINT[q.v];
    for (const s of [-1, 1]) stand2(g, s * 1.98, 0, s, 1.25, c);
    [-1.14, 0, 1.14].forEach((x, i) => hayBale(g, x, 0, 0, (i - 1) * 0.05));
    if (q.up) pole2(g, -1.92, 1.92, 0.88, 0, c);
    for (let i = 0; i < 6; i++)
      g.blob([(q.r() - 0.5) * 3.2, 0.02, (q.r() < 0.5 ? -1 : 1) * (0.45 + q.r() * 0.2)], [0.16, 0.03, 0.1], 0, C.hay, 0, {
        bump: 0.4,
        seed: i,
      });
  },
};
/* a rounded block from the top of the painted wall */
function cope2(g, x, y, z, c, i) {
  const k = shade(i % 2 ? c[1] : c[2], 1.0);
  g.box(x, y, z, 0.575, 0.15, 0.38, k);
  g.box(x, y + 0.15, z, 0.575, 0.09, 0.38, k, 0, 0.72);
}
/* what swings or falls, made once: gate leaves with their hinge at the origin, loose poles, loose blocks */
const LOOSE = {};
const loose = (k) => {
  if (!LOOSE[k]) {
    const g = new Geo();
    looseIn(g, k);
    LOOSE[k] = g.build();
  }
  return LOOSE[k];
};
function looseIn(g, k) {
  const W = [0.66, 0.49, 0.34];
  if (k === 'gate') {
    const w = 3.36;
    for (const y of [0.2, 0.42, 0.66, 0.9, 1.16]) g.box(w / 2 + 0.04, y, 0, w, 0.1, 0.045, shade(W, y === 0.66 ? 0.95 : 1));
    for (const x of [0.09, w - 0.02]) g.box(x, 0.12, 0, 0.13, 1.2, 0.075, shade(W, 0.92));
    g.box(w / 2, 0.16, 0.035, 0.09, 1.1, 0.03, shade(W, 0.92));
    sweep(
      g,
      [
        [0.16, 0.24, -0.036],
        [w - 0.1, 1.18, -0.036],
      ],
      0.035,
      0.1,
      shade(W, 0.88),
      0,
      [0, 0, 1],
    );
    for (const y of [0.4, 1.18]) g.box(0.26, y, 0.042, 0.52, 0.06, 0.02, IRONW);
    g.box(w - 0.02, 0.98, 0.05, 0.18, 0.05, 0.03, IRONW);
  } else if (k === 'pairL' || k === 'pairR') {
    const s = k === 'pairL' ? 1 : -1,
      w = 1.9,
      top = (t) => 0.92 + 0.38 * (1 - t) ** 2;
    for (const [x, h] of [
      [0.08, 1.28],
      [w - 0.04, 0.98],
    ])
      g.box(s * x, 0.12, 0, 0.1, h, 0.07, WHITE);
    for (const y of [0.2, 0.56]) g.box((s * w) / 2, y, 0, w, 0.1, 0.05, shade(WHITE, 0.97));
    const P = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      P.push([s * lerp(0.06, w - 0.02, t), top(t), 0]);
    }
    sweep(g, P, 0.06, 0.1, WHITE, 0, [0, 0, 1]);
    for (let i = 1; i < 8; i++) {
      const t = i / 8,
        x = t * w;
      g.box(s * x, 0.28, 0, 0.035, top(t) - 0.3, 0.028, shade(WHITE, 0.96));
    }
    for (const y of [0.24, 1.1]) g.box(s * 0.2, y, 0.035, 0.36, 0.05, 0.02, IRONW);
    if (s > 0) g.box(w - 0.02, 0.72, 0.045, 0.14, 0.05, 0.03, IRONW);
  } else if (k[0] === 'p') {
    const c = PAINT[+k[1]];
    pole2(g, -1.86, 1.86, 0, 0, k[2] ? [0, c[2], c[1]] : c);
  } else if (k[0] === 'c') cope2(g, 0, 0, 0, PAINT[+k[1]], +k[2]);
}
/* A finished shape without whatever lies under the ground */
function packUp(g) {
  const p = g.pack(),
    f = new Float32Array(p.b.buffer),
    I = p.i,
    o = [];
  for (let k = 0; k < I.length; k += 3)
    if (f[I[k] * 7 + 1] > -0.02 || f[I[k + 1] * 7 + 1] > -0.02 || f[I[k + 2] * 7 + 1] > -0.02) o.push(I[k], I[k + 1], I[k + 2]);
  p.i = Uint32Array.from(o);
  return p;
}
/* the same shape further along x */
function along(p, x) {
  const b = p.b.slice(),
    f = new Float32Array(b.buffer);
  for (let k = 0; k < p.n; k++) f[k * 7] += x;
  return { b, i: p.i, n: p.n };
}
const NIL = { b: new Uint8Array(28), i: new Uint32Array(3), n: 1 },
  joined = (P, C) => {
    const m = meshOf(P.length ? P : [NIL]);
    if (C.length) m.card = meshOf(C);
    return m;
  };
/* a run of lengths with their posts, for the outline. The parts are worked out once and then only set side by side */
const KIT = {};
function runMesh(k, v, n) {
  const part = (key, f) =>
      KIT[key] ||
      (KIT[key] = (() => {
        const g = new Geo(),
          L = new Geo(),
          keep = lamps;
        lamps = [];
        f(g, L);
        lamps = keep;
        return [packUp(g), L.pack()];
      })()),
    E = PIECE[k].run,
    P = [],
    C = [],
    add = ([g, L], x) => {
      if (g.i.length) P.push(along(g, x));
      if (L.i.length) C.push(along(L, x));
    };
  for (let i = 0; i < n; i++)
    add(
      part(k + v + (i % 3), (g, L) => formAt(g, L, { k, x: (i % 3) * 7, z: 0, r: 0, l: E, v }, (i % 3) * 7, 0, 1)),
      (i + 0.5) * E,
    );
  if (POSTS[k])
    for (let i = 0; i <= n; i++) {
      const e = i && i < n ? 2 : 1,
        t = i % 2;
      add(
        part('post' + k + e + t, (g, L) => postAt(g, L, { k, x: t * 9, z: 0, r: 0, n: e }, t * 9, 0)),
        i * E,
      );
    }
  return joined(P, C);
}
/* one piece by itself, for its picture on the shelf and for the outline you place */
function pieceMesh(list, x0, z0, o = {}) {
  const g = new Geo(),
    L = new Geo(),
    keep = lamps;
  lamps = [];
  for (const q of list) {
    formAt(g, L, q, x0, z0, 1);
    if (LEAVES[q.k])
      for (const e of q.k === 'gate' ? [-1] : [-1, 1]) {
        g.push(M4.chain(M4.t(q.x - x0, 0, q.z - z0), M4.ry(q.r), M4.t(e * (PIECE[q.k].w - 0.155), 0, 0)));
        looseIn(g, q.k === 'gate' ? 'gate' : e < 0 ? 'pairL' : 'pairR');
        g.pop();
      }
  }
  if (o.pegs) pegs(g, ...o.pegs);
  if (o.posts) for (const j of o.posts) postAt(g, L, j, x0, z0);
  lamps = keep;
  if (!g.i.length) {
    g.vert([0, -9, 0], [0, 1, 0], [0, 0, 0]);
    g.i.push(0, 0, 0);
  }
  const m = g.build();
  if (L.i.length) m.card = L.build();
  return m;
}
const seedOf = (x, z) => Math.abs(Math.round(x * 91.7 + z * 377.3)) + 7;
function formAt(g, L, q, x0, z0, up = !q.down) {
  const M = M4.chain(M4.t(q.x - x0, 0, q.z - z0), M4.ry(q.r)),
    sd = seedOf(q.x, q.z);
  g.push(M);
  L.push(M);
  FORMS[q.k](g, L, { l: (q.l || 0) / 2, v: q.v || 0, r: rng(sd), sd, si: W.wx ? W.wx.si : 1, up });
  g.pop();
  L.pop();
}
function postAt(g, L, j, x0, z0) {
  const f = POSTS[j.k];
  if (!f) return;
  const M = M4.chain(M4.t(j.x - x0, 0, j.z - z0), M4.ry(j.r));
  g.push(M);
  L.push(M);
  f(g, L, { r: rng(seedOf(j.x, j.z)), end: j.n < 2, turn: j.turn });
  g.pop();
  L.pop();
}

/* ---------- the yard as it stands ---------- L: pieces; J: joints between lengths; S: what is in the way; ch: the land in sixteen squares, each one mesh */
const Y = { L: [], J: [], S: [], gates: [], lamps: [], ch: [], map: null, light: null, si: -1, dirty: 0 };
const YC = 44,
  chOf = (x, z) => clamp(Math.floor((z + YM) / YC), 0, 3) * 4 + clamp(Math.floor((x + YM) / YC), 0, 3);
const r2 = (v) => Math.round(v * 100) / 100,
  r3 = (v) => Math.round(v * 1000) / 1000;
/* the two ends of a length */
const endsOf = (q) => {
  const c = (Math.cos(q.r) * (q.l || 0)) / 2,
    s = (Math.sin(q.r) * (q.l || 0)) / 2;
  return [
    [q.x - c, q.z + s],
    [q.x + c, q.z - s],
  ];
};
const packYard = () => Y.L.map((q) => [q.k, r2(q.x), r2(q.z), r3(q.r), r2(q.l || 0), q.v || 0]);
/* what was saved, leaving out anything this version does not know */
function loadYard() {
  Y.L = (Array.isArray(G.yard) ? G.yard : [])
    .filter((a) => Array.isArray(a) && PIECE[a[0]] && isFinite(a[1]) && isFinite(a[2]) && isFinite(a[3]))
    .slice(0, YCAP)
    .map(([k, x, z, r, l, v]) => ({ k, x, z, r, l: PIECE[k].run ? +l || PIECE[k].run : 0, v: v || 0 }));
  for (const c of Y.ch) if (c.m) dropMesh(c.m);
  Y.ch = Array.from({ length: 16 }, (_, i) => ({
    m: null,
    x: ((i % 4) + 0.5) * YC - YM,
    z: ((i >> 2) + 0.5) * YC - YM,
    y: HOME_Y,
    rot: 0,
    R: 36,
    far: 700,
    dirty: 1,
  }));
  yardFacts();
}
const dropMesh = (m) => {
  m.free();
  if (m.card) m.card.free();
};
/* work out joints, obstacles and lamps again after a change. L: the pieces that changed, or nothing for all of it */
function yardFacts(L) {
  for (const c of Y.ch) if (!L) c.dirty = 1;
  if (L) for (const q of L) for (const [x, z] of [[q.x, q.z], ...endsOf(q)]) Y.ch[chOf(x, z)].dirty = 1;
  const J = (Y.J = []),
    S = (Y.S = []),
    old = new Map(Y.gates.map((g) => [g.q, g]));
  Y.gates = [];
  for (const q of Y.L) {
    const p = PIECE[q.k];
    if (p.g === 'gate') {
      const c = Math.cos(q.r),
        s = Math.sin(q.r);
      for (const e of [-1, 1]) J.push({ x: q.x + c * p.w * e, z: q.z - s * p.w * e, k: '', r: q.r, n: 2, q });
      for (const e of [-1, 1])
        S.push({ q, x: q.x + c * p.w * e, z: q.z - s * p.w * e, s, c, w: 0.15, d: q.k === 'rose' ? 0.48 : 0.17, h: 9 });
      if (LEAVES[q.k]) {
        const g = old.get(q) || { q, a: 0, to: 0, dir: 1, t: 0 };
        Y.gates.push(g);
        S.push({ q, g, x: q.x, z: q.z, s, c, w: p.w, d: p.d, h: p.h });
      }
    } else if (p.h)
      S.push({
        q,
        x: q.x,
        z: q.z,
        s: Math.sin(q.r),
        c: Math.cos(q.r),
        w: p.run ? q.l / 2 : p.w,
        d: p.d,
        h: p.h,
        soft: p.soft,
        round: q.k === 'round',
      });
  }
  for (const q of Y.L)
    if (POSTS[q.k])
      for (const [x, z] of endsOf(q)) {
        const j = J.find((j) => (j.x - x) ** 2 + (j.z - z) ** 2 < 0.06 && (!j.k || j.k === q.k || (j.k !== 'string' && q.k !== 'string')));
        if (j) {
          j.n++;
          if (Math.abs(Math.sin(j.r - q.r)) > 0.12) j.turn = 1;
        } else {
          const n = { x, z, k: q.k, r: q.r, n: 1, q };
          J.push(n);
          if (q.k === 'string') S.push({ q, x, z, s: 0, c: 1, w: 0.1, d: 0.1, h: 9 });
        }
      }
  for (const j of J)
    if (L) {
      const c = Y.ch[chOf(j.x, j.z)];
      if (L.some((q) => endsOf(q).some(([x, z]) => (j.x - x) ** 2 + (j.z - z) ** 2 < 0.06))) c.dirty = 1;
    }
  paintYard();
  Y.dirty = 1;
}
/* flowers sleep in winter */
const SEASONAL = (k) => PIECE[k].g === 'bed' || k === 'rose' || k === 'oxer';
/* build whichever squares changed. most: how many at a time, so that nothing stutters */
function yardBuild(most = 1) {
  if (Y.si !== W.wx.si) {
    Y.si = W.wx.si;
    for (const c of Y.ch) if (Y.L.some((q) => SEASONAL(q.k) && Y.ch[chOf(q.x, q.z)] === c)) c.dirty = 1;
    Y.dirty = 1;
  }
  if (!Y.dirty) return;
  let n = 0;
  for (const [i, c] of Y.ch.entries())
    if (c.dirty) {
      if (n++ >= most) return;
      c.dirty = 0;
      const P = [],
        C = [];
      c.lamps = [];
      for (const q of Y.L)
        if (chOf(q.x, q.z) === i) {
          const key = (q.down ? 'd' : 'u') + (SEASONAL(q.k) ? Y.si : '');
          if (!q.pk || q.pk.key !== key) {
            const g = new Geo(),
              L = new Geo(),
              s = Math.sin(q.r),
              k = Math.cos(q.r);
            lamps = [];
            formAt(g, L, q, c.x, c.z);
            q.pk = {
              key,
              g: packUp(g),
              L: L.pack(),
              lamps: lamps.map(([x, y, z, big, col]) => [q.x + k * x + s * z, HOME_Y + y, q.z - s * x + k * z, big || 1, col]),
            };
          }
          if (q.pk.g.i.length) P.push(q.pk.g);
          if (q.pk.L.i.length) C.push(q.pk.L);
          c.lamps.push(...q.pk.lamps);
        }
      const g = new Geo(),
        L = new Geo();
      for (const j of Y.J) if (j.k && chOf(j.x, j.z) === i) postAt(g, L, j, c.x, c.z);
      if (g.i.length) P.push(packUp(g));
      if (L.i.length) C.push(L.pack());
      if (c.m) dropMesh(c.m);
      c.m = P.length || C.length ? joined(P, C) : null;
      W.statics = W.statics.filter((s) => s !== c);
      if (c.m) W.statics.push(c);
    }
  Y.dirty = 0;
  Y.lamps = Y.ch.flatMap((c) => c.lamps || []);
  lightYard();
}
/* the ground under it all: red is how far inside a path (half way is its edge), green which kind, blue the way it runs, and alpha where no grass grows */
const LAYS = ['', 'gravel', 'cobble', 'brick', 'step', 'walk', 'soil'],
  YS = YM * 2,
  yAt = (v) => clamp(Math.floor(((v + YM) / YS) * YN), 0, YN - 1);
const paved = (x, z) => {
  if (!Y.map || Math.abs(x) >= YM || Math.abs(z) >= YM) return 0;
  const o = (yAt(z) * YN + yAt(x)) * 4;
  return Y.map[o] > 128 || Y.map[o + 1] >= 160 ? Y.map[o + 1] / 40 : 0;
};
function layOn(M, q) {
  const u = YS / YN,
    p = PIECE[q.k],
    stamp = (q, kind, w, l, soft, round) => {
      const s = Math.sin(q.r),
        c = Math.cos(q.r),
        R0 = Math.hypot(w, l) + 1.2,
        i0 = yAt(q.x - R0),
        i1 = yAt(q.x + R0),
        j0 = yAt(q.z - R0),
        j1 = yAt(q.z + R0),
        dir = Math.round(((((q.r % Math.PI) + Math.PI) % Math.PI) / Math.PI) * 255);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = (i + 0.5) * u - YM - q.x,
            dz = (j + 0.5) * u - YM - q.z,
            x = Math.abs(c * dx - s * dz),
            z = Math.abs(s * dx + c * dz),
            d = round ? w - Math.hypot(Math.max(x - l, 0), z) : Math.min(w - z, l - x),
            o = (j * YN + i) * 4;
          if (kind) {
            const v = clamp(127.5 + (d / 1.6) * 255, 0, 255);
            if (v > M[o]) {
              M[o] = v;
              if (v > 60) {
                M[o + 1] = kind * 40;
                M[o + 2] = dir;
              }
            }
          }
          const a = clamp(((d + soft) / 0.5) * 255, 0, 255);
          if (a > M[o + 3]) M[o + 3] = a;
        }
    };
  if (p.lay) stamp(q, p.lay > 3 ? 0 : p.lay, p.w, q.l / 2, p.lay === 4 ? 0.02 : 0.22, 1);
  else if (q.k === 'string') return;
  else if (p.g === 'gate') stamp(q, 0, 0.4, p.w, 0.1);
  else if (q.k === 'round') stamp(q, 0, 1.1, 0, 0.25, 1);
  else if (p.h) stamp(q, 0, p.d, p.run ? q.l / 2 : p.w, 0.16);
  /* boards and stepping stones are walked on, so the map knows them too, but they are not painted */
  if (p.lay > 3) {
    const s = Math.sin(q.r),
      c = Math.cos(q.r),
      R0 = q.l;
    for (let j = yAt(q.z - R0); j <= yAt(q.z + R0); j++)
      for (let i = yAt(q.x - R0); i <= yAt(q.x + R0); i++) {
        const dx = (i + 0.5) * u - YM - q.x,
          dz = (j + 0.5) * u - YM - q.z,
          o = (j * YN + i) * 4;
        if (Math.abs(c * dx - s * dz) < q.l / 2 && Math.abs(s * dx + c * dz) < p.w && M[o] < 128) M[o + 1] = p.lay * 40;
      }
  }
}
function paintYard() {
  const M = (Y.map = Y.map || new Uint8Array(YN * YN * 4));
  M.fill(0);
  for (const q of Y.L) layOn(M, q);
  Y.try = null;
  if (R.yT) {
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, R.yT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, YN, YN, gl.RGBA, gl.UNSIGNED_BYTE, M);
    gl.activeTexture(gl.TEXTURE0);
  }
}
/* shows on the ground what is about to be laid, by painting only the corner of the map it touches. at: a bare spot for the marker */
function tryPaint(list, at) {
  const B = [];
  for (const q of list || []) for (const [x, z] of [[q.x, q.z], ...endsOf(q)]) B.push([x, z, 3.4]);
  if (at) B.push([at[0], at[1], 1.2]);
  const box = B.length
      ? [
          yAt(Math.min(...B.map((b) => b[0] - b[2]))),
          yAt(Math.min(...B.map((b) => b[1] - b[2]))),
          yAt(Math.max(...B.map((b) => b[0] + b[2]))),
          yAt(Math.max(...B.map((b) => b[1] + b[2]))),
        ]
      : null,
    old = Y.try;
  if (!box && !old) return;
  const b = !old
    ? box
    : !box
      ? old
      : [Math.min(old[0], box[0]), Math.min(old[1], box[1]), Math.max(old[2], box[2]), Math.max(old[3], box[3])];
  const M = (Y.tmp = Y.tmp || new Uint8Array(YN * YN * 4)),
    w = b[2] - b[0] + 1;
  for (let j = b[1]; j <= b[3]; j++) {
    const o = (j * YN + b[0]) * 4;
    M.set(Y.map.subarray(o, o + w * 4), o);
  }
  for (const q of list || []) layOn(M, q);
  if (at) {
    const u = YS / YN;
    for (let j = yAt(at[1] - 0.8); j <= yAt(at[1] + 0.8); j++)
      for (let i = yAt(at[0] - 0.8); i <= yAt(at[0] + 0.8); i++) {
        const o = (j * YN + i) * 4 + 3,
          d = Math.hypot((i + 0.5) * u - YM - at[0], (j + 0.5) * u - YM - at[1]);
        M[o] = Math.max(M[o], clamp((0.95 - d) / 0.4, 0, 1) * 170);
      }
  }
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, R.yT);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, YN);
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, b[0]);
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, b[1]);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, b[0], b[1], w, b[3] - b[1] + 1, gl.RGBA, gl.UNSIGNED_BYTE, M);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
  gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0);
  gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
  gl.activeTexture(gl.TEXTURE0);
  Y.try = box;
}
/* pegs and string, set out along both sides of a path before it is laid */
function pegs(g, L, w) {
  const n = Math.max(1, Math.round(L / 3));
  for (const s of [-1, 1]) {
    const z = s * (w + 0.12);
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * L;
      g.cyl([x, -0.1, z], [x, 0.42, z], 0.032, 0.026, 5, [0.86, 0.68, 0.46]);
      if (i < n) g.cyl([x, 0.34, z], [((i + 1) / n) * L, 0.34, z], 0.013, 0.013, 4, [0.98, 0.95, 0.86], 0, false);
    }
  }
  for (const x of [0, L]) g.cyl([x, 0.34, -w - 0.12], [x, 0.34, w + 0.12], 0.013, 0.013, 4, [0.98, 0.95, 0.86], 0, false);
}
/* lamplight on the ground: red is how bright, green and blue which way the light lies */
function lightYard() {
  const F = (Y.lf = Y.lf || new Float32Array(YL * YL * 3)),
    T = (Y.light = Y.light || new Uint8Array(YL * YL * 4));
  F.fill(0);
  const u = YS / YL,
    add = (x, z, R0, k) => {
      const i0 = clamp(Math.floor((x - R0 + YM) / u), 0, YL - 1),
        i1 = clamp(Math.floor((x + R0 + YM) / u), 0, YL - 1),
        j0 = clamp(Math.floor((z - R0 + YM) / u), 0, YL - 1),
        j1 = clamp(Math.floor((z + R0 + YM) / u), 0, YL - 1);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = x - ((i + 0.5) * u - YM),
            dz = z - ((j + 0.5) * u - YM),
            d = Math.hypot(dx, dz);
          if (d >= R0) continue;
          const f = (1 - (d / R0) ** 2) ** 2 * k,
            o = (j * YL + i) * 3;
          F[o] += f;
          F[o + 1] += (dx / (d + 0.9)) * f;
          F[o + 2] += (dz / (d + 0.9)) * f;
        }
    };
  for (const [x, , z, big] of Y.lamps) add(x, z, 4 + 5.2 * big, 0.3 + 0.55 * big);
  /* windows and doors spill a little light too */
  for (const id of ['cottage', 'workshop', 'stable', 'foaling', 'lodge', 'market'])
    if (G.b[id]) {
      const b = BUILD[id],
        q = { stable: 4.4, market: 2.4 }[id] || 4.0;
      add(b.pos[0] + Math.sin(b.rot) * q, b.pos[1] + Math.cos(b.rot) * q, id === 'stable' ? 10 : 7.5, 0.42);
    }
  for (let i = 0; i < YL * YL; i++) {
    const v = F[i * 3],
      k = v > 1e-4 ? 1 / v : 0;
    T[i * 4] = Math.min(255, (v / (1 + v * 0.28)) * 255);
    T[i * 4 + 1] = clamp(F[i * 3 + 1] * k * 0.5 + 0.5, 0, 1) * 255;
    T[i * 4 + 2] = clamp(F[i * 3 + 2] * k * 0.5 + 0.5, 0, 1) * 255;
    T[i * 4 + 3] = 255;
  }
  if (R.lT) {
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, R.lT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, YL, YL, gl.RGBA, gl.UNSIGNED_BYTE, T);
    gl.activeTexture(gl.TEXTURE0);
  }
}
const LEAVES = { gate: 1, pair: 2 };

/* ---------- living with it ---------- */
/* Keeps anything out of what is solid. A horse is kept off at its chest and at its quarters, slows as it comes up against a fence, and turns along it. High enough off the ground, it is over */
function yardPush(e, r) {
  if (!Y.S.length || Math.abs(e.x) > YM || Math.abs(e.z) > YM) return;
  const h = e.y - HOME_Y,
    horse = !!e.d,
    k = horse ? e.sc : 1,
    at = horse ? [0.56 * k, -0.5 * k] : [0],
    R0 = horse ? 0.4 * k : r,
    fx = Math.sin(e.yaw || 0),
    fz = Math.cos(e.yaw || 0);
  let into = 0,
    tx = 0,
    tz = 0;
  for (const s of Y.S) {
    if (h > s.h * 0.62 || (s.g && s.g.a > 0.3) || (s.soft && horse && (e.air || e.v > 4.5))) continue;
    const X = e.x - s.x,
      Z = e.z - s.z,
      far = s.w + R0 + 1.4;
    if (X * X + Z * Z > far * far) continue;
    for (const f of at) {
      const dx = e.x + fx * f - s.x,
        dz = e.z + fz * f - s.z,
        lx = dx * s.c - dz * s.s,
        lz = dx * s.s + dz * s.c;
      let ox, oz, d;
      if (s.round) {
        d = Math.hypot(lx, lz) - s.d;
        if (d >= R0) continue;
        const q = Math.hypot(lx, lz) || 1;
        ox = lx / q;
        oz = lz / q;
      } else {
        const qx = clamp(lx, -s.w, s.w),
          qz = clamp(lz, -s.d, s.d);
        ox = lx - qx;
        oz = lz - qz;
        d = Math.hypot(ox, oz);
        if (d >= R0) continue;
        if (d > 1e-4) {
          ox /= d;
          oz /= d;
        } else if (s.w - Math.abs(lx) < s.d - Math.abs(lz)) {
          ox = lx < 0 ? -1 : 1;
          oz = 0;
          d = Math.abs(lx) - s.w;
        } else {
          ox = 0;
          oz = lz < 0 ? -1 : 1;
          d = Math.abs(lz) - s.d;
        }
      }
      const nx = s.c * ox + s.s * oz,
        nz = -s.s * ox + s.c * oz,
        m = R0 - d;
      e.x += nx * m;
      e.z += nz * m;
      const q = -(fx * nx + fz * nz);
      if (q > into) {
        into = q;
        const g = fx * -nz + fz * nx >= 0 ? 1 : -1;
        tx = -nz * g;
        tz = nx * g;
      }
    }
  }
  if (!horse || e.air || into < 0.1) return;
  const dt = W.dt || 0.016;
  if (into > 0.72 && e.v > 6 && e === W.ride && (e.rfT || 0) < W.t) {
    e.rfT = W.t + 1.6;
    e.nodT = 0.5;
    snd('refuse');
  }
  e.v = damp(e.v, Math.min(e.v, 15 * (1 - into) ** 1.6 + 0.1), 14, dt);
  if (into < 0.9) e.yaw = dampAng(e.yaw, Math.atan2(tx, tz), 9 * into, dt);
}
/* does the straight way from one place to another cross anything solid? */
function fenced(x0, z0, x1, z1) {
  if (!Y.S.length) return false;
  const L = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(L / 0.5);
  for (const s of Y.S) {
    const mx = (x0 + x1) / 2 - s.x,
      mz = (z0 + z1) / 2 - s.z;
    if (Math.hypot(mx, mz) > L / 2 + s.w + 1) continue;
    for (let i = 0; i <= n; i++) {
      const dx = lerp(x0, x1, i / n) - s.x,
        dz = lerp(z0, z1, i / n) - s.z;
      if (Math.abs(dx * s.c - dz * s.s) < s.w + 0.3 && Math.abs(dx * s.s + dz * s.c) < s.d + 0.35) return true;
    }
  }
  return false;
}
/* is there space here to gallop about? */
function roomy(e) {
  if (!Y.S.length || Math.hypot(e.x, e.z) > YM) return true;
  let n = 0;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    if (fenced(e.x, e.z, e.x + Math.sin(a) * 9, e.z + Math.cos(a) * 9)) n++;
  }
  return n < 3;
}
/* where a point lies in a piece's own frame */
const within = (q, x, z) => {
  const c = Math.cos(q.r),
    s = Math.sin(q.r),
    dx = x - q.x,
    dz = z - q.z;
  return [dx * c - dz * s, dx * s + dz * c];
};
/* A gate swings away from whoever comes to it, waits until they are through, and shuts. Only you open one, or a horse at your heels */
function gateStep(dt) {
  if (!Y.gates.length) return;
  const p = G.p,
    e = W.ride,
    on = W.mode !== 'plan',
    who = [[p.x, p.z, e ? 4.4 + e.v * 0.42 : 3.2, e ? e.yaw : p.yaw, e ? e.v : p.v || 0, e ? 2.1 : 1.1]];
  for (const h of W.horses) if (h !== e && (h.ai === 'follow' || h.ai === 'come')) who.push([h.x, h.z, 4, h.yaw, h.v, 2.1]);
  for (const g of Y.gates) {
    const q = g.q,
      w = PIECE[q.k].w;
    let want = 0;
    if (on && Math.hypot(p.x - q.x, p.z - q.z) < 60)
      for (const [i, [x, z, R0, yaw, v, by]] of who.entries()) {
        const [lx, lz] = within(q, x, z),
          to = (Math.sin(yaw) * Math.sin(q.r) + Math.cos(yaw) * Math.cos(q.r)) * (lz > 0 ? -1 : 1);
        if (Math.abs(lx) < w + 1.3 && (!i || g.a > 0.5) && (Math.abs(lz) < by || (v > 0.35 && to > 0.25 && Math.abs(lz) < R0))) {
          want = 1;
          if (!i && g.a < 0.02) g.dir = lz > 0 ? 1 : -1;
        }
      }
    if (!want && g.a > 0.05)
      for (const h of W.horses) {
        const [lx, lz] = within(q, h.x, h.z);
        if (Math.abs(lx) < w && Math.abs(lz) < 1.5 * h.sc) want = 1;
      }
    if (want) g.t = 0.35;
    else if (g.t > 0) {
      g.t -= dt;
      want = 1;
      if (g.a < 0.02) want = 0;
    }
    const a0 = g.a;
    g.a = clamp(g.a + (want ? 2.5 : -1.5) * dt, 0, 1);
    if (a0 < 0.02 && g.a >= 0.02 && want) snd('creak', 0.8);
    if (a0 > 0 && g.a === 0) snd('latch', 0.7 * clamp(1.2 - Math.hypot(p.x - q.x, p.z - q.z) / 24, 0, 1));
  }
}
/* loose rails and blocks of each jump: height, how far across, and which paint; from: the first that falls */
const RAILS = {
  cross: {
    P: [
      [0.52, -0.055],
      [0.52, 0.055],
    ],
    from: 0,
  },
  upright: {
    P: [
      [0.36, 0.07],
      [0.69, 0.07, 1],
      [1.02, 0.07],
    ],
    from: 1,
  },
  oxer: {
    P: [
      [0.34, -0.45],
      [0.64, -0.45, 1],
      [0.94, -0.45],
      [1.05, 0.45],
    ],
    from: 2,
  },
  bales: { P: [[0.88, 0]], from: 0 },
  blocks: { P: [0, 1, 2, 3, 4, 5].map((i) => [0.81, 0, 0, -1.5 + i * 0.6]), from: 0 },
};
function railDown(q, dir) {
  if (q.down) return;
  q.down = { t: 0, dir };
  Y.ch[chOf(q.x, q.z)].dirty = 1;
  Y.dirty = 1;
  snd('rails');
}
/* over it, or through it? The forelegs are asked first, then the hinds */
function jumpStep(dt) {
  const e = W.ride;
  for (const q of Y.L) {
    const p = PIECE[q.k];
    if (p.g !== 'jump') continue;
    if (q.down) {
      q.down.t += dt;
      if (q.down.t > 7 && Math.hypot(q.x - G.p.x, q.z - G.p.z) > 8) {
        q.down = null;
        Y.ch[chOf(q.x, q.z)].dirty = 1;
        Y.dirty = 1;
      }
    }
    if (!e || Math.hypot(q.x - e.x, q.z - e.z) > 7) {
      q.f = undefined;
      continue;
    }
    const s = Math.sin(e.yaw),
      c = Math.cos(e.yaw),
      h = e.y - HOME_Y,
      L = 0.6 * e.sc,
      [ax, az] = within(q, e.x + s * L, e.z + c * L),
      [bx, bz] = within(q, e.x - s * L, e.z - c * L),
      need = p.h * 0.6;
    if (q.f !== undefined && !q.down) {
      if (q.f * az <= 0 && q.f !== az && Math.abs(ax) < p.w) {
        if (h < need) {
          if (p.soft && e.v > 4.5) {
            railDown(q, az > q.f ? 1 : -1);
            e.v *= 0.74;
            e.nodT = 0.4;
            if (W.streak > 2) UI.toast(`Rail down, after ${W.streak} clear`);
            W.streak = 0;
          }
        } else q.over = W.t;
      }
      if (q.b * bz <= 0 && q.b !== bz && Math.abs(bx) < p.w && q.over && W.t - q.over < 1.4) {
        q.over = 0;
        if (h < need * 0.62 && p.soft) {
          railDown(q, bz > q.b ? 1 : -1);
          W.streak = 0;
        } else clearOver(e, q);
      }
    }
    q.f = az;
    q.b = bz;
  }
}
/* a clean jump teaches a little, once a minute for each jump */
function clearOver(e, q) {
  W.streak = W.t - (W.streakT || -99) < 40 ? (W.streak || 0) + 1 : 1;
  W.streakT = W.t;
  snd('gate');
  hearts(e.x, e.y + 2, e.z, 2);
  if ((q.good || -99) < W.t - 60) {
    q.good = W.t;
    learn(e.d, 'agi', 0.18);
    addTrust(e.d, 0.35);
  }
  ev('jump:clear');
  if (W.streak % 5 === 0 || W.streak === 3) {
    UI.toast(`${W.streak} clear in a row`);
    if (W.streak > (G.clear || 0)) G.clear = W.streak;
  }
}
/* what moves: gate leaves, and rails on their way down */
function yardItems(I) {
  for (const g of Y.gates) {
    const q = g.q,
      w = PIECE[q.k].w,
      a = sstep(0, 1, g.a) * 1.62 * g.dir,
      c = Math.cos(q.r),
      s = Math.sin(q.r);
    if (q.k === 'gate') I.push({ m: loose('gate'), x: q.x - c * (w - 0.16), y: HOME_Y, z: q.z + s * (w - 0.16), rot: q.r + a, sh: 1 });
    else
      for (const e of [-1, 1])
        I.push({
          m: loose(e < 0 ? 'pairL' : 'pairR'),
          x: q.x + c * (w - 0.15) * e,
          y: HOME_Y,
          z: q.z - s * (w - 0.15) * e,
          rot: q.r - a * e,
          sh: 1,
        });
  }
  for (const q of Y.L)
    if (q.down) {
      const R_ = RAILS[q.k],
        c = Math.cos(q.r),
        s = Math.sin(q.r);
      R_.P.forEach(([y0, z0, v, x0 = 0], i) => {
        const fall = i >= R_.from,
          t = fall ? Math.max(0, q.down.t - (i % 3) * 0.05) : 0,
          land = Math.sqrt((y0 - 0.06) / 4.9),
          u = Math.min(t, land),
          hop = t > land ? Math.max(0, 0.1 * Math.sin(Math.min((t - land) * 9, Math.PI))) : 0,
          y = y0 - 4.9 * u * u + hop,
          k = Math.min(1, t / (land + 0.25)),
          z = z0 + q.down.dir * k * (0.45 + ((i * 37) % 5) * 0.14),
          tw = k * (((i * 53) % 7) - 3) * 0.055;
        I.push({
          m: loose(q.k === 'blocks' ? 'c' + q.v + i : 'p' + q.v + (v ? 'b' : '')),
          x: q.x + c * x0 + s * z,
          y: HOME_Y + (q.k === 'blocks' ? y - (fall ? 0.06 * k : 0) : y),
          z: q.z - s * x0 + c * z,
          rot: q.r + tw * (q.k === 'blocks' ? 6 : 1),
          sh: 1,
        });
      });
    }
}
/* the haze round your own lanterns after dark */
function yardGlow(o, n) {
  const p = cam.eye;
  let k = 0;
  for (const [x, y, z, big, col] of Y.lamps) {
    if (Math.hypot(x - p[0], z - p[2]) > 95 || k++ > 70) continue;
    const f = 0.93 + 0.07 * Math.sin(W.t * 6.3 + x * 3 + z),
      c = col || [1, 0.8, 0.42];
    if (big < 0.6) {
      o.push({ x, y, z, s: 0.26 * f, c, a: 0.3 * n, l: 1, L: 1 });
      continue;
    }
    o.push({ x, y, z, s: 0.5 * f, c, a: 0.28 * n, l: 1, L: 1 }, { x, y, z, s: 1.55 * f, c: [1, 0.66, 0.3], a: 0.1 * n, l: 1, L: 1 });
  }
}
/* what each kind of path is to a hoof: nothing, or the same as a bridge's deck */
const PAVES = ['', '', 'stone', 'stone', '', 'wood'];
