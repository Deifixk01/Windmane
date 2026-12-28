'use strict';
/* world.js — the island: regions, terrain heights, rivers, roads, plants, points of interest. */

const WS = 3072,
  WN = 1024,
  CELL = 3,
  HALF = WS / 2,
  CHUNK = 96,
  CHN = WS / CHUNK;
const H = new Float32Array(WN * WN),
  GROUND = new Uint8Array(WN * WN * 4),
  NORM = new Uint8Array(WN * WN * 4),
  ROADD = new Uint8Array(WN * WN).fill(255);
/* where snow may lie: r in winter (never on the mesa), g all year round (Frostfell) */
const SNN = 128,
  SNOWM = new Uint8Array(SNN * SNN * 2);

const REGIONS = [
  {
    id: 'home',
    name: 'Larkmeadow',
    c: [0, 0],
    g: [0.49, 0.64, 0.3],
    d: 0.62,
    map: '#8fb35a',
    note: 'Rolling green pasture around your homestead.',
  },
  {
    id: 'gold',
    name: 'Goldenrod Plains',
    c: [110, 830],
    g: [0.8, 0.69, 0.33],
    d: 1,
    map: '#d3b257',
    note: 'Tall grass and long straight gallops.',
  },
  {
    id: 'mesa',
    name: 'Redstone Mesa',
    c: [-840, 740],
    g: [0.86, 0.64, 0.42],
    d: 0.1,
    map: '#c97b51',
    note: 'Red terraces, cactus and iron.',
  },
  {
    id: 'mist',
    name: 'Mistwood',
    c: [-840, -170],
    g: [0.33, 0.52, 0.28],
    d: 0.66,
    map: '#4d7a4a',
    note: 'Deep forest with fallen timber.',
  },
  { id: 'frost', name: 'Frostfell', c: [-260, -960], g: [0.8, 0.855, 0.94], d: 0, map: '#dfe8f2', note: 'Snowbound ridges with rich ore.' },
  {
    id: 'high',
    name: 'Skyreach Highlands',
    c: [770, -770],
    g: [0.58, 0.65, 0.37],
    d: 0.7,
    map: '#96a263',
    note: 'Windy cliffs where the giants graze.',
  },
  {
    id: 'lake',
    name: 'Silverlake',
    c: [900, 110],
    g: [0.46, 0.7, 0.4],
    d: 0.78,
    map: '#79b478',
    note: 'Birch, bluebells and still water.',
  },
  {
    id: 'ember',
    name: 'Emberwood',
    c: [830, 870],
    g: [0.74, 0.56, 0.29],
    d: 0.72,
    map: '#c9803f',
    note: 'A forest that is always autumn.',
  },
];
const STATIONS = [
  { id: 'gold', name: 'Goldenrod Station', p: [110, 760] },
  { id: 'mesa', name: 'Redstone Station', p: [-800, 640] },
  { id: 'mist', name: 'Mistwood Station', p: [-780, -150] },
  { id: 'frost', name: 'Frostfell Station', p: [-230, -800] },
  { id: 'high', name: 'Skyreach Station', p: [740, -640] },
  { id: 'lake', name: 'Silverlake Station', p: [755, 90] },
  { id: 'ember', name: 'Emberwood Station', p: [760, 790] },
  /* the harbour town. town: it has buildings of its own; R: how far it reaches */
  { id: 'port', name: 'Ternhaven', p: [1091, -210], town: 1, R: 62, y: 2.6 },
];
const RIVERS = [
  [
    [-60, -640],
    [60, -520],
    [170, -380],
    [300, -240],
    [345, -80],
    [370, 60],
    [480, 150],
    [640, 190],
    [820, 190],
  ],
  [
    [1150, 200],
    [1290, 260],
    [1500, 300],
  ],
  [
    [-600, -430],
    [-480, -260],
    [-400, -60],
    [-420, 160],
    [-360, 380],
    [-400, 620],
    [-330, 860],
    [-360, 1100],
    [-300, 1300],
    [-260, 1520],
  ],
  [
    [560, -900],
    [480, -720],
    [500, -520],
    [420, -380],
    [300, -240],
  ],
];
const LAKE = { x: 1010, z: 170, r: 190 },
  POND = { x: 168, z: 118, r: 30 };
const HOME_Y = 18;
let ROADS = [],
  BRIDGES = [];
/* how each bridge is built, in the order the roads lay them */
const BRIDGE_KINDS = [
  { n: 'arch', sound: 'stone', y: 3, arch: 1.9, half: 2.8 },
  { n: 'timber', sound: 'wood', y: 3, arch: 2.0, half: 2.8 },
  { n: 'rope', sound: 'wood', y: 4.35, arch: -1.15, half: 2.3 },
  { n: 'covered', sound: 'wood', y: 3.3, arch: 0.7, half: 2.8 },
  { n: 'red', sound: 'wood', y: 3, arch: 3, half: 2.7 },
];
const LEGEND_SPOTS = {
  ember: [-900, 900],
  moon: [930, 420],
  storm: [890, -930],
  frost: [-380, -1120],
  giant: [-120, 1130],
  mist: [-696, -316],
  rain: [920, -188],
};

const ti = (v) => clamp(Math.round(v / CELL + WN / 2), 0, WN - 1);
const tAt = (x, z) => ti(z) * WN + ti(x);
function between(A, x, z) {
  let u = x / CELL + WN / 2,
    v = z / CELL + WN / 2;
  u = clamp(u, 0, WN - 1.001);
  v = clamp(v, 0, WN - 1.001);
  const i = u | 0,
    j = v | 0,
    a = u - i,
    b = v - j,
    o = j * WN + i;
  return (A[o] * (1 - a) + A[o + 1] * a) * (1 - b) + (A[o + WN] * (1 - a) + A[o + WN + 1] * a) * b;
}
const hAt = (x, z) => between(H, x, z);
function bridgeOn(x, z) {
  for (const b of BRIDGES) {
    const dx = x - b.x,
      dz = z - b.z;
    if (Math.abs(dx * b.sx + dz * b.sz) < b.L / 2 + 1 && Math.abs(dx * b.sz - dz * b.sx) < b.half + 0.3) return b;
  }
  return null;
}
function bridgeAt(x, z) {
  const b = bridgeOn(x, z);
  return b ? b.y + b.arch * (1 - (((x - b.x) * b.sx + (z - b.z) * b.sz) / (b.L / 2)) ** 2) : -99;
}
function groundAt(x, z, y = 99) {
  const h = hAt(x, z) + (paved(x, z) === 5 ? 0.085 : 0),
    b = bridgeAt(x, z);
  return b > h && y > b - 1.6 ? b : h;
}
function slopeAt(x, z, dx, dz, e = 1.6) {
  return (hAt(x + dx * e, z + dz * e) - hAt(x - dx * e, z - dz * e)) / (2 * e);
}
function steepAt(x, z) {
  const e = 2;
  return Math.hypot(hAt(x + e, z) - hAt(x - e, z), hAt(x, z + e) - hAt(x, z - e)) / (2 * e);
}
const onRoad = (x, z) => ROADD[tAt(x, z)] < 9 || paved(x, z) > 0;
/* 1 in the middle of a road, 0 well off it, and everything between on its edge */
const roadAt = (x, z) => (paved(x, z) ? 1 : 1 - sstep(1.4, 3.6, between(ROADD, x, z) / 4));
const RW = new Float32Array(8);
function regionWeights(x, z) {
  const n = noise2(x * 0.0023 + 5, z * 0.0023),
    m = noise2(x * 0.0023 - 9, z * 0.0023 + 31),
    X = x + n * 120,
    Z = z + m * 120;
  let mn = 1e9;
  for (let i = 0; i < 8; i++) {
    const c = REGIONS[i].c,
      d = Math.sqrt((X - c[0]) ** 2 + (Z - c[1]) ** 2) - (i ? 0 : 40);
    RW[i] = d;
    if (d < mn) mn = d;
  }
  let s = 0;
  for (let i = 0; i < 8; i++) {
    const w = RW[i] - mn > 420 ? 0 : Math.exp((mn - RW[i]) / 52);
    RW[i] = w;
    s += w;
  }
  for (let i = 0; i < 8; i++) RW[i] /= s;
  return RW;
}
function regionAt(x, z) {
  const w = regionWeights(x, z);
  let b = 0;
  for (let i = 1; i < 8; i++) if (w[i] > w[b]) b = i;
  return REGIONS[b];
}

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return [Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t];
}
function smoothLine(pts, step) {
  // Catmull-Rom resample
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[Math.min(i + 2, pts.length - 1)],
      n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (a) =>
          0.5 *
          (2 * p1[a] +
            (p2[a] - p0[a]) * t +
            (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t +
            (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t);
      o.push([f(0), f(1)]);
    }
  }
  o.push(pts[pts.length - 1]);
  return o;
}

/* Runs in slices; yields 0..1 so the title screen can show progress. */
function* buildWorld() {
  const riv = new Float32Array(WN * WN).fill(1e3),
    mw = new Uint8Array(WN * WN),
    fw = new Uint8Array(WN * WN);
  const lines = RIVERS.map((r) => smoothLine(r, 14));
  const raster = (a, b, R, f) => {
    const i0 = ti(Math.min(a[0], b[0]) - R),
      i1 = ti(Math.max(a[0], b[0]) + R),
      j0 = ti(Math.min(a[1], b[1]) - R),
      j1 = ti(Math.max(a[1], b[1]) + R);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * WN + i, (i - WN / 2) * CELL, (j - WN / 2) * CELL);
  };
  for (const L of lines)
    for (let k = 0; k < L.length - 1; k++)
      raster(L[k], L[k + 1], 134, (o, x, z) => {
        const d = segDist(x, z, L[k], L[k + 1])[0];
        if (d < riv[o]) riv[o] = d;
      });
  yield 0.06;
  for (let j = 0; j < WN; j++) {
    const z = (j - WN / 2) * CELL;
    for (let i = 0; i < WN; i++) {
      const x = (i - WN / 2) * CELL,
        o = j * WN + i,
        r = Math.hypot(x, z);
      if (r > 1560) {
        H[o] = -14;
        continue;
      }
      const n1 = fbm(x * 0.0026 + 40, z * 0.0026 - 12, 3),
        n2 = fbm(x * 0.013, z * 0.013 + 7, 3);
      const rn = noise2(x * 0.0032 + 3, z * 0.0032);
      let rg = 1.06 - Math.sqrt(rn * rn + 0.0045) * 1.7;
      rg = Math.max(rg, 0);
      rg = rg * rg * (0.72 + 0.5 * (1 - Math.sqrt(noise2(x * 0.0085, z * 0.0085 + 50) ** 2 + 0.006) * 1.6));
      const w = regionWeights(x, z),
        v = n1 * 0.75 + n2 * 0.16 + 0.5;
      let h =
        w[0] * (17 + n1 * 10 + n2 * 2.5) +
        w[1] * (13 + n1 * 9 + n2 * 1.4) +
        w[2] * (11 + 24 * sstep(0.5, 0.57, v) + 30 * sstep(0.66, 0.73, v) + n2 * 2.4) +
        w[3] * (23 + n1 * 30 + n2 * 6) +
        w[4] * (52 + rg * 130 + n2 * 8) +
        w[5] * (50 + n1 * 46 + rg * 58 + n2 * 5) +
        w[6] * (8 + n1 * 11 + n2 * 2) +
        w[7] * (21 + n1 * 24 + n2 * 4.5);
      const lk = Math.hypot(x - LAKE.x, z - LAKE.z) - LAKE.r + n2 * 46,
        pd = Math.hypot(x - POND.x, z - POND.z) - POND.r + n2 * 14;
      if (lk < 90) h = lerp(-1 - clamp(-lk * 0.07, 0, 9), Math.max(h, 2), sstep(-14, 90, lk));
      if (pd < 34) h = lerp(-1 - clamp(-pd * 0.1, 0, 2.4), h, sstep(-6, 34, pd));
      const isl = Math.hypot(x - 1035, z - 215);
      if (isl < 48) h = lerp(4.5 + n2 * 2, h, sstep(12, 48, isl));
      if (h < 2.2 && lk > 60 && pd > 20) h = 2.2 + (h - 2.2) * 0.2;
      const rv = riv[o];
      if (rv < 134) h = lerp(-2.4, h, sstep(5, 34 + clamp(h * 1.25, 0, 99), rv));
      const co = r + noise2(x * 0.0021 + 9, z * 0.0021) * 210 + n1 * 120 + n2 * 46;
      if (co > 1230) h = lerp(h, -14, sstep(1230, 1430, co));
      const hd = Math.hypot(x, z);
      if (hd < 165) h = lerp(HOME_Y, h, sstep(86, 165, hd));
      H[o] = h;
      const s = 1 + n2 * 0.16,
        t = clamp(0.5 + n1 * 1.4, 0, 1);
      let cr = 0,
        cg = 0,
        cb = 0,
        de = 0;
      for (let k = 0; k < 8; k++) {
        const q = REGIONS[k];
        cr += w[k] * q.g[0];
        cg += w[k] * q.g[1];
        cb += w[k] * q.g[2];
        de += w[k] * q.d;
      }
      const hv = w[4] > 0.3 ? 0.02 : 0.11;
      cr = (cr + (t - 0.5) * hv) * (w[4] > 0.4 ? 1 : s);
      cg = cg * (w[4] > 0.4 ? 1 : s);
      cb = (cb - (t - 0.5) * hv * 0.5) * (w[4] > 0.4 ? 1 : s);
      if (w[5] > 0.3) {
        const hz = sstep(0.12, 0.3, n2) * w[5] * 0.55;
        cr = lerp(cr, 0.62, hz);
        cg = lerp(cg, 0.45, hz);
        cb = lerp(cb, 0.6, hz);
      }
      GROUND[o * 4] = clamp(cr, 0, 1) * 255;
      GROUND[o * 4 + 1] = clamp(cg, 0, 1) * 255;
      GROUND[o * 4 + 2] = clamp(cb, 0, 1) * 255;
      GROUND[o * 4 + 3] = clamp(de * (1 + n2 * 0.6) * (1 - w[4] * 1.4), 0, 1) * 255;
      mw[o] = w[2] * 255;
      fw[o] = w[4] * 255;
    }
    if (j % 48 === 47) yield 0.06 + (0.6 * j) / WN;
  }
  for (const s of STATIONS)
    if (!s.town) {
      let y = Math.max(4, hAt(...s.p));
      s.y = y;
      raster(s.p, s.p, 60, (o, x, z) => {
        const d = Math.hypot(x - s.p[0], z - s.p[1]);
        if (d < 58) H[o] = lerp(y, H[o], sstep(24, 58, d));
      });
    }

  /* roads: wander, smooth their heights, press them into the hills, bridge the rivers */
  const st = (id) => STATIONS.find((s) => s.id === id).p,
    O = [0, 0];
  const plan = [
    [O, st('gold'), 60, 1],
    [O, st('mist'), 46, 2],
    [O, st('lake'), 40, 3],
    [st('gold'), st('mesa'), 56, 4],
    [st('gold'), st('ember'), 50, 5],
    [st('lake'), st('high'), 70, 6],
    [st('mist'), st('frost'), 60, 7],
    [O, st('frost'), 60, 8],
    [st('ember'), st('lake'), 50, 9],
  ];
  const rd = new Float32Array(WN * WN).fill(1e3),
    rh = new Float32Array(WN * WN);
  for (const [a, b, amp, sd] of plan) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(L / 9),
      px = -(b[1] - a[1]) / L,
      pz = (b[0] - a[0]) / L,
      P = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        e = sstep(0.06, 0.22, t) * sstep(0.94, 0.78, t) || (t > 0.5 ? sstep(1, 0.8, t) * sstep(0.06, 0.22, t) : 0),
        q = noise2(t * 3.1 + sd * 9.3, sd * 4.7) * 2.2 * amp * e;
      P.push([a[0] + (b[0] - a[0]) * t + px * q, a[1] + (b[1] - a[1]) * t + pz * q]);
    }
    const wet = P.map((p) => riv[tAt(...p)] < 17);
    let hs = P.map((p, k) => (wet[k] ? 3 : Math.max(2.4, H[tAt(...p)])));
    for (let q = 0; q < 14; q++) hs = hs.map((h, k) => (wet[k] || k === 0 || k === n ? h : (hs[k - 1] + h * 1.2 + hs[k + 1]) / 3.2));
    for (let k = 0; k < n; k++) {
      if (wet[k] && wet[k + 1]) continue;
      raster(P[k], P[k + 1], 24, (o, x, z) => {
        const [d, t] = segDist(x, z, P[k], P[k + 1]);
        if (d < rd[o]) {
          rd[o] = d;
          rh[o] = lerp(hs[k], hs[k + 1], t);
        }
      });
    }
    for (let k = 0; k <= n; k++)
      if (wet[k]) {
        let e = k;
        while (wet[e + 1]) e++;
        const A = P[Math.max(k - 1, 0)],
          B = P[Math.min(e + 1, n)],
          len = Math.hypot(B[0] - A[0], B[1] - A[1]);
        if (!BRIDGES.some((q) => Math.hypot(q.x - (A[0] + B[0]) / 2, q.z - (A[1] + B[1]) / 2) < 40))
          BRIDGES.push({
            kind: BRIDGES.length % 5,
            half: 2.7,
            x: (A[0] + B[0]) / 2,
            z: (A[1] + B[1]) / 2,
            L: len,
            y: 3,
            arch: 1.4,
            sx: (B[0] - A[0]) / len,
            sz: (B[1] - A[1]) / len,
          });
        k = e;
      }
    ROADS.push(P);
  }
  for (let o = 0; o < WN * WN; o++)
    if (rd[o] < 22) {
      const x = ((o % WN) - WN / 2) * CELL,
        z = (((o / WN) | 0) - WN / 2) * CELL,
        k = 1 - sstep(4, 20, rd[o]);
      H[o] = lerp(H[o], rh[o], k * (Math.hypot(x, z) < 90 ? 0 : 1));
      ROADD[o] = Math.min(255, rd[o] * 4);
    }
  /* open the river out under each bridge, so that it crosses water and not its own embankment */
  for (const b of BRIDGES)
    raster([b.x - (b.sx * b.L) / 2, b.z - (b.sz * b.L) / 2], [b.x + (b.sx * b.L) / 2, b.z + (b.sz * b.L) / 2], 34, (o, x, z) => {
      const dx = x - b.x,
        dz = z - b.z,
        f = Math.abs(dx * b.sx + dz * b.sz),
        s = Math.abs(dx * b.sz - dz * b.sx),
        rv = Math.min(riv[o], Math.max(f, riv[o] - 3)),
        to = lerp(-2.7, H[o], sstep(5, 21, rv));
      if (H[o] > to) H[o] = lerp(H[o], to, 1 - sstep(15, 32, s));
    });
  shapeBridges();
  const port = carvePort();
  yield 0.74;

  /* normals and painted ground colour */
  for (let j = 0; j < WN; j++) {
    for (let i = 0; i < WN; i++) {
      const o = j * WN + i,
        q = o * 4,
        l = H[i ? o - 1 : o],
        r = H[i < WN - 1 ? o + 1 : o],
        u = H[j ? o - WN : o],
        d = H[j < WN - 1 ? o + WN : o],
        h = H[o];
      let nx = l - r,
        nz = u - d,
        ny = 2 * CELL;
      const L = Math.hypot(nx, ny, nz);
      nx /= L;
      ny /= L;
      nz /= L;
      const x = (i - WN / 2) * CELL,
        z = (j - WN / 2) * CELL,
        sl = 1 - ny,
        fr = fw[o] / 255,
        me = mw[o] / 255,
        nn = noise2(x * 0.09, z * 0.09),
        hr = Math.hypot(x, z);
      let c = [GROUND[q] / 255, GROUND[q + 1] / 255, GROUND[q + 2] / 255],
        g = GROUND[q + 3] / 255;
      const rock = sstep(0.13, 0.27, sl + nn * 0.05),
        rc = me > 0.4 ? [0.77, 0.43, 0.29] : fr > 0.4 ? [0.5, 0.54, 0.63] : [0.6, 0.56, 0.5];
      c = mix3(c, rc, rock);
      g *= 1 - rock;
      if (fr < 0.5) {
        const sn = sstep(112, 134, h + nn * 14) * (1 - rock);
        c = mix3(c, [0.8, 0.855, 0.94], sn);
        g *= 1 - sn;
      }
      const sand = 1 - sstep(1.1, 2.6, h + nn * 0.9);
      if (sand > 0) {
        c = mix3(c, fr > 0.5 ? [0.8, 0.86, 0.93] : [0.88, 0.8, 0.6], sand);
        g *= 1 - sand;
      }
      if (h < 0) c = mix3(c, [0.3, 0.47, 0.45], clamp(-h / 5, 0, 0.8));
      const rdist = ROADD[o] / 4,
        way = 1 - sstep(1.6, 3.3, rdist + nn * 1.1);
      if (way > 0) {
        c = mix3(c, fr > 0.5 ? [0.66, 0.69, 0.77] : me > 0.4 ? [0.92, 0.75, 0.56] : [0.78, 0.66, 0.47], way * 0.9);
        g *= 1 - way;
      }
      if (hr < 90) {
        const y = 1 - sstep(9, 16, hr + nn * 4);
        c = mix3(c, [0.78, 0.66, 0.47], y * 0.9);
        g *= (1 - y) * lerp(0.5, 1, sstep(55, 90, hr));
      }
      if (hr < 96)
        for (const id in BUILD) {
          const b = BUILD[id],
            q = { ring: 16.2, field: 0, stable: 9.5, orchard: 0 }[id] ?? 6.5,
            dx = x - b.pos[0],
            dz = z - b.pos[1],
            e = id === 'field' ? Math.max(Math.abs(dx) - 9.5, Math.abs(dz) - 5.4) + 4 : Math.hypot(dx, dz) - q + 4;
          if (q || id === 'field') {
            const y = 1 - sstep(2.5, 5, e + nn * 1.6);
            if (y > 0) {
              c = mix3(c, [0.74, 0.62, 0.44], y * 0.75);
              g *= 1 - y;
            }
          }
        }
      if (x > 1000 && x < 1170 && z > -345 && z < -145) [c, g] = paintPort(x, z, nn, c, g);
      for (const s of STATIONS) {
        const e = Math.hypot(x - s.p[0], z - s.p[1]);
        if (e < 26 && !s.town) {
          const y = 1 - sstep(8, 18, e + nn * 4);
          c = mix3(c, fr > 0.5 ? [0.68, 0.71, 0.79] : [0.78, 0.66, 0.47], y * 0.85);
          g *= 1 - y;
        }
      }
      const lap = clamp((l + r + u + d - 4 * h) * 0.05, -0.12, 0.12),
        k = 1 - lap * 1.1;
      GROUND[q] = clamp(c[0] * k, 0, 1) * 255;
      GROUND[q + 1] = clamp(c[1] * k, 0, 1) * 255;
      GROUND[q + 2] = clamp(c[2] * k, 0, 1) * 255;
      GROUND[q + 3] = clamp(g, 0, 1) * 255;
      NORM[q] = (nx * 0.5 + 0.5) * 255;
      NORM[q + 1] = (nz * 0.5 + 0.5) * 255;
      NORM[q + 2] = rock * 255;
      NORM[q + 3] = clamp(-h / 8, 0, 1) * 255;
    }
    if (j % 64 === 63) yield 0.74 + (0.2 * j) / WN;
  }
  for (let j = 0; j < SNN; j++)
    for (let i = 0; i < SNN; i++) {
      const w = regionWeights(((i + 0.5) * WS) / SNN - HALF, ((j + 0.5) * WS) / SNN - HALF),
        o = (j * SNN + i) * 2;
      SNOWM[o] = 255 * (1 - sstep(0.12, 0.55, w[2]));
      SNOWM[o + 1] = 255 * sstep(0.3, 0.6, w[4]);
    }
  scatter();
  yield 0.98;
  port.old();
  placePOI();
  port.now();
  placeTrove();
  makeRoom();
  yield 1;
}

/* ---------- plants and rocks ---------- */
/* Kinds of plant and rock. r: how wide it stands in the way; wood: can be chopped; cast: throws a shadow; fall: turns with the seasons; m: near mesh, far mesh, how far it shows */
const KINDS = [
  ['OAK', { r: 0.5, wood: 1, cast: 1, fall: 1, m: ['oak', 'oakF', 0] }],
  ['BIRCH', { r: 0.24, wood: 1, cast: 1, fall: 1, m: ['birch', 'birchF', 0] }],
  ['PINE', { r: 0.34, wood: 1, cast: 1, m: ['pine', 'pineF', 0] }],
  ['APPLE', { r: 0.32, cast: 1, fall: 1, m: ['apple', 'appleF', 0] }],
  ['FRUIT', { r: 0, m: ['fruit', 'fruitF', 220] }],
  ['ROCK', { r: 0.7, m: ['rock', 0, 150] }],
  ['BOULDER', { r: 1.7, cast: 1, m: ['boulder', 'boulderF', 700] }],
  ['BUSH', { r: 0, cast: 1, fall: 0.7, m: ['bush', 'bushF', 260] }],
  ['FLAX', { r: 0, m: ['flax', 0, 95] }],
  ['FLOWER', { r: 0, m: ['flower', 0, 95] }],
  ['LOG', { r: 0.5, cast: 1, m: ['log', 0, 200] }],
  ['ORE', { r: 0.95, cast: 1, m: ['ore', 0, 260] }],
  ['DEAD', { r: 0.3, wood: 1, cast: 1, m: ['dead', 0, 420] }],
  ['SPIRE', { r: 4.6, cast: 1, m: ['spire', 0, 2200] }],
  ['CACTUS', { r: 0.4, cast: 1, m: ['cactus', 0, 420] }],
  ['REED', { r: 0, m: ['reed', 0, 130] }],
  ['LINDEN', { r: 0.36, wood: 1, cast: 1, fall: 1, m: ['oak2', 'oak2F', 0] }],
  ['BIRCHES', { r: 0.4, wood: 1, cast: 1, fall: 1, m: ['birch2', 'birch2F', 0] }],
  ['FIR', { r: 0.24, wood: 1, cast: 1, m: ['fir2', 'fir2F', 0] }],
  ['CEDAR', { r: 0.95, wood: 1, cast: 1, m: ['cedar', 'cedarF', 0] }],
  ['WILLOW', { r: 0.55, wood: 1, cast: 1, fall: 1, m: ['willow', 'willowF', 0] }],
  ['POPLAR', { r: 0.27, wood: 1, cast: 1, fall: 1, m: ['poplar', 'poplarF', 0] }],
  ['SCOTS', { r: 0.34, wood: 1, cast: 1, m: ['spine', 'spineF', 0] }],
  ['MAPLE', { r: 0.44, wood: 1, cast: 1, fall: 1, m: ['maple', 'mapleF', 0] }],
  ['CHERRY', { r: 0.33, wood: 1, cast: 1, fall: 0.8, m: ['cherry', 'cherryF', 0] }],
  ['THORN', { r: 0.34, wood: 1, cast: 1, m: ['acacia', 'acaciaF', 0] }],
  ['JUNIPER', { r: 0.4, wood: 1, cast: 1, m: ['juniper', 'juniperF', 520] }],
  ['JOSHUA', { r: 0.26, wood: 1, cast: 1, m: ['joshua', 'joshuaF', 620] }],
  ['ROSE', { r: 0, cast: 1, fall: 0.7, m: ['rose', 'roseF', 260] }],
  ['FERN', { r: 0, fall: 0.5, m: ['fern', 0, 90] }],
  ['MUSH', { r: 0, m: ['mush', 0, 70] }],
  ['STUMP', { r: 0.5, cast: 1, m: ['stump', 0, 150] }],
];
const PT = Object.fromEntries(KINDS.map(([n], i) => [n, i])),
  PROPS = KINDS.map(([, p]) => ({ ...p, d: [], sub: [], start: new Int32Array(CHN * CHN + 1) }));
const kinds = (f) => PROPS.map((p, i) => i).filter((i) => f(PROPS[i], i));
/* what stops you, what a horse steers around, and what can be gathered */
const SOLID = kinds((p) => p.r > 0),
  STEER = kinds((p, i) => p.r > 0 && ![PT.ROCK, PT.LOG, PT.CACTUS, PT.STUMP].includes(i)),
  GATHER = kinds((p, i) => p.wood || [PT.FRUIT, PT.ROCK, PT.FLAX, PT.FLOWER, PT.LOG, PT.ORE].includes(i));
const DYES = ['bluebell', 'marigold', 'poppy', 'frostbloom'],
  DYE_RGB = [
    [0.42, 0.52, 0.95],
    [0.98, 0.76, 0.2],
    [0.9, 0.27, 0.22],
    [0.95, 0.97, 1],
  ];

function addProp(t, x, z, s, rot, tint, sub = 0, dy = 0) {
  const p = PROPS[t];
  p.d.push(x, hAt(x, z) + dy, z, rot, s, tint[0], tint[1], tint[2]);
  p.sub.push(sub);
}
/* lines of poplars along some stretches of road, sorted by chunk */
function avenues() {
  const o = {};
  ROADS.forEach((P, n) => {
    const L = smoothLine(P, 13);
    for (let k = 2; k < L.length - 2; k++) {
      const q = noise2(k * 0.043 + n * 5.7, n * 3.1);
      if (q < 0.2) continue;
      const dx = L[k + 1][0] - L[k - 1][0],
        dz = L[k + 1][1] - L[k - 1][1],
        l = Math.hypot(dx, dz) || 1;
      for (const s of [-1, 1]) {
        const x = L[k][0] + (dz / l) * 7.4 * s,
          z = L[k][1] - (dx / l) * 7.4 * s,
          R = regionAt(x, z).id;
        if (
          !['home', 'gold', 'lake', 'ember'].includes(R) ||
          Math.hypot(x, z) < 130 ||
          hAt(x, z) < 2.6 ||
          steepAt(x, z) > 0.5 ||
          ROADD[tAt(x, z)] < 20 ||
          bridgeNear(x, z, 9) ||
          STATIONS.some((t) => Math.hypot(x - t.p[0], z - t.p[1]) < 46)
        )
          continue;
        const c = Math.floor((z + HALF) / CHUNK) * CHN + Math.floor((x + HALF) / CHUNK);
        (o[c] = o[c] || []).push([x, z, R]);
      }
    }
  });
  return o;
}
/* is this on or right beside a bridge? */
function bridgeNear(x, z, m = 4) {
  return BRIDGES.some((b) => {
    const dx = x - b.x,
      dz = z - b.z;
    return Math.abs(dx * b.sx + dz * b.sz) < b.L / 2 + m && Math.abs(dx * b.sz - dz * b.sx) < 2.7 + m;
  });
}
function scatter() {
  const v = (c, r, a = 0.1) => {
    const k = 1 - a + r() * 2 * a,
      w = (r() - 0.5) * a;
    return [clamp(c[0] * k + w, 0, 1), clamp(c[1] * k, 0, 1), clamp(c[2] * k - w * 0.5, 0, 1)];
  };
  const G = {
      oak: [0.5, 0.68, 0.22],
      linden: [0.6, 0.74, 0.24],
      dark: [0.26, 0.47, 0.24],
      birch: [0.72, 0.8, 0.26],
      pine: [0.25, 0.47, 0.3],
      fir: [0.31, 0.52, 0.3],
      cedar: [0.24, 0.43, 0.27],
      snow: [0.33, 0.52, 0.44],
      willow: [0.66, 0.76, 0.34],
      poplar: [0.52, 0.7, 0.26],
      scots: [0.31, 0.5, 0.28],
      thorn: [0.62, 0.68, 0.27],
      sage: [0.62, 0.66, 0.42],
      jun: [0.42, 0.55, 0.36],
      pink: [0.98, 0.68, 0.76],
      blush: [1, 0.86, 0.88],
      a1: [0.92, 0.48, 0.15],
      a2: [0.84, 0.26, 0.15],
      a3: [0.96, 0.72, 0.2],
      a4: [0.93, 0.6, 0.18],
      fern: [0.44, 0.66, 0.26],
    },
    W = [1, 1, 1],
    SNOWY = 100,
    AV = avenues();
  for (let cz = 0; cz < CHN; cz++)
    for (let cx = 0; cx < CHN; cx++) {
      const ci = cz * CHN + cx;
      PROPS.forEach((p) => (p.start[ci] = p.sub.length));
      const r = rng(ci * 7919 + 13);
      for (const [x, z] of [
        [-67, 2],
        [-76, 14],
        [-66, -20],
        [-84, -2],
      ])
        if (Math.floor((x + HALF) / CHUNK) === cx && Math.floor((z + HALF) / CHUNK) === cz) {
          const q = 0.98 + r() * 0.14,
            a = r() * TAU;
          addProp(PT.APPLE, x, z, q, a, G.oak);
          addProp(PT.FRUIT, x, z, q, a, W);
        }
      const row = AV[ci] || [];
      for (const [x, z, R] of row)
        addProp(PT.POPLAR, x, z, 0.86 + r() * 0.3, r() * TAU, v(R === 'ember' ? G.a3 : R === 'gold' ? G.birch : G.poplar, r, 0.05));
      for (let k = 0; k < 144; k++) {
        const x = cx * CHUNK - HALF + ((k % 12) + 0.1 + r() * 0.8) * 8,
          z = cz * CHUNK - HALF + (((k / 12) | 0) + 0.1 + r() * 0.8) * 8,
          a = r(),
          b = r(),
          rot = r() * TAU,
          sc = r();
        const h = hAt(x, z);
        if (h < 0.25) continue;
        const hr = Math.hypot(x, z);
        if (x > 1000 && x < 1175 && z > -345 && z < -145 && portClear(x, z)) continue;
        if (hr < 96 || ROADD[tAt(x, z)] < 22 || bridgeNear(x, z) || row.some((q) => Math.hypot(q[0] - x, q[1] - z) < 3.4)) continue;
        const R = regionAt(x, z).id,
          st = steepAt(x, z),
          cold = R === 'frost',
          dryland = R === 'mesa';
        let p = a;
        const T = (t, pr, s0, s1, tint, sub, turn = 0) => {
            if (p < 0) return;
            if (p < pr) {
              addProp(t, x, z, lerp(s0, s1, sc), rot + turn, tint, sub);
              if (t === PT.APPLE) addProp(PT.FRUIT, x, z, lerp(s0, s1, sc), rot, W);
              p = -1;
            } else p -= pr;
          },
          fl = (pr, i) => T(PT.FLOWER, pr, 0.8, 1.3, DYE_RGB[i], i);
        /* the water's edge: reeds with their feet wet, then stones, flowers and willows up the bank */
        if (h < 1.9) {
          T(PT.REED, cold || dryland ? 0.1 : 0.42, 0.8, 1.4, v([0.6, 0.7, 0.32], r, 0.08));
          T(PT.ROCK, 0.1, 0.7, 1.4, dryland ? [1, 0.72, 0.56] : cold ? [0.86, 0.92, 1] : W);
          T(PT.BOULDER, 0.025, 0.6, 1.2, dryland ? [1, 0.7, 0.54] : cold ? [0.88, 0.94, 1] : W);
          continue;
        }
        if (STATIONS.some((s) => !s.town && Math.hypot(x - s.p[0], z - s.p[1]) < 30)) continue;
        const f = sstep(-0.08, 0.28, fbm(x * 0.0075 + 3, z * 0.0075 - 8, 2));
        if (st > 1.05) continue;
        if (h < 5 && st < 0.7 && !cold && !dryland && Math.min(hAt(x + 11, z), hAt(x - 11, z), hAt(x, z + 11), hAt(x, z - 11)) < 0.6) {
          T(PT.WILLOW, R === 'high' ? 0.02 : 0.085, 0.85, 1.25, v(R === 'ember' ? G.a3 : G.willow, r, 0.06));
          T(PT.REED, 0.1, 0.8, 1.2, v([0.6, 0.7, 0.32], r, 0.08));
          T(PT.FERN, 0.08, 0.8, 1.4, v(R === 'ember' ? G.a4 : G.fern, r));
          T(PT.ROCK, 0.05, 0.7, 1.4, W);
          T(PT.BOULDER, 0.02, 0.6, 1.4, W);
          T(PT.BUSH, 0.04, 0.8, 1.3, v(R === 'ember' ? G.a4 : G.oak, r));
          fl(0.07, R === 'gold' || R === 'ember' ? 2 : 0);
          fl(0.03, 1);
          T(PT.ROSE, 0.025, 0.8, 1.2, v(G.oak, r));
          continue;
        }
        if (st < 0.7) {
          if (R === 'home') {
            T(PT.OAK, 0.008 + f * 0.095, 0.8, 1.35, v(G.oak, r));
            T(PT.LINDEN, 0.005 + f * 0.06, 0.8, 1.25, v(G.linden, r, 0.07));
            T(PT.BIRCH, 0.005 + f * 0.05, 0.8, 1.2, v(G.birch, r));
            T(PT.BIRCHES, 0.002 + f * 0.022, 0.85, 1.15, v(G.birch, r));
            T(PT.APPLE, 0.014, 0.9, 1.15, v(G.oak, r, 0.06));
            T(PT.LOG, 0.01, 0.8, 1.2, W);
            T(PT.STUMP, 0.003, 0.8, 1.2, W);
            T(PT.FLAX, 0.022, 0.8, 1.2, W);
            fl(0.03, 0);
            fl(0.022, 1);
            T(PT.BUSH, 0.032, 0.8, 1.4, v(G.oak, r));
            T(PT.ROSE, 0.014, 0.8, 1.3, v(G.oak, r));
            T(PT.FERN, f * 0.05, 0.7, 1.2, v(G.fern, r));
            T(PT.ROCK, 0.014, 0.7, 1.2, W);
            T(PT.BOULDER, 0.004, 0.7, 1.6, W);
          }
          if (R === 'gold') {
            T(PT.THORN, 0.008 + f * 0.01, 0.9, 1.5, v(G.thorn, r));
            T(PT.OAK, 0.003, 1.1, 1.6, v(G.sage, r));
            T(PT.APPLE, 0.006, 0.9, 1.2, v(G.oak, r));
            T(PT.FLAX, 0.045, 0.8, 1.3, W);
            fl(0.028, 2);
            T(PT.BUSH, 0.016, 0.7, 1.2, v(G.sage, r));
            T(PT.ROCK, 0.012, 0.7, 1.2, W);
            T(PT.BOULDER, 0.008, 0.8, 2, W);
            T(PT.LOG, 0.005, 0.8, 1.2, W);
          }
          if (dryland) {
            T(PT.SPIRE, 0.009, 0.7, 1.7, [0.8, 0.46, 0.31]);
            T(PT.CACTUS, 0.024, 0.8, 1.5, W);
            T(PT.JOSHUA, 0.013, 0.85, 1.45, W);
            T(PT.JUNIPER, 0.014, 0.8, 1.4, v(G.jun, r));
            T(PT.DEAD, 0.009, 0.8, 1.3, W);
            T(PT.ORE, 0.013, 0.8, 1.2, [0.8, 0.52, 0.38]);
            T(PT.ROCK, 0.022, 0.7, 1.3, [1, 0.72, 0.56]);
            T(PT.BOULDER, 0.014, 0.7, 1.8, [1, 0.7, 0.54]);
            fl(0.014, 1);
          }
          if (R === 'mist') {
            T(PT.CEDAR, 0.006 + f * 0.034, 0.8, 1.25, v(G.cedar, r));
            T(PT.PINE, 0.026 + f * 0.13, 0.9, 1.55, v(G.pine, r));
            T(PT.FIR, 0.012 + f * 0.05, 0.8, 1.5, v(G.fir, r));
            T(PT.OAK, 0.014 + f * 0.07, 1, 1.5, v(G.dark, r));
            T(PT.LOG, 0.026, 0.9, 1.4, W);
            T(PT.STUMP, 0.01, 0.9, 1.5, W);
            fl(0.02, 0);
            T(PT.FERN, 0.06 + f * 0.09, 0.9, 1.7, v([0.34, 0.56, 0.25], r));
            T(PT.MUSH, 0.022, 0.9, 1.7, W);
            T(PT.BUSH, 0.045, 0.8, 1.4, v(G.dark, r));
            T(PT.ROCK, 0.014, 0.7, 1.2, W);
            T(PT.BOULDER, 0.01, 0.7, 1.8, W);
            T(PT.FLAX, 0.012, 0.8, 1.2, W);
          }
          if (cold) {
            T(PT.PINE, 0.012 + f * 0.09, 0.8, 1.35, v(G.snow, r, 0.05), 0, SNOWY);
            T(PT.FIR, 0.01 + f * 0.07, 0.8, 1.5, v(G.snow, r, 0.05), 0, SNOWY);
            T(PT.DEAD, 0.008, 0.8, 1.2, W);
            T(PT.ORE, 0.017, 0.8, 1.3, [0.62, 0.67, 0.76]);
            fl(0.016, 3);
            T(PT.ROCK, 0.022, 0.7, 1.3, [0.86, 0.92, 1]);
            T(PT.BOULDER, 0.016, 0.8, 2, [0.88, 0.94, 1]);
          }
          if (R === 'high') {
            T(PT.SCOTS, 0.008 + f * 0.06, 0.85, 1.4, v(G.scots, r));
            T(PT.PINE, f * 0.025, 0.8, 1.2, v(G.pine, r));
            T(PT.BIRCH, f * 0.035, 0.75, 1.05, v(G.birch, r));
            T(PT.BOULDER, 0.026, 0.8, 2.4, W);
            T(PT.ORE, 0.012, 0.8, 1.3, [0.66, 0.64, 0.62]);
            T(PT.ROCK, 0.024, 0.7, 1.4, W);
            T(PT.FLAX, 0.018, 0.8, 1.2, W);
            fl(0.02, 0);
            T(PT.BUSH, 0.018, 0.6, 1, v(G.sage, r));
            T(PT.FERN, 0.012, 0.7, 1.1, v(G.fern, r));
          }
          if (R === 'lake') {
            T(PT.BIRCH, 0.008 + f * 0.075, 0.85, 1.35, v(G.birch, r));
            T(PT.BIRCHES, 0.004 + f * 0.045, 0.85, 1.25, v(G.birch, r));
            T(PT.CHERRY, 0.01 + f * 0.055, 0.9, 1.4, v(r() < 0.6 ? G.pink : G.blush, r, 0.04));
            T(PT.LINDEN, f * 0.03, 0.8, 1.2, v(G.linden, r));
            T(PT.APPLE, 0.012, 0.9, 1.2, v(G.oak, r));
            fl(0.045, 0);
            T(PT.FLAX, 0.03, 0.8, 1.3, W);
            T(PT.BUSH, 0.03, 0.7, 1.2, v(G.birch, r));
            T(PT.ROSE, 0.016, 0.8, 1.3, v(G.oak, r));
            T(PT.ROCK, 0.01, 0.7, 1.2, W);
            T(PT.LOG, 0.008, 0.8, 1.2, W);
          }
          if (R === 'ember') {
            T(PT.MAPLE, 0.012 + f * 0.12, 0.85, 1.45, v(pick([G.a1, G.a2, G.a2, G.a3], r), r, 0.07));
            T(PT.OAK, 0.008 + f * 0.065, 0.9, 1.4, v(pick([G.a1, G.a4, G.a3], r), r, 0.07));
            T(PT.BIRCH, f * 0.06, 0.8, 1.3, v(G.a3, r, 0.06));
            T(PT.BIRCHES, f * 0.03, 0.8, 1.2, v(G.a3, r, 0.06));
            T(PT.APPLE, 0.016, 0.9, 1.2, v(G.a3, r, 0.06));
            T(PT.LOG, 0.022, 0.8, 1.3, W);
            T(PT.STUMP, 0.01, 0.8, 1.3, W);
            fl(0.022, 2);
            T(PT.FERN, 0.02 + f * 0.05, 0.8, 1.4, v(G.a4, r));
            T(PT.MUSH, 0.018, 0.9, 1.6, W);
            T(PT.BUSH, 0.045, 0.8, 1.3, v(pick([G.a1, G.a3], r), r));
            T(PT.ROCK, 0.014, 0.7, 1.2, W);
            T(PT.BOULDER, 0.008, 0.7, 1.6, W);
          }
        } else if (b < 0.05) addProp(PT.BOULDER, x, z, 0.7 + sc, rot, dryland ? [1, 0.7, 0.54] : cold ? [0.88, 0.94, 1] : W);
      }
    }
  PROPS.forEach((p) => {
    p.start[CHN * CHN] = p.sub.length;
    p.d = new Float32Array(p.d);
    p.n = p.sub.length;
  });
}
/* Visit props of the given types near a point. */
function nearProps(x, z, R, types, fn) {
  const c0 = clamp(Math.floor((x - R + HALF) / CHUNK), 0, CHN - 1),
    c1 = clamp(Math.floor((x + R + HALF) / CHUNK), 0, CHN - 1),
    d0 = clamp(Math.floor((z - R + HALF) / CHUNK), 0, CHN - 1),
    d1 = clamp(Math.floor((z + R + HALF) / CHUNK), 0, CHN - 1);
  for (let j = d0; j <= d1; j++)
    for (let i = c0; i <= c1; i++) {
      const c = j * CHN + i;
      for (const t of types) {
        const P = PROPS[t];
        for (let k = P.start[c]; k < P.start[c + 1]; k++) {
          const o = k * 8,
            dx = P.d[o] - x,
            dz = P.d[o + 2] - z,
            q = dx * dx + dz * dz;
          if (q < R * R && P.d[o + 4] > 0.01) fn(t, k, P.d[o], P.d[o + 1], P.d[o + 2], P.d[o + 4], Math.sqrt(q));
        }
      }
    }
}

/* nothing may stand on a chest, a horseshoe, a race gate or a legend's own ground */
function makeRoom() {
  const clear = (x, z, m) =>
    nearProps(x, z, 14, SOLID, (t, k, X, Y, Z, s, d) => {
      if (d - PROPS[t].r * s < m) {
        PROPS[t].d[k * 8 + 4] = 0;
        if (t === PT.APPLE) PROPS[PT.FRUIT].d[k * 8 + 4] = 0;
      }
    });
  for (const c of CHESTS) clear(c.x, c.z, 1.4);
  for (const s of SHOES) clear(s.x, s.z, 1.1);
  for (const b of BOTTLES) clear(b.x, b.z, 0.9);
  for (const c of COURSES) for (const g of [...c.gates, ...(c.was ? [c.was] : [])]) clear(g[0], g[1], 3.3);
  for (const k in LEGEND_SPOTS) clear(...LEGEND_SPOTS[k], 1.5);
}

/* ---------- points of interest ---------- */
let HERDS = [],
  CHESTS = [],
  SHOES = [],
  COURSES = [];
const HOMEWARD = { ember: [540.5, 846], frost: [-406.5, -821.4] };
function dry(x, z) {
  return hAt(x, z) > 2.6 && Math.hypot(x, z) < 1330 && steepAt(x, z) < 0.55;
}
function placePOI() {
  const r = rng(4242),
    near = (c, R) => {
      for (let k = 0; k < 300; k++) {
        const a = r() * TAU,
          d = Math.sqrt(r()) * R,
          x = c[0] + Math.cos(a) * d,
          z = c[1] + Math.sin(a) * d;
        if (dry(x, z) && ROADD[tAt(x, z)] > 60) return [x, z];
      }
      return c.slice();
    };
  REGIONS.forEach((R, i) => {
    const n = i ? 4 : 3;
    for (let k = 0; k < n; k++) {
      let p;
      for (let t = 0; t < 40; t++) {
        p = near(i ? R.c : [0, 0], i ? 330 : 330);
        if (Math.hypot(...p) > 150 && HERDS.every((h) => Math.hypot(h.p[0] - p[0], h.p[1] - p[1]) > 150) && regionAt(...p).id === R.id)
          break;
      }
      HERDS.push({ id: HERDS.length, region: R.id, p });
    }
  });
  HERDS[0].p = near([-150, 120], 24);
  HERDS[0].tutorial = true;
  const spots = [
    ['home', [-250, 215]],
    ['home', [215, -300]],
    ['gold', [350, 1010]],
    ['gold', [-190, 900]],
    ['mesa', [-1040, 760]],
    ['mesa', [-700, 930]],
    ['mist', [-1060, -60]],
    ['mist', [-900, -420]],
    ['frost', [-80, -1060]],
    ['frost', [-520, -930]],
    ['high', [960, -700]],
    ['high', [600, -960]],
    ['lake', [1035, 215]],
    ['lake', [1090, -120]],
    ['ember', [1020, 760]],
    ['ember', [800, 1080]],
  ];
  CHESTS = spots.map(([g, p], i) => {
    let q = p;
    if (i !== 12) {
      for (let k = 0; k < 60 && !dry(...q); k++) q = [p[0] + (r() - 0.5) * k * 5, p[1] + (r() - 0.5) * k * 5];
    }
    return { id: i, region: g, x: q[0], z: q[1], y: hAt(...q), rot: r() * TAU };
  });
  let g = 0;
  while (SHOES.length < 40 && g++ < 4000) {
    // climb to a nearby hilltop
    let [x, z] = near(REGIONS[SHOES.length % 8].c, 380);
    for (let k = 0; k < 14; k++) {
      let bx = x,
        bz = z;
      for (let a = 0; a < 8; a++) {
        const X = x + Math.cos((a * TAU) / 8) * 9,
          Z = z + Math.sin((a * TAU) / 8) * 9;
        if (hAt(X, Z) > hAt(bx, bz)) {
          bx = X;
          bz = Z;
        }
      }
      x = bx;
      z = bz;
    }
    if (steepAt(x, z) < 0.6 && Math.hypot(x, z) > 110 && SHOES.every((s) => Math.hypot(s.x - x, s.z - z) > 70))
      SHOES.push({ id: SHOES.length, x, z, y: hAt(x, z) });
  }
  const cs = [
    ['home', 'Meadow Loop', [-60, -190], 95, 9],
    ['gold', 'Goldenrod Mile', [330, 830], 190, 12],
    ['mesa', 'Redstone Run', [-760, 700], 125, 10],
    ['high', 'Skyreach Steeple', [830, -520], 130, 10],
    ['ember', 'Ember Cup', [620, 900], 140, 11],
    ['frost', 'Frostfell Dash', [-250, -800], 95, 8],
  ];
  COURSES = cs.map(([g, name, c0, R, n], i) => {
    /* settle on the most open ground nearby */
    let c = c0,
      cb = 1e9;
    for (let t = 0; t < 160; t++) {
      const b = r() * TAU,
        d = t ? Math.sqrt(r()) * 300 : 0,
        w = [c0[0] + Math.cos(b) * d, c0[1] + Math.sin(b) * d];
      if (regionAt(...w).id !== g) continue;
      let m = d * 0.0012,
        wet = 0;
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * TAU,
          q = R * (0.55 + (k % 3) * 0.28),
          x = w[0] + Math.cos(a) * q,
          z = w[1] + Math.sin(a) * q,
          st = steepAt(x, z);
        m += (st > 0.5 ? 0.2 : st * 0.05) + (hAt(x, z) < 1 ? 0.2 : 0);
      }
      const h0 = hAt(...w);
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * TAU,
          q = R * (k % 2 ? 1 : 0.7);
        m += Math.abs(hAt(w[0] + Math.cos(a) * q, w[1] + Math.sin(a) * q) - h0) * 0.004;
      }
      if (m < cb) {
        cb = m;
        c = w;
      }
    }
    /* lay each gate where the ride from the last one is gentlest */
    const G = [],
      rough = (p, q) => {
        let m = 0;
        const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2.5);
        for (let t = 0; t <= n; t++) {
          const x = lerp(p[0], q[0], t / n),
            z = lerp(p[1], q[1], t / n);
          m = Math.max(m, steepAt(x, z) + (hAt(x, z) < 0.8 ? 2 : 0));
        }
        return Math.max(0, m - 0.42) * 26 + m;
      };
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + i,
        q = R * (0.8 + 0.26 * noise2(k * 0.9, i * 5.1) + (k % 2 ? 0.1 : -0.06)),
        X = c[0] + Math.cos(a) * q,
        Z = c[1] + Math.sin(a) * q;
      let best = null,
        bs = 1e9;
      for (let t = 0; t < 420; t++) {
        const b = r() * TAU,
          d = t ? r() * R * 0.85 : 0,
          w = [X + Math.cos(b) * d, Z + Math.sin(b) * d];
        let sc = steepAt(...w) * 1.5 + d * 0.004;
        if (k) {
          const u = G[k - 1],
            l = Math.hypot(u[0] - w[0], u[1] - w[1]);
          if (sc < bs)
            sc += rough(u, w) + (l < R * 0.34 ? 4 : 0) + (k > 1 && Math.hypot(G[k - 2][0] - w[0], G[k - 2][1] - w[1]) < R * 0.5 ? 3 : 0);
        }
        if (k === n - 1 && sc < bs) sc += rough(w, G[0]);
        if (k > n / 2) sc += (Math.hypot(w[0] - G[0][0], w[1] - G[0][1]) / R) * (k / n) * 0.5;
        if (sc < bs) {
          bs = sc;
          best = w;
        }
      }
      G.push(best);
    }
    let L = 0;
    G.forEach((p, k) => {
      const q = G[(k + 1) % n];
      L += Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    /* two courses used to end on a hairpin a few metres long. Their last gate was moved so that it is a straight run to the finish; the times to beat stayed */
    const was = HOMEWARD[g] && G[n - 1];
    if (was) G[n - 1] = HOMEWARD[g];
    const rot = G.map((p, k) => {
      const a = G[(k + n - 1) % n],
        b = G[(k + 1) % n],
        l = Math.hypot(p[0] - a[0], p[1] - a[1]) / 1.6,
        m = Math.hypot(b[0] - p[0], b[1] - p[1]);
      return Math.atan2((p[0] - a[0]) / l + (b[0] - p[0]) / m, (p[1] - a[1]) / l + (b[1] - p[1]) / m);
    });
    return { id: g, name, gates: G, was, rot, len: L, gold: L / 12.4, silver: L / 10, bronze: L / 7.6 };
  });
}
