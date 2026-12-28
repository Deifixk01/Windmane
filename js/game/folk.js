'use strict';
/* folk.js — riders, walkers, pedlars and campers out on the roads, and the people of the harbour. Like the small animals, they are only about while you are near. */

/* hs, hk: hair and hat, as in the wardrobe */
const LOOKS = {
  ines: {
    trousers: '#2f3b4a',
    boots: '#3a2f2a',
    shirt: '#efe4cb',
    coat: '#34506b',
    trim: '#e0b765',
    glove: '#a9714c',
    skin: '#a9714c',
    hair: '#1f1a1c',
    hs: 'bun',
    hk: 'cap',
    hat: '#26333f',
    band: '#e0b765',
  },
  perla: {
    trousers: '#6a5a7a',
    boots: '#5b4030',
    shirt: '#f0c85a',
    glove: '#7d4f36',
    skin: '#7d4f36',
    hair: '#1f1a1c',
    hs: 'short',
    hk: 'scarf',
    hat: '#d9606e',
    band: '#f0c85a',
    trim: '#2f6a86',
  },
  joss: {
    trousers: '#4a4e58',
    boots: '#4e3a32',
    shirt: '#c9a86a',
    glove: '#e0b08c',
    skin: '#e0b08c',
    hair: '#b4632c',
    hs: 'short',
    hk: 'knit',
    hat: '#3f7a6a',
    band: '#e8e0c8',
    trim: '#6e4630',
  },
  wilma: {
    trousers: '#7a5a6a',
    boots: '#4e3a32',
    shirt: '#efe4cb',
    coat: '#7d4a5a',
    trim: '#f3e6c4',
    glove: '#f0c8a4',
    skin: '#f0c8a4',
    hair: '#e8e6e2',
    hs: 'bun',
    hk: 'wide',
    hat: '#e8d9b0',
    band: '#7d4a5a',
  },
  f0: {
    trousers: '#5b4a3a',
    boots: '#3f322a',
    shirt: '#e6d3a8',
    glove: '#8f5f42',
    skin: '#8f5f42',
    hair: '#2a2220',
    hs: 'short',
    hk: 'wide',
    hat: '#6e4630',
    band: '#d8952c',
    poncho: '#3f7a6a',
    trim: '#efe4cb',
    scarf: '#d8952c',
  },
  f1: {
    trousers: '#3d4a5e',
    boots: '#5b4030',
    shirt: '#efe4cb',
    coat: '#8c4a3a',
    trim: '#e8c25a',
    glove: '#e0b08c',
    skin: '#e0b08c',
    hair: '#e0b765',
    hs: 'long',
    hk: 'none',
    hat: '#e3c57e',
    band: '#8c4a3a',
  },
  f2: {
    trousers: '#6b5f4a',
    boots: '#4a3a30',
    shirt: '#7f9a8a',
    glove: '#5a3828',
    skin: '#5a3828',
    hair: '#1f1a1c',
    hs: 'bun',
    hk: 'scarf',
    hat: '#e0a93a',
    band: '#b5482f',
    trim: '#a8482c',
  },
  f3: {
    trousers: '#4a4438',
    boots: '#3a2f2a',
    shirt: '#d9d2c4',
    coat: '#5a6a4a',
    trim: '#cdbb77',
    glove: '#c98f68',
    skin: '#c98f68',
    hair: '#d9d6d0',
    hs: 'short',
    hk: 'wide',
    hat: '#8a7a5a',
    band: '#4a4438',
  },
  f4: {
    trousers: '#7a4a4a',
    boots: '#4e3a32',
    shirt: '#efe4cb',
    glove: '#c98f68',
    skin: '#c98f68',
    hair: '#7a4a2a',
    hs: 'twin',
    hk: 'knit',
    hat: '#b5482f',
    band: '#efe4cb',
    poncho: '#c9577a',
    trim: '#f3e6c4',
    scarf: '#4b7f86',
  },
  f5: {
    trousers: '#3f4a3f',
    boots: '#5b4030',
    shirt: '#c25b45',
    glove: '#f0c8a4',
    skin: '#f0c8a4',
    hair: '#b4632c',
    hs: 'braid',
    hk: 'tall',
    hat: '#2f3138',
    band: '#c25b45',
    trim: '#2f3138',
  },
};
/* each figure comes in two sizes: a light one for the distance, made at once, and a fine one for close by */
const lookMesh = (k) => PM[k] || (PM[k] = buildPerson({ q: 1.22, ...(LOOKS[k] || LOOKS.f0) })),
  lookFar = (k) => PM[k + '_'] || (PM[k + '_'] = buildPerson({ q: 2.3, ...(LOOKS[k] || LOOKS.f0) }));
/* the figures are made one at a time while nobody is looking for them, so that nothing stutters */
let lookN = 0;
const lookTick = () => {
  const quiet = W.mode === 'title' || UI.isOpen || !((W.ride ? W.ride.v : G.p.v) > 0.5);
  if (++lookN % (W.mode === 'title' ? 12 : quiet ? 60 : 400)) return;
  const K = Object.keys(LOOKS),
    f = K.find((k) => !PM[k + '_']);
  if (f) return lookFar(f);
  const k = K.find((k) => !PM[k]);
  if (k) lookMesh(k);
};
const dress = (p) => {
  const d = Math.hypot(p.x - G.p.x, p.z - G.p.z);
  if (!p.mf && d < 260) p.mf = lookFar(p.look);
  if (!p.m && d < 17) p.m = lookMesh(p.look);
  return p.mf;
};

W.folk = [];
const NAMES_F = [
  'Hattie',
  'Corin',
  'Bess',
  'Milo',
  'Anouk',
  'Teodor',
  'Juno',
  'Walt',
  'Fern',
  'Osric',
  'Lark',
  'Dell',
  'Maude',
  'Ivo',
  'Pilar',
  'Gus',
  'Noor',
  'Silas',
  'Etta',
  'Rafe',
];
const newPan = (o) => ({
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
  ...o,
});
const figure = (look, x, z, o = {}) => ({
  look,
  x,
  z,
  y: groundAt(x, z),
  yaw: 0,
  v: 0,
  ph: Math.random(),
  t: Math.random() * 30,
  an: newPan(),
  ...o,
});
/* a horse that belongs to somebody else */
function theirHorse(x, z, yaw, o = {}) {
  const rg = regionAt(x, z).id,
    key = Object.keys(BREEDS).find((k) => BREEDS[k].reg === rg && k !== 'ember') || pick(['meadow', 'cob', 'silver', 'mustang']),
    d = newHorse(Math.random() < 0.5 ? key : pick(['meadow', 'cob', 'silver', 'mustang', 'runner']));
  Object.assign(d, {
    id: -20,
    name: pick(NAMES),
    trust: 90,
    saddle: pick(['trail', 'rancher', 'courier', 'drover', 'mesa', 'jumper']),
    blanket: pick(['check', 'stripe', 'zigzag', 'plaid', 'fern', 'wave', '']),
    mane: Math.random() < 0.3 ? pick(['running', 'braids', 'roach']) : 'natural',
  });
  const e = {
    d,
    x,
    z,
    y: groundAt(x, z),
    yaw,
    slope: 0,
    lean: 0,
    v: 0,
    tv: 0,
    ph: Math.random(),
    t: Math.random() * 50,
    sd: Math.random() * 9,
    ...HORSE.still(),
    an: POSE0(),
    ai: 'folk',
    aiT: 0,
    vy: 0,
    air: false,
    aw: 0,
    home: [x, z],
    folk: 1,
    near: true,
    ...o,
  };
  look(e);
  return e;
}
const folkHorses = () => W.folk.flatMap((g) => g.H),
  folkCarts = () => W.folk.flatMap((g) => g.C);
/* whoever rides beside you on the wagon. Worked out from the load, so it survives a reload */
let seatP = null;
function passenger() {
  const H_ = G && G.haul;
  if (!H_ || H_.k !== 'seat' || !W.cart || !W.cart.hit) return (seatP = null);
  const lk = H_.look || 'wilma';
  if (!seatP || seatP.look !== lk) seatP = figure(lk, W.cart.x, W.cart.z, { seat: 0.36, seat0: 1 });
  seatP.bench = W.cart;
  seatP.x = W.cart.x;
  seatP.y = W.cart.y;
  seatP.z = W.cart.z;
  return seatP;
}
const folkPeople = () => {
  const L = [];
  for (const g of W.folk) for (const p of g.P) if (dress(p) && Math.hypot(p.x - G.p.x, p.z - G.p.z) < 230) L.push(p);
  const s = passenger();
  if (s && dress(s)) L.push(s);
  return L;
};
const folkDots = () => W.folk.filter((g) => Math.hypot(g.P[0].x - G.p.x, g.P[0].z - G.p.z) < 150).map((g) => [g.P[0].x, g.P[0].z]);

/* ---------- who is about ----------
   w: how common; v: metres a second; night, wet: how much less common after dark and in bad weather */
const FOLKKIND = {
  rider: { w: 5, v: [2.2, 4.4, 4.8, 7.8], night: 0.5, wet: 0.7 },
  pair: { w: 2.4, v: [2.1, 4.2], night: 0.2, wet: 0.4 },
  walker: { w: 3.4, v: [1.35, 1.6], night: 0.3, wet: 0.4 },
  pedlar: { w: 1.9, v: [2.3, 2.8], night: 0.1, wet: 0.5 },
  post: { w: 1.1, v: [12.4, 13.4], night: 0.8, wet: 1 },
  camp: { w: 1.5, still: 1, night: 2.2, wet: 0.3 },
  axle: { w: 1.2, still: 1, night: 0.3, wet: 1 },
  stray: { w: 1.2, still: 1, night: 0.3, wet: 0.5 },
  painter: { w: 1, still: 1, night: 0, wet: 0 },
};
const folkMax = () => (R.lod < 0.8 ? 2 : 3);
/* a point on some road, out of sight or well off */
function roadSpot(a, b) {
  const p = G.p,
    L = [];
  ROADS.forEach((P, r) =>
    P.forEach((q, k) => {
      const d = Math.hypot(q[0] - p.x, q[1] - p.z);
      if (
        d < a ||
        d > b ||
        Math.hypot(q[0], q[1]) < 135 ||
        STATIONS.some((s) => Math.hypot(s.p[0] - q[0], s.p[1] - q[1]) < 46) ||
        bridgeAt(q[0], q[1]) > -50
      )
        return;
      if (d < 95 && Math.cos(angDiff(cam.yaw, Math.atan2(q[0] - p.x, q[1] - p.z))) > 0.35) return;
      if (W.folk.some((g) => Math.hypot(g.P[0].x - q[0], g.P[0].z - q[1]) < 60)) return;
      L.push([r, k]);
    }),
  );
  return L.length ? pick(L) : null;
}
/* flat, dry, open ground beside a road */
function sideSpot([r, k], m = 8) {
  const P = ROADS[r],
    q = P[k],
    n = P[Math.min(k + 1, P.length - 1)],
    l = P[Math.max(k - 1, 0)],
    a = Math.atan2(n[0] - l[0], n[1] - l[1]);
  for (const s of Math.random() < 0.5 ? [1, -1] : [-1, 1])
    for (const d of [m, m + 3, m + 6]) {
      const x = q[0] + Math.cos(a) * d * s,
        z = q[1] - Math.sin(a) * d * s;
      if (hAt(x, z) < 1.2 || steepAt(x, z) > 0.22) continue;
      let ok = 1;
      nearProps(x, z, 6, SOLID, (t, i, X, Y, Z, s, e) => {
        if (e < 3.2 + PROPS[t].r * s) ok = 0;
      });
      if (ok) return [x, z, Math.atan2(q[0] - x, q[1] - z)];
    }
  return null;
}
function meetSomebody(kind, at) {
  const night = W.hour > 20.5 || W.hour < 5.5,
    foul = W.wx.rain > 0.3 || W.wx.snow > 0.5;
  if (!kind) {
    const e = wrand(Object.entries(FOLKKIND), ([k, F]) =>
      W.folk.some((g) => g.kind === k && k !== 'rider') ? 0 : F.w * (night ? F.night : 1) * (foul ? F.wet : 1),
    );
    if (!e) return;
    kind = e[0];
  }
  const F = FOLKKIND[kind],
    s = at || roadSpot(F.still ? 85 : 100, F.still ? 190 : 210);
  if (!s) return;
  const P = ROADS[s[0]],
    q = P[s[1]],
    p = G.p,
    free = Object.keys(LOOKS).filter((k) => k[0] === 'f' && !W.folk.some((g) => g.P.some((p) => p.look === k))),
    lk = () => free.splice(Math.floor(Math.random() * free.length), 1)[0] || 'f0',
    nm = () => pick(NAMES_F.filter((n) => !W.folk.some((g) => g.name === n)));
  const g = {
    kind,
    r: s[0],
    s: s[1],
    dir: 1,
    P: [],
    H: [],
    C: [],
    name: nm(),
    st: 'go',
    T: 0,
    age: 0,
    v0: F.v ? pick(F.v) * (0.92 + Math.random() * 0.16) : 0,
    cool: 0,
    off: 1.7,
  };
  /* mostly towards you, so that you meet */ {
    const a = P[Math.min(s[1] + 3, P.length - 1)];
    g.dir = Math.hypot(a[0] - p.x, a[1] - p.z) < Math.hypot(q[0] - p.x, q[1] - p.z) ? 1 : -1;
    if (Math.random() < 0.25) g.dir *= -1;
  }
  const n = P[clamp(s[1] + g.dir, 0, P.length - 1)],
    yaw = Math.atan2(n[0] - q[0], n[1] - q[1]),
    sit = (e, look, o) => figure(look, e.x, e.z, { on: e, an: newPan({ ride: 1 }), yaw: e.yaw, ...o });
  if (kind === 'rider' || kind === 'post' || kind === 'pair') {
    const e = theirHorse(q[0], q[1], yaw);
    if (kind === 'post') {
      e.d.saddle = 'courier';
      e.d.s.spd = 70;
      look(e);
    }
    g.H.push(e);
    g.P.push(sit(e, lk()));
    if (kind === 'pair') {
      const f = theirHorse(q[0] + Math.cos(yaw) * 2, q[1] - Math.sin(yaw) * 2, yaw);
      g.H.push(f);
      g.P.push(sit(f, lk()));
      g.off = 0.8;
    }
  } else if (kind === 'walker') {
    g.P.push(figure(lk(), q[0], q[1], { yaw }));
    if (Math.random() < 0.4) {
      const e = theirHorse(q[0] - Math.sin(yaw) * 2.6, q[1] - Math.cos(yaw) * 2.6, yaw);
      e.d.saddle = '';
      look(e);
      g.H.push(e);
      g.lead = 1;
    }
  } else if (kind === 'pedlar') {
    const e = theirHorse(q[0], q[1], yaw);
    e.harn = 1;
    g.H.push(e);
    const C_ = {
      x: q[0] - Math.sin(yaw) * shaft(e),
      z: q[1] - Math.cos(yaw) * shaft(e),
      y: e.y,
      yaw,
      pitch: 0,
      roll: 0,
      spin: 0,
      load: 5,
      kind: 'crate',
      hood: 1,
      hop: 0,
      bob: 0,
      hit: e,
    };
    g.C.push(C_);
    g.P.push(figure(lk(), C_.x, C_.z, { bench: C_, yaw }));
    g.stock = [...['sunroot', 'leather', 'iron', 'fibre', 'seed', 'carrot', 'bluebell', 'marigold', 'poppy', 'frostbloom']]
      .sort(() => Math.random() - 0.5)
      .slice(0, 5);
  } else {
    const w = sideSpot(s, kind === 'axle' ? 4.6 : kind === 'camp' ? 10 : 6.5);
    if (!w) return;
    const [x, z, face] = w;
    g.st = 'stay';
    g.at = [x, z];
    g.face = face;
    if (kind === 'camp') {
      const c = Math.cos(face),
        n = Math.sin(face);
      g.fire = [x + n * 1.2, z + c * 1.2];
      g.P.push(figure(lk(), x - c * 1.5 + n * 0.9, z + n * 1.5 + c * 0.9, { sit: 0.36 }));
      g.P[0].yaw = Math.atan2(g.fire[0] - g.P[0].x, g.fire[1] - g.P[0].z);
      g.H.push(theirHorse(x + c * 5.4, z - n * 5.4, Math.random() * TAU));
      g.H[0].grz = 1;
      g.props = [
        [MESH.tent, x - n * 2.4 + c * 0.6, z - c * 2.4 - n * 0.6, face],
        [MESH.fire, ...g.fire, 0],
        [MESH.seat, g.P[0].x, g.P[0].z, g.P[0].yaw],
      ];
    }
    if (kind === 'axle') {
      const yw = face + 1.35;
      g.C.push({
        x,
        z,
        y: groundAt(x, z),
        yaw: yw,
        pitch: -0.06,
        roll: 0.2,
        spin: 0,
        load: 3,
        kind: pick(['crate', 'sack', 'barrel']),
        hop: 0,
        bob: 0,
        hit: null,
      });
      g.P.push(figure(lk(), x + Math.sin(face) * 2.1, z + Math.cos(face) * 2.1, { yaw: face }));
      const e = theirHorse(x + Math.sin(yw) * 6.2, z + Math.cos(yw) * 6.2, yw);
      e.d.saddle = '';
      look(e);
      e.grz = 1;
      g.H.push(e);
      g.need = 1;
    }
    if (kind === 'stray') {
      let b = null;
      for (let i = 0; i < 60 && !b; i++) {
        const a = Math.random() * TAU,
          d = 55 + Math.random() * 45,
          X = x + Math.sin(a) * d,
          Z = z + Math.cos(a) * d;
        if (hAt(X, Z) > 2 && steepAt(X, Z) < 0.35 && Math.hypot(X, Z) > 140) b = [X, Z];
      }
      if (!b) return;
      g.P.push(figure(lk(), x, z, { yaw: face }));
      const e = theirHorse(...b, Math.random() * TAU);
      e.grz = 1;
      g.H.push(e);
      g.need = 1;
    }
    if (kind === 'painter') {
      g.P.push(figure(lk(), x, z, { yaw: face + 2.6, paint: 1 }));
      const a = g.P[0].yaw;
      g.props = [[MESH.easel, x + Math.sin(a) * 0.74 + Math.cos(a) * 0.1, z + Math.cos(a) * 0.74 - Math.sin(a) * 0.1, a + Math.PI]];
    }
  }
  W.folk.push(g);
  return g;
}

/* ---------- on the move ---------- */
/* a point on the road a little way on, kept to the right */
function roadAhead(g, x, z, look_ = 1.5) {
  let P = ROADS[g.r];
  while (g.s >= 0 && g.s < P.length && (Math.hypot(P[g.s][0] - x, P[g.s][1] - z) < 8 || inYard(P[g.s]))) g.s += g.dir;
  const q0 = P[clamp(g.s, 0, P.length - 1)];
  if (g.s < 0 || g.s >= P.length || Math.hypot(q0[0], q0[1]) < 118) {
    /* the end of the road: turn off onto another, or go back */ const end = q0,
      L = [];
    if (Math.hypot(...end) > 118)
      ROADS.forEach((R_, r) => {
        if (r === g.r) return;
        for (const [k, dir] of [
          [0, 1],
          [R_.length - 1, -1],
        ])
          if (Math.hypot(R_[k][0] - end[0], R_[k][1] - end[1]) < 48) L.push([r, k, dir]);
        R_.forEach((q, k) => {
          if (r === 9 || k % 4) return;
          if (Math.hypot(q[0] - end[0], q[1] - end[1]) < 6) L.push([r, k, Math.random() < 0.5 ? 1 : -1]);
        });
      });
    if (L.length) {
      const [r, k, dir] = pick(L);
      g.r = r;
      g.s = k;
      g.dir = dir;
    } else {
      g.dir *= -1;
      g.s = clamp(g.s, 0, P.length - 1) + g.dir * 2;
    }
    P = ROADS[g.r];
  }
  const k = clamp(g.s, 0, P.length - 1),
    a = P[k],
    b = P[clamp(k + g.dir, 0, P.length - 1)],
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return [a[0] - Math.cos(yaw) * g.off, a[1] + Math.sin(yaw) * g.off];
}
/* a station tent stands in the middle of its crossroads, so everybody goes round it */
const inYard = (q) => STATIONS.some((s) => !s.town && Math.hypot(s.p[0] - q[0], s.p[1] - q[1]) < 13);
function skirt(x, z, yaw) {
  const s = STATIONS.find((s) => !s.town && Math.hypot(s.p[0] - x, s.p[1] - z) < 24);
  if (!s) return yaw;
  const dx = s.p[0] - x,
    dz = s.p[1] - z,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw),
    f = dx * fx + dz * fz,
    l = dx * fz - dz * fx,
    R0 = 10.5;
  if (f < -2 || Math.abs(l) > R0) return yaw;
  return yaw - (l >= 0 ? 1 : -1) * (1 - Math.abs(l) / R0) * 1.5;
}
/* slow for whoever is in the way */
function giveWay(x, z, yaw, v) {
  const p = G.p,
    dx = p.x - x,
    dz = p.z - z,
    d = Math.hypot(dx, dz);
  if (d > 13 || Math.cos(angDiff(yaw, Math.atan2(dx, dz))) < 0.72) return v;
  return v * clamp((d - 3.4) / 6, 0, 1);
}
function towStep(C_, e, dt) {
  const L = shaft(e),
    dx = e.x - C_.x,
    dz = e.z - C_.z,
    y = Math.atan2(dx, dz),
    ox = C_.x,
    oz = C_.z;
  C_.x = e.x - Math.sin(y) * L;
  C_.z = e.z - Math.cos(y) * L;
  C_.yaw = y;
  C_.spin += Math.hypot(C_.x - ox, C_.z - oz) / 0.62;
  const c = Math.cos(y),
    s = Math.sin(y),
    a = groundAt(C_.x + c * 0.9, C_.z - s * 0.9, C_.y + 1.2),
    b = groundAt(C_.x - c * 0.9, C_.z + s * 0.9, C_.y + 1.2);
  C_.y = damp(C_.y, (a + b) / 2, 16, dt);
  C_.roll = damp(C_.roll, clamp(Math.atan((a - b) / 1.8), -0.3, 0.3), 8, dt);
  C_.pitch = damp(C_.pitch, clamp(Math.atan2(e.y - C_.y, L), -0.4, 0.4), 8, dt);
  C_.bob = Math.sin(W.t * 15) * 0.0016 * e.v;
}
function walk(p, yaw, v, dt) {
  p.yaw = dampAng(p.yaw, yaw, 6, dt);
  p.v = damp(p.v, v, 5, dt);
  if (p.v < 0.03) p.v = 0;
  p.x += Math.sin(p.yaw) * p.v * dt;
  p.z += Math.cos(p.yaw) * p.v * dt;
  if (p.v) push(p, 0.34);
  p.y = damp(p.y, groundAt(p.x, p.z, p.y + 0.8), 14, dt);
  p.ph = (p.ph + (p.v > 0.1 ? (p.v / lerp(1.35, 2.9, clamp(p.v / 6.5, 0, 1))) * dt : 0)) % 1;
}
/* somebody who is not going anywhere looks round at you */
function idleP(p, dt, d) {
  const to = Math.atan2(G.p.x - p.x, G.p.z - p.z);
  if (!p.on && !p.bench) p.v = damp(p.v, 0, 8, dt);
  p.an.look = damp(p.an.look, d < 14 ? clamp(angDiff(p.yaw, to), -0.9, 0.9) : Math.sin(p.t * 0.5) * 0.25, 4, dt);
}
function folkStep(dt, paused) {
  lookTick();
  if (paused && UI.isOpen) return;
  const p = G.p,
    pv = W.ride ? W.ride.v : p.v || 0;
  W.folkT = (W.folkT ?? 5) - dt;
  if (W.folkT < 0 && W.mode === 'play' && !W.race) {
    W.folkT = W.folk.filter((g) => g.kind !== 'town').length ? 9 + Math.random() * 10 : 3.5;
    if (W.folk.filter((g) => g.kind !== 'town').length < folkMax()) meetSomebody();
  }
  townStep();
  for (const g of W.folk) {
    g.age += dt;
    g.cool -= dt;
    const lead = g.P[0],
      d = Math.hypot(lead.x - p.x, lead.z - p.z);
    g.d = d;
    for (const q of g.P) {
      q.t += dt;
      q.an.arm = damp(q.an.arm, q.wave > 0 ? 1 : 0, 9, dt);
      q.wave = (q.wave || 0) - dt;
    }
    if (d < 380) (FMOVE[g.kind] || FMOVE.stay)(g, dt, d, pv);
    greet(g, d, pv);
    for (const e of g.H) if (d < 60 && e.v > 0.5) hoofs(e, 1);
  }
  /* gone once you are well away and not looking */
  W.folk = W.folk.filter((g) => {
    if (g.gone) return false;
    if (g.kind === 'town' || (W.race && W.race.c.rival === g) || W.fav === g) return g.kind !== 'town' || portD() < 210;
    const far = Math.max(...g.H.map((e) => Math.hypot(e.x - p.x, e.z - p.z)), g.d),
      out = Math.cos(angDiff(cam.yaw, Math.atan2(g.P[0].x - p.x, g.P[0].z - p.z))) < 0.3;
    return Math.min(far, g.d) < 235 && !(g.d > 130 && out && g.age > 25 && !g.met);
  });
  seatTalk(dt);
  if (W.fav && !W.folk.includes(W.fav)) {
    W.fav = null;
    UI.dirty = 1;
  }
}
const rideOn = (g, q, e, yaw, v, dt) => {
  moveHorse(e, avoid(e, skirt(e.x, e.z, yaw)), v, dt);
  relax(e, dt, { up: e.v < 0.4 ? 0.15 : 0, look: clamp((e.turn || 0) * 0.2, -0.3, 0.3) });
  Object.assign(q, { x: e.x, y: e.y, z: e.z, yaw: e.yaw, v: e.v });
  const A = q.an;
  A.ride = 1;
  A.lean = damp(A.lean, clamp(e.v * 0.022, 0, 0.42), 5, dt);
  A.rein = clamp(e.turn || 0, -1, 1);
  const to = Math.atan2(G.p.x - e.x, G.p.z - e.z);
  A.look = damp(
    A.look,
    Math.hypot(G.p.x - e.x, G.p.z - e.z) < 18 ? clamp(angDiff(e.yaw, to), -1, 1) : clamp((e.turn || 0) * 0.3, -0.5, 0.5),
    4,
    dt,
  );
};
const hold = (g, d, pv) => {
  if (g.talk) return true;
  if (g.st === 'halt') {
    if ((g.T -= W.dt) < 0) {
      g.st = 'go';
      g.cool = 18;
    }
    return true;
  }
  if (g.cool < 0 && d < 7.5 && pv < 4.2 && g.kind !== 'post' && !W.race && !(W.lasso || W.tame)) {
    g.st = 'halt';
    g.T = 7;
    return true;
  }
  return false;
};
const FMOVE = {
  rider(g, dt, d, pv) {
    const e = g.H[0],
      w = roadAhead(g, e.x, e.z),
      yaw = Math.atan2(w[0] - e.x, w[1] - e.z);
    let v = hold(g, d, pv) ? 0 : giveWay(e.x, e.z, e.yaw, g.v0);
    if (g.duel) return duelStep(g, dt, yaw);
    rideOn(g, g.P[0], e, yaw, v, dt);
  },
  post(g, dt, d, pv) {
    FMOVE.rider(g, dt, d, pv);
  },
  pair(g, dt, d, pv) {
    const [e, f] = g.H,
      stop = hold(g, d, pv),
      w = roadAhead(g, e.x, e.z),
      yaw = Math.atan2(w[0] - e.x, w[1] - e.z),
      v = stop ? 0 : giveWay(e.x, e.z, e.yaw, g.v0);
    rideOn(g, g.P[0], e, yaw, v, dt);
    const s = Math.sin(e.yaw),
      c = Math.cos(e.yaw),
      X = e.x + c * 1.9,
      Z = e.z - s * 1.9,
      dx = X - f.x,
      dz = Z - f.z,
      along = dx * s + dz * c;
    rideOn(
      g,
      g.P[1],
      f,
      v ? Math.atan2(X + s * 6 - f.x, Z + c * 6 - f.z) : e.yaw,
      stop && Math.hypot(dx, dz) < 1.6 ? 0 : Math.max(0, e.v + clamp(along, -2, 2) * 0.9),
      dt,
    );
    if (d < 26 && (g.chat = (g.chat ?? 4) - dt) < 0) {
      g.chat = 9 + Math.random() * 9;
      UI.speak(
        pick(g.P),
        '',
        pick([
          'And then the goat got in.',
          'I told her, that is not a saddle.',
          'Is it far? You said it was not far.',
          'Left at the big rock, I said. Which big rock, you said.',
          'We should do this every year.',
          'My turn to choose the inn.',
          'No, you had the map.',
          'Look at that sky, though.',
        ]),
      );
    }
  },
  walker(g, dt, d, pv) {
    const q = g.P[0],
      w = roadAhead(g, q.x, q.z),
      stop = hold(g, d, pv),
      yaw = Math.atan2(w[0] - q.x, w[1] - q.z);
    walk(q, stop ? Math.atan2(G.p.x - q.x, G.p.z - q.z) : skirt(q.x, q.z, yaw), stop ? 0 : giveWay(q.x, q.z, q.yaw, g.v0), dt);
    idleP(q, dt, d);
    if (!stop) q.an.look *= 0.6;
    const e = g.H[0];
    if (e) {
      const dx = q.x - Math.sin(q.yaw) * 0.4 - e.x,
        dz = q.z - Math.cos(q.yaw) * 0.4 - e.z,
        m = Math.hypot(dx, dz);
      moveHorse(e, avoid(e, Math.atan2(dx, dz)), m > 2.5 ? Math.min(4, (m - 2.2) * 1.6 + q.v * 0.6) : 0, dt);
      relax(e, dt, { graze: stop && g.T < 5 ? 1 : 0 });
    }
  },
  pedlar(g, dt, d, pv) {
    const e = g.H[0],
      q = g.P[0],
      w = roadAhead(g, e.x, e.z),
      yaw = Math.atan2(w[0] - e.x, w[1] - e.z),
      v = hold(g, d, pv) ? 0 : giveWay(e.x, e.z, e.yaw, g.v0);
    moveHorse(e, skirt(e.x, e.z, yaw), v, dt);
    relax(e, dt);
    towStep(g.C[0], e, dt);
    Object.assign(q, { x: g.C[0].x, y: g.C[0].y, z: g.C[0].z, yaw: g.C[0].yaw, v: e.v });
    idleP(q, dt, d);
    if (e.v > 1 && d < 40 && (g.cr = (g.cr || 0) + e.v * dt) > 5.4) {
      g.cr = 0;
      snd('creak', 0.5 * (1 - d / 42));
    }
  },
  stay(g, dt, d) {
    const q = g.P[0];
    idleP(q, dt, d);
    if (!q.sit && !q.paint) walk(q, d < 11 ? Math.atan2(G.p.x - q.x, G.p.z - q.z) : g.face, 0, dt);
    else q.y = groundAt(q.x, q.z);
    if (q.paint) {
      q.an.reach = damp(q.an.reach, d < 7 ? 0 : 0.5 + 0.25 * Math.sin(q.t * 1.7), 5, dt);
    }
    for (const e of g.H)
      if (e !== g.taken) {
        moveHorse(e, e.yaw, 0, dt);
        relax(e, dt, { graze: e.grz && Math.sin(e.t * 0.13 + e.sd) > -0.5 ? 1 : 0 });
      }
    if (g.taken) bringBack(g, dt);
    if (g.need && d < 34 && (g.call = (g.call ?? 1) - dt) < 0) {
      g.call = 11 + Math.random() * 6;
      q.wave = 1.5;
      UI.speak(
        q,
        '',
        g.kind === 'axle'
          ? pick(['Hello! Could you spare a minute?', 'Over here! The axle has gone.'])
          : pick(['You there! Have you seen a horse?', 'Excuse me! I seem to be missing a horse.']),
      );
    }
    if (g.kind === 'camp' && d < 60) {
      const [x, z] = g.fire,
        y = groundAt(x, z);
      if (Math.random() < dt * 9)
        part(
          x + R1() * 0.3,
          y + 0.25,
          z + R1() * 0.3,
          R1() * 0.3,
          1 + Math.random(),
          R1() * 0.3,
          0.05 + Math.random() * 0.05,
          pick([
            [1, 0.72, 0.28],
            [1, 0.52, 0.18],
          ]),
          0.7,
          1,
          -0.4,
        );
      if (Math.random() < dt * 2)
        part(x, y + 0.8, z, W.wx.wind[0] * 0.3, 0.9, W.wx.wind[1] * 0.3, 0.22, [0.72, 0.72, 0.74], 3, 0.22, -0.05);
      if (d < 16 && Math.random() < dt * 1.4) snd('crackle', 1 - d / 18);
    }
  },
  /* people of the harbour go round and round between their errands */
  town(g, dt, d, pv) {
    const q = g.P[0];
    if (q.sit) {
      idleP(q, dt, d);
      return;
    }
    const w = g.way[g.i];
    if (g.talk || (g.pause = (g.pause || 0) - dt) > 0) {
      walk(q, g.talk || d < 5 ? Math.atan2(G.p.x - q.x, G.p.z - q.z) : (g.look ?? q.yaw), 0, dt);
      idleP(q, dt, d);
      return;
    }
    const dx = w[0] - q.x,
      dz = w[1] - q.z;
    if (Math.hypot(dx, dz) < 0.7) {
      g.i = (g.i + 1) % g.way.length;
      g.look = w[2];
      if (w[2] !== undefined) g.pause = 3 + Math.random() * 9;
      return;
    }
    walk(q, Math.atan2(dx, dz), d < 3 && pv < 4 ? 0.3 : g.v0, dt);
    q.an.look = damp(q.an.look, 0, 4, dt);
  },
};
const WAYS = [
  [
    [1100, -258, 1.6],
    [1100.5, -232],
    [1099, -206, 1.6],
    [1088, -207.5],
    [1082, -213, 5.2],
    [1093, -228],
  ],
  [
    [1125, -238.6, 0.2],
    [1103, -238.4],
    [1099, -224, 1.6],
    [1099.5, -196, 1.2],
    [1100, -222],
    [1103, -238.2],
  ],
  [
    [1052, -188, 1.8],
    [1074, -201],
    [1093, -212, 1.6],
    [1094, -230, 4.6],
    [1092, -214],
    [1070, -199],
  ],
];
function townStep() {
  const near_ = portD() < 170,
    night = W.hour > 21 || W.hour < 6,
    T = W.folk.filter((g) => g.kind === 'town');
  if (!near_ || T.length) {
    if (night && T.length > 1) for (const g of T.slice(1)) if (g.d > 45) g.gone = 1;
    return;
  }
  (night ? WAYS.slice(0, 1) : WAYS).forEach((way, n) => {
    const i = Math.floor(Math.random() * way.length),
      q = figure(['f3', 'f2', 'f4'][n], way[i][0], way[i][1]);
    W.folk.push({
      kind: 'town',
      way,
      i: (i + 1) % way.length,
      P: [q],
      H: [],
      C: [],
      name: ['Old Tam', 'Rosalind', 'Kit'][n],
      st: 'go',
      v0: [1.05, 1.35, 1.5][n],
      age: 0,
      cool: 0,
      topic: n === 0 ? 'legend' : 'news',
    });
  });
}

/* ---------- words ---------- */
/* what people say as you go by: about the hour, the weather, and above all your horse */
function hello(pv) {
  const e = W.ride,
    h = e ? e.d : null,
    L = [],
    hr = W.hour,
    X = W.wx;
  L.push(
    hr < 5 || hr > 21
      ? pick(['Late, isn’t it?', 'Mind how you go in the dark.', 'Good night!'])
      : hr < 11
        ? pick(['Morning!', 'Good morning to you.', 'Early start?'])
        : hr < 17
          ? pick(['Good day!', 'Hello there!', 'Fine day for it.'])
          : pick(['Good evening!', 'Evening.', 'Nearly supper.']),
  );
  if (X.rain > 0.4) L.push('Lovely weather, for ducks.', 'It has to stop some time.');
  if (X.snow > 0.4) L.push('Cold enough for you?');
  if (X.fog > 0.5) L.push('Is that a person or a tree? Ah. Person.');
  if (X.k === 'storm') L.push('Get yourself under something!');
  if (X.bowT > 0) L.push('Look behind you! A rainbow!');
  if (h) {
    if (h.leg) return pick([`Is that ${h.name}? THE ${h.name}?`, 'I thought that horse was only a story.', 'Nobody will believe me.']);
    if (cartOn(e)) L.push(G.haul ? `Mind that load!` : 'Room for one more?');
    else
      L.push(pick([`That is a fine ${COATS[h.coat.key] ? COATS[h.coat.key].n.toLowerCase() : 'horse'}.`, `What a good-looking ${h.bn}.`]));
    if (cleanOf(h) < 0.5) L.push('Somebody has been rolling.', 'Is that horse brown, or is that mud?');
    if ((h.glo || 0) > 0.5) L.push('What a shine on that coat!');
    if (h.mane && h.mane !== 'natural') L.push('I like the mane!');
    if (h.blanket) L.push(`Is that a ${BLANKETS[h.blanket].n} blanket? Lovely.`);
    if (G.led) L.push('Two horses! Greedy.');
    if (h.foal) L.push('Look at those legs!');
  } else L.push('No horse today?', 'Walking? Brave.');
  return pick(L.slice(-5));
}
function greet(g, d, pv) {
  if (d < 24 && g.kind !== 'post' && g.kind !== 'town' && !UI.isOpen && W.mode === 'play')
    UI.tip('folk', 'Slow down beside people on the road and they will stop to talk.');
  if (g.said || g.need || g.talk || d > (g.kind === 'post' ? 16 : 11) || W.mode !== 'play' || UI.talking || W.race) return;
  g.said = 1;
  const q = g.P[0];
  if (pv > 11 && g.kind !== 'post') {
    UI.speak(q, '', pick(['Whoa! Slow down!', 'Mind the road!', 'Somebody is late!']));
    return;
  }
  q.wave = 1.3;
  UI.speak(
    q,
    '',
    g.kind === 'post'
      ? pick(['Post! Mind your backs!', 'Can’t stop! Letters!'])
      : g.kind === 'pedlar'
        ? pick(['Pots! Dyes! Things you forgot you needed!', 'Pull up, have a look. Looking is free.'])
        : hello(pv),
  );
}
const NEWS = [
  'Frostmanes come down off the hills in winter. If you want one, that is the time.',
  'Foals run with the herds in spring. Leave those be, and you will see them again.',
  'The mesa never gets snow. I knew a woman who moved there for her knees.',
  'Bridges are where you hear your horse best. Listen for a loose shoe.',
  'If the sky goes yellow and the birds go quiet, get off the hill.',
  'A clean horse gets its wind back sooner. Everybody knows that. Nobody does it.',
  'I left two carrots on a wall once. Came back to four horses.',
  'Boats come into Ternhaven when the light is on. When it is not, they mostly do not.',
  'They are always short of wagons at the stations. Good money, if you do not mind the noise.',
  'Work orders change every morning. Get there before the milk.',
  'Horses that trust you come at a whistle from two fields away.',
  'You can turn a fence round without pulling it up. My neighbour told me. After I had pulled up mine.',
  'Knock a pole off a jump and it is back up as soon as you have looked away. I have never seen who does it.',
  'Trees grow back here quicker than I can count them. I have tried.',
  'Autumn runners in the meadow, ember horses on the plain. Seasons bring them.',
];
/* what each traveller has on their mind, decided the first time you stop */
function topicOf(g) {
  if (g.topic) return g.topic;
  if (g.kind === 'pedlar') return (g.topic = 'trade');
  if (g.kind === 'axle' || g.kind === 'stray') return (g.topic = g.kind);
  const L = [
    ['tip', 3.4],
    ['news', 1.6],
    ['way', 1.2],
  ];
  if (Object.keys(LEGENDS).some((k) => !G.rum.includes(k) && !G.leg.includes(k))) L.push(['legend', 1.1]);
  if (g.kind === 'rider' && W.ride && !cartOn(W.ride) && raceRoad(g)) L.push(['race', 3]);
  if (g.kind === 'rider' || g.kind === 'pair') L.push(['feed', 1.5]);
  if (g.kind === 'walker' && W.ride && cartOn(W.ride) && !G.haul) L.push(['lift', 9]);
  return (g.topic = (wrand(L, ([, w]) => w) || ['news'])[0]);
}
function meet(g) {
  const q = g.P[0],
    who = g.name,
    end = () => {
      g.talk = 0;
      g.st = g.st === 'stay' ? 'stay' : 'go';
      g.cool = 25;
    },
    say = (L, after, ch) =>
      UI.say(
        who,
        L,
        after
          ? () => {
              after();
              end();
            }
          : end,
        ch
          ? ch.map(([t, f]) => [
              t,
              () => {
                end();
                f();
              },
            ])
          : null,
      ),
    thanks = (bits, item, n) => {
      ev('favour');
      give('bits', bits);
      if (item) give(item, n || 1);
      snd('coin');
      if (activeHorse()) addTrust(activeHorse(), 1);
      save();
    };
  g.talk = 1;
  g.said = 1;
  if (!q.on && !q.bench && !q.sit) q.yaw = Math.atan2(G.p.x - q.x, G.p.z - q.z);
  if (!W.ride) G.p.yaw = Math.atan2(q.x - G.p.x, q.z - G.p.z);
  const t = topicOf(g);
  if (g.met && !['trade', 'axle', 'stray'].includes(t))
    return say([pick(['Safe roads.', 'I should get on. So should you, probably.', 'Still here? Good. So am I.', hello(0)])]);
  switch (t) {
    case 'trade':
      g.met = 1;
      return say(
        [
          pick([
            'Have a look. The frying pan is not for sale. The frying pan is mine.',
            'Everything in here has a story. Some of them are true.',
            'You break it, we both cry.',
          ]),
        ],
        null,
        [
          [
            'Trade',
            () => {
              SHOPS.pedlar = g.stock;
              W.pedlar = who;
              UI.open('trade', 'pedlar');
            },
          ],
          [
            'Any news?',
            () => {
              const x = tipOff();
              UI.say(who, [x ? x + ' I will put it on your map.' : pick(NEWS)]);
            },
          ],
          ['Goodbye', () => 0],
        ],
      );
    case 'tip': {
      g.met = 1;
      const x = tipOff();
      return say(
        x
          ? [
              pick(['You look like somebody who finds things.', 'Going far? Then this is for you.', 'I was hoping to tell somebody this.']),
              x + ' I will mark it on your map.',
            ]
          : [pick(NEWS)],
      );
    }
    case 'legend': {
      g.met = 1;
      const k =
        pick(
          Object.keys(LEGENDS)
            .filter((k) => !G.rum.includes(k) && !G.leg.includes(k))
            .concat([]),
        ) || null;
      if (!k) return say([pick(NEWS)]);
      return say(rumourOf(k), () => hearOf(k));
    }
    case 'way': {
      g.met = 1;
      const s = pick(STATIONS.filter((s) => Math.hypot(s.p[0] - q.x, s.p[1] - q.z) > 260)),
        ok = dirOf(s.p[0] - q.x, s.p[1] - q.z),
        i = DIRS.indexOf(ok),
        W3 = [ok, DIRS[(i + 3) % 8], DIRS[(i + 5) % 8]].sort();
      return say(
        [`I think I am lost. Which way is ${s.name} from here?`],
        null,
        W3.map((d) => [
          cap1(d),
          () => {
            if (d === ok) {
              UI.say(who, [`${cap1(d)}! Of course it is. Here, for your trouble.`], () => thanks(14, pick(DYES), 2));
            } else
              UI.say(who, [
                pick([
                  `${cap1(d)}? Hm. The sun does not agree with you, but thank you.`,
                  `${cap1(d)}. If you are sure. You do not look sure.`,
                ]),
              ]);
          },
        ]),
      );
    }
    case 'feed': {
      const k = G.inv.carrot ? 'carrot' : G.inv.apple ? 'apple' : null,
        e = g.H[0];
      g.met = 1;
      return say([`${e.d.name} has been going since dawn, and I am right out of apples. You could not spare one?`], null, [
        ...(k
          ? [
              [
                `Give ${k === 'apple' ? 'an apple' : 'a carrot'}`,
                () => {
                  G.inv[k]--;
                  hearts(e.x + Math.sin(e.yaw) * 0.9, e.y + 1.7 * e.sc, e.z + Math.cos(e.yaw) * 0.9, 6);
                  e.chewT = 1.7;
                  snd('munch');
                  UI.say(who, [`Look at that. Friends for life, you two. Take this, and thank you.`], () =>
                    thanks(12, pick(['leather', 'fibre', 'seed']), 2),
                  );
                },
              ],
            ]
          : []),
        [k ? 'Sorry, no' : 'I have none either', () => UI.speak(q, '', 'No matter. Next time.')],
      ]);
    }
    case 'race': {
      const c = raceRoad(g);
      g.met = 1;
      if (!c || !W.ride || cartOn(W.ride)) return say([pick(NEWS)]);
      return say([`That one looks quick. ${e_n(g)} is quicker. Race you ${c.say}?`], null, [
        ['You are on', () => startDuel(g, c)],
        ['Another time', () => UI.speak(q, '', 'Wise. Very wise.')],
      ]);
    }
    case 'lift': {
      g.met = 1;
      const s = pick(
        ['home', ...STATIONS.map((s) => s.id)].filter((id) => {
          const s = stp(id),
            d = Math.hypot(s[0] - q.x, s[1] - q.z);
          return d > 260 && d < 1300 && (id === 'home' || G.st.includes(id));
        }),
      );
      if (!s) return say([pick(NEWS)]);
      const pay = Math.round(26 + Math.hypot(stp(s)[0] - q.x, stp(s)[1] - q.z) * 0.06);
      return say([`Is there room on that bench? My feet have resigned. I am going to ${placeName(s)}.`], null, [
        [
          `Hop up, ${pay} bits`,
          () => {
            loadUp({
              k: 'seat',
              n: who,
              look: q.look,
              c: 0,
              to: s,
              pay,
              lift: 1,
              say: pick(['Better than walking. Thank you!', 'I shall tell everyone about your driving. Nicely.']),
            });
            follow('haul');
            g.gone = 1;
            snd('mount');
            UI.banner(who, `Wants to go to ${placeName(s)}.`);
            save();
          },
        ],
        ['Not today', () => UI.speak(q, '', 'On we go, then. Left. Right. Left.')],
      ]);
    }
    case 'axle': {
      const c = g.C[0];
      if (!g.need) return say(['Good as new. Better, even. It never squeaked in tune before.']);
      const n = 4,
        has = (G.inv.wood || 0) >= n;
      return say(
        [
          g.met
            ? 'Any luck with that wood?'
            : 'The axle has split clean through. Four good pieces of wood and I could wedge it. Do you have any?',
        ],
        null,
        [
          ...(has
            ? [
                [
                  'Give 4 wood',
                  () => {
                    G.inv.wood -= n;
                    busy(
                      'log',
                      () => {
                        g.need = 0;
                        c.roll = 0.02;
                        c.pitch = 0;
                        snd('build');
                        UI.say(who, ['Oh, you are a wonder. Here. No, take it. It only rattles about.'], () => {
                          thanks(26, 'leather', 3);
                          rollOn(g);
                        });
                      },
                      { at: [c.x, c.z, 1.7], n: 3, hit: () => leaves(c.x, c.y + 0.8, c.z, [0.85, 0.7, 0.48], 5) },
                    );
                    UI.dirty = 1;
                  },
                ],
              ]
            : []),
          [
            has ? 'Not just now' : 'I will find some',
            () => {
              g.met = 1;
            },
          ],
        ],
      );
    }
    case 'stray': {
      if (!g.need) return say(['Same horse, same trick, every spring.']);
      const e = g.H[0],
        w = dirOf(e.x - q.x, e.z - q.z);
      return say(
        [
          g.taken
            ? 'That is him! Bring him over here to me.'
            : `${e.d.name} pulled loose while I was admiring a view. Went off ${w}, looking pleased with himself. Would you fetch him back?`,
        ],
        () => {
          if (!g.fav) {
            g.fav = 1;
            W.fav = g;
            follow('fav');
            snd('quest');
          }
          g.met = 1;
        },
      );
    }
    default:
      g.met = 1;
      return say([pick(NEWS)]);
  }
}
const e_n = (g) => g.H[0].d.name;
/* the wagon is mended: hitch up and go */
function rollOn(g) {
  const e = g.H[0],
    C_ = g.C[0];
  e.harn = 1;
  look(e);
  e.grz = 0;
  C_.hit = e;
  const L = shaft(e);
  e.yaw = C_.yaw;
  e.x = C_.x + Math.sin(C_.yaw) * L;
  e.z = C_.z + Math.cos(C_.yaw) * L;
  e.y = groundAt(e.x, e.z);
  e.fl0 = undefined;
  g.P[0].bench = C_;
  g.kind = 'pedlar';
  g.topic = 'axle';
  g.st = 'go';
  g.v0 = 2.6;
  g.cool = 40;
  const P = ROADS[g.r];
  let b = 1e9;
  P.forEach((q, k) => {
    const d = Math.hypot(q[0] - e.x, q[1] - e.z);
    if (d < b) {
      b = d;
      g.s = k;
    }
  });
  const a = P[Math.min(g.s + 2, P.length - 1)];
  g.dir = Math.cos(angDiff(e.yaw, Math.atan2(a[0] - e.x, a[1] - e.z))) > 0 ? 1 : -1;
  UI.speak(g.P[0], '', 'Thank you! Safe roads!');
}
/* leading a runaway back to its owner */
function takeReins(g) {
  g.taken = g.H[0];
  g.taken.grz = 0;
  g.fav = 1;
  W.fav = g;
  follow('fav');
  snd('soothe');
  hearts(g.taken.x, g.taken.y + 1.9, g.taken.z, 5);
  UI.toast(`${e_n(g)} comes along quietly. Back to ${g.name}.`);
}
function bringBack(g, dt) {
  const e = g.taken,
    p = G.p,
    q = g.P[0],
    dx = p.x - e.x,
    dz = p.z - e.z,
    d = Math.hypot(dx, dz);
  moveHorse(e, avoid(e, Math.atan2(dx, dz)), d > 22 ? 12 : d > 9 ? 6.5 : d > 4.2 ? 3 : 0, dt);
  relax(e, dt, { up: 0.1 });
  if (Math.hypot(e.x - q.x, e.z - q.z) < 9 && d < 16) {
    g.taken = null;
    g.need = 0;
    g.fav = 0;
    W.fav = null;
    if (G.track === 'fav') {
      const T = tasks();
      G.track = T.length ? T[0].id : null;
    }
    e.v = 0;
    const was = W.mode;
    if (was === 'play')
      UI.say(g.name, [`There you are, you wretch. Not you. You are wonderful. Please, take this.`], () => {
        ev('favour');
        give('bits', 34);
        give(pick(['leather', 'iron']), 2);
        const x = tipOff();
        if (x) UI.toast('Something new is marked on your map.');
        mountUp(g);
        save();
      });
  }
}
function mountUp(g) {
  const e = g.H[0],
    q = g.P[0];
  UI.speak(q, '', 'Home, and no more views.');
  after(1.6, () => {
    q.on = e;
    q.an.ride = 1;
    g.kind = 'rider';
    g.topic = 'news';
    g.met = 1;
    g.st = 'go';
    g.v0 = 4.4;
    g.cool = 40;
  });
}
/* the runaway shows in your list of things to do while it lasts */
function favTask() {
  const g = W.fav;
  if (!g) return null;
  const e = g.H[0],
    q = g.P[0];
  return {
    id: 'fav',
    kind: 'fav',
    title: `${g.name}’s horse`,
    lines: [{ t: g.taken ? `Lead ${e_n(g)} back to ${g.name}` : `Fetch ${e_n(g)}` }],
    to: g.taken ? { x: q.x, z: q.z, y: q.y + 2.4, l: g.name } : { x: e.x, z: e.z, y: e.y + 2.6, l: e_n(g) },
    place: null,
    pay: 34,
  };
}
function folkCtx(add) {
  const p = G.p,
    e = W.ride;
  if (W.lasso) return;
  for (const g of W.folk) {
    const q = g.P[0],
      d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < (e ? 6.4 : 3.6) + (q.bench ? 1.2 : 0) && g.kind !== 'post' && !(g.kind === 'stray' && g.taken))
      add(d * 0.5 + 0.1, 'Talk', () => (g.kind === 'town' ? chat(g) : meet(g)), q.x, q.y + (q.on || q.bench ? 2.9 : 2), q.z);
    if (g.kind === 'stray' && !g.taken && g.need) {
      const h = g.H[0],
        r = Math.hypot(h.x - p.x, h.z - p.z);
      if (r < (e ? 5 : 3)) add(0.1, 'Take the reins', () => takeReins(g), h.x, h.y + 2, h.z);
    }
  }
}
/* the harbour people have lines of their own */
const TOWNSAY = [
  'The gulls have a queen. I will not say which one.',
  'Smoked, salted or sorry, that is what we do here.',
  'There was a storm once that took every hat in town.',
  'If you hear a bell under the water, you have had enough cider.',
  'My father built that wall. He says it is a mole. It does not dig.',
  'The tide brought a chair in last week. Good chair. We are waiting for the table.',
];
function chat(g) {
  const q = g.P[0];
  g.talk = 1;
  const end = () => {
      g.talk = 0;
      g.pause = 1.5;
    },
    k = g.topic === 'legend' ? Object.keys(LEGENDS).find((k) => !G.rum.includes(k) && !G.leg.includes(k)) : null;
  if (k && !g.told) {
    g.told = 1;
    return UI.say(g.name, rumourOf(k), () => {
      end();
      hearOf(k);
    });
  }
  const L = [...TOWNSAY];
  if (!lit()) L.push('Been dark up there a long while. You notice it most when you stop looking.');
  else L.push('I sleep better with the light going round. Silly, isn’t it?', 'Did you see it last night? I stayed up on purpose.');
  if (G.qd.includes('p_hull')) L.push('She floats! I owe Joss a pie. I had said she would not float.');
  UI.say(g.name, [pick(L)], end);
}
/* a trick in front of travellers earns a tip, once from each */
function folkClap(e, n) {
  const g = W.folk.find((g) => !g.clap && Math.hypot(g.P[0].x - G.p.x, g.P[0].z - G.p.z) < 24);
  if (!g) return;
  g.clap = 1;
  const h = e.d,
    pay = Math.round(5 + TRICKS[n].t * 0.16 + h.rar * 3);
  after(TRICKS[n].T * 0.7, () => {
    snd('clap');
    give('bits', pay);
    UI.speak(g.P[0], '', pick([`Ha! Do it again!`, `Clever ${h.name}!`, 'I have never seen a horse do that on purpose.']));
  });
}
function folkTags(T) {
  for (const g of W.folk) {
    const q = g.P[0],
      d = g.d ?? 99,
      y = q.y + (q.on ? 2.85 : q.bench ? 2.9 : q.sit ? 1.75 : 2.15);
    if (g.need && d < 70) T.push({ d: 0.5, x: q.x, y, z: q.z, npc: '!', nm: d < 13 ? g.name : '' });
    else if (d < 10 && g.met) T.push({ d, x: q.x, y, z: q.z, npc: '', nm: g.name });
    if (g.kind === 'stray' && g.fav && !g.taken) {
      const e = g.H[0],
        r = Math.hypot(e.x - G.p.x, e.z - G.p.z);
      if (r < 40) T.push({ d: r, x: e.x, y: e.y + 2.5, z: e.z, npc: '', nm: e.d.name });
    }
  }
}
/* what Wilma, or anybody else, says on the way */
const SEATSAY = {
  wilma: [
    'Is that a hill? We have those at home.',
    'I brought sandwiches. One is for the horse.',
    'My sister said the sea is just a big field that will not keep still.',
    'You drive very well. My husband drove into a barn. Twice.',
    'Is it much further? I do not mind. I am only asking.',
    'I can smell something. Is that it? Is that salt?',
    'Ninety-one years, and nobody mentioned it was BLUE.',
  ],
  any: [
    'This is the life.',
    'You can see much more from up here.',
    'Does it always creak like that?',
    'I walked this road once in new boots. Never again.',
    'Is the horse all right? Tell the horse thank you.',
  ],
};
let seatT = 6,
  seatI = 0;
function seatTalk(dt) {
  const s = seatP && passenger();
  if (!s) {
    seatT = 5;
    return;
  }
  s.t += dt;
  s.v = W.cart.hit ? W.cart.hit.v : 0;
  s.yaw = W.cart.yaw;
  s.an.look = damp(s.an.look, 0.5 * Math.sin(s.t * 0.4) - 0.15, 3, dt);
  if ((s.v || 0) < 1.5 || (seatT -= dt) > 0) return;
  seatT = 15 + Math.random() * 9;
  const L = SEATSAY[s.look] || SEATSAY.any;
  let i = s.look === 'wilma' ? seatI++ : Math.floor(Math.random() * L.length);
  if (s.look === 'wilma') {
    const d = Math.hypot(G.p.x - 1091, G.p.z + 210);
    if (d > 320 && i >= 5) i = seatI = Math.floor(Math.random() * 4);
    if (d < 200) i = 6;
    else if (d < 320) i = 5;
  }
  UI.speak(s, '', L[i % L.length]);
}

/* ---------- a race down the road ---------- */
function raceRoad(g) {
  const e = g.H[0];
  if (!e) return null;
  const P = ROADS[g.r];
  for (const dir of [g.dir, -g.dir]) {
    let k = clamp(g.s, 0, P.length - 1),
      L = 0;
    const a = k;
    while (L < 430 && k + dir >= 0 && k + dir < P.length) {
      const n = k + dir;
      L += Math.hypot(P[n][0] - P[k][0], P[n][1] - P[k][1]);
      k = n;
      if (Math.hypot(...P[k]) < 125) break;
    }
    if (L < 300) continue;
    const q = P[k],
      s = whereabouts(q[0], q[1]);
    return { r: g.r, a, k, dir, L, q, say: `to the flags, ${Math.round(L / 10) * 10} metres down this road` };
  }
  return null;
}
function startDuel(g, c) {
  const P = ROADS[c.r],
    a = P[c.a],
    b = P[clamp(c.a + c.dir, 0, P.length - 1)],
    yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  g.dir = c.dir;
  g.r = c.r;
  g.s = c.a + c.dir;
  startRace({
    id: '_road',
    name: `Race with ${g.name}`,
    line: 1,
    rival: g,
    k: c.k,
    gates: [[a[0] + Math.cos(yaw) * 1.5, a[1] - Math.sin(yaw) * 1.5], c.q],
    face: yaw,
    len: c.L,
    gold: c.L / 11,
    silver: c.L / 9,
    bronze: c.L / 6,
  });
  if (!W.race) return;
  const e = g.H[0];
  e.x = a[0] - Math.cos(yaw) * 1.5;
  e.z = a[1] + Math.sin(yaw) * 1.5;
  e.y = groundAt(e.x, e.z);
  e.fl0 = undefined;
  e.yaw = yaw;
  e.v = 0;
  const h = W.ride.d,
    gal = 12.2 + statOf(h, 'spd') * 0.082;
  g.duel = { v: clamp(gal * (0.7 + Math.random() * 0.1), 9.6, 15), left: c.L };
  g.off = 1.5;
}
function duelStep(g, dt, yaw) {
  const e = g.H[0],
    r = W.race;
  if (!r || r.c.rival !== g) {
    g.duel = null;
    g.st = 'go';
    g.cool = 30;
    g.off = 1.7;
    return;
  }
  const q = r.c.gates[1],
    mine = Math.hypot(G.p.x - q[0], G.p.z - q[1]),
    his = Math.hypot(e.x - q[0], e.z - q[1]);
  g.gap = mine - his;
  let v = r.cd > 0 ? 0 : g.duel.v;
  /* close enough to be a race: it eases off in front and pushes from behind */ v *=
    1 + clamp(-g.gap / 260, -0.09, 0.1) + 0.05 * Math.sin(W.t * 0.7);
  rideOn(g, g.P[0], e, his < 26 ? Math.atan2(q[0] - e.x, q[1] - e.z) : yaw, v, dt);
  if (his < 6.5 && !g.duel.in) {
    g.duel.in = 1;
    endDuel(false);
  }
}
function endDuel(won) {
  const r = W.race,
    g = r.c.rival;
  W.race = null;
  UI.race(false);
  g.duel = null;
  g.st = 'halt';
  g.T = 9;
  g.cool = 0;
  g.met = 1;
  g.off = 1.7;
  const h = W.ride ? W.ride.d : activeHorse();
  ev('favour');
  const s = learn(h, 'spd', won ? 1.2 : 0.6);
  addTrust(h, won ? 4 : 2);
  give('bits', won ? 45 : 8);
  snd(won ? 'win' : 'quest');
  UI.banner(won ? `You beat ${g.name}` : `${g.name} got there first`, `${fmtT(r.t)}. ${won ? '45' : '8'} bits. Speed +${s.toFixed(1)}.`);
  UI.speak(
    g.P[0],
    '',
    won
      ? pick(['Again tomorrow. Bring that horse and an excuse.', 'I was admiring the scenery!'])
      : pick(['Good run! Really. Good run.', 'Nearly! He heard you coming.']),
  );
  save();
}

/* ---------- tents, fires, easels ---------- */
function folkItems(I) {
  for (const g of W.folk) {
    if ((g.d ?? 0) > 240) continue;
    for (const [m, x, z, r] of g.props || []) I.push({ m, x, y: groundAt(x, z), z, rot: r, sh: (g.d ?? 99) < 60, far: 4 });
    if (g.kind === 'axle' && g.need) {
      const c = g.C[0],
        s = Math.sin(c.yaw),
        k = Math.cos(c.yaw);
      I.push({ m: MESH.wedge, x: c.x + k * 1.3, y: groundAt(c.x + k * 1.3, c.z - s * 1.3), z: c.z - s * 1.3, rot: c.yaw, sh: 1 });
    }
  }
  const c = W.race && W.race.c;
  if (c && c.line) {
    const q = c.gates[1],
      a = c.gates[0];
    I.push(
      { m: lit4(q), x: q[0], y: hAt(...q), z: q[1], rot: c.end ?? (c.end = roadYaw(q)) },
      { m: MESH.gate, x: q[0], y: hAt(...q), z: q[1], rot: c.end, sh: 1 },
    );
  }
}
function roadYaw(q) {
  let b = 1e9,
    y = 0;
  for (const P of ROADS)
    for (let k = 1; k < P.length - 1; k++) {
      const d = Math.hypot(P[k][0] - q[0], P[k][1] - q[1]);
      if (d < b) {
        b = d;
        y = Math.atan2(P[k + 1][0] - P[k - 1][0], P[k + 1][1] - P[k - 1][1]);
      }
    }
  return y;
}
function folkGlow(o, n) {
  for (const g of W.folk)
    if (g.fire && (g.d ?? 99) < 200) {
      const [x, z] = g.fire,
        y = groundAt(x, z),
        k = 0.86 + 0.14 * Math.sin(W.t * 9) * Math.sin(W.t * 5.3);
      o.push(
        { x, y: y + 0.45, z, s: 0.8 * k, c: [1, 0.72, 0.34], a: 0.34 * n, l: 1, L: 1 },
        { x, y: y + 0.6, z, s: 3.2 * k, c: [1, 0.56, 0.22], a: 0.15 * n, l: 1, L: 1 },
      );
    }
}
function folkTubes(T) {
  for (const g of W.folk) {
    if ((g.d ?? 99) > 45) continue;
    const q = g.P[0];
    for (const C_ of g.C) if (C_.hit) traces(T, C_, (i) => (q.hand ? q.hand[i] : [q.x, q.y + 1, q.z]));
    const e = g.lead ? g.H[0] : null;
    if (e && e.bones && q.hand) T.push({ pts: sag(q.hand[1], HORSE.collar(e, 8), 0.22, 7), r: 0.013, c: ROPE });
    if (g.taken && g.taken.bones) {
      const h = W.ride && W.ride.bones ? HORSE.spot(W.ride, [0, 0.1, 1.07], 1) : W.pr.hand ? W.pr.hand[1] : null;
      if (h && Math.hypot(h[0] - g.taken.x, h[2] - g.taken.z) < 14)
        T.push({ pts: sag(h, HORSE.collar(g.taken, 8), 0.4, 9), r: 0.014, c: ROPE });
    }
  }
}
function buildFolk() {
  const mk = (f) => {
      const g = new Geo();
      f(g);
      return g.build();
    },
    cv = [0.93, 0.87, 0.72],
    rd = [0.72, 0.36, 0.28];
  MESH.tent = mk((g) => {
    const P = (x, y, z) => [x, y, z];
    for (let i = 0; i < 6; i++) {
      const z0 = -1.3 + (i * 2.6) / 6,
        z1 = z0 + 2.6 / 6,
        c = i % 2 ? cv : rd;
      for (const s of [-1, 1]) {
        g.quad2(P(s * 1.25, 0, z0), P(s * 1.25, 0, z1), P(0, 1.75, z1), P(0, 1.75, z0), c, 0);
      }
    }
    for (const s of [-1, 1])
      (g.tri(P(s * 1.22, 0, -1.28), P(-s * 0.02, 0, -1.28), P(0, 1.72, -1.28), shade(cv, 0.84), 0),
        g.tri(P(-s * 0.02, 0, -1.28), P(s * 1.22, 0, -1.28), P(0, 1.72, -1.28), shade(cv, 0.84), 0));
    g.quad2(P(1.22, 0, 1.3), P(0.55, 0, 1.55), P(0.06, 1.7, 1.32), P(0.02, 1.75, 1.3), cv, MAT.CLOTH);
    g.quad2(P(-1.22, 0, 1.3), P(-0.7, 0, 1.6), P(-0.06, 1.7, 1.32), P(-0.02, 1.75, 1.3), cv, MAT.CLOTH);
    for (const z of [-1.35, 1.35]) g.cyl([0, 0, z], [0, 1.95, z], 0.035, 0.03, 6, C.timber);
    g.box(0, 0.02, -0.2, 1.4, 0.1, 1.8, [0.38, 0.5, 0.62]);
    g.box(0, 0.1, -0.85, 0.9, 0.16, 0.4, [0.88, 0.82, 0.7]);
    for (const s of [-1, 1])
      for (const z of [-1.2, 1.2]) g.cyl([s * 1.25, 0.06, z], [s * 1.85, 0.0, z * 1.1], 0.012, 0.012, 4, SEA.rope, 0, false);
  });
  MESH.fire = mk((g) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      g.blob([Math.cos(a) * 0.52, 0.05, Math.sin(a) * 0.52], [0.17, 0.13, 0.15], 0, C.stone, 0, { flat: 1 });
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      g.cyl(
        [Math.cos(a) * 0.4, 0.04, Math.sin(a) * 0.4],
        [Math.cos(a + 2.6) * 0.1, 0.38, Math.sin(a + 2.6) * 0.1],
        0.055,
        0.045,
        6,
        C.bark,
      );
    }
    g.blob([0, 0.24, 0], [0.2, 0.3, 0.2], 1, [1, 0.62, 0.2], MAT.GLOW, { bump: 0.5 });
    g.blob([0.04, 0.4, 0.02], [0.11, 0.24, 0.11], 1, [1, 0.86, 0.46], MAT.GLOW, { bump: 0.5 });
    for (const s of [-1, 1]) g.cyl([s * 0.72, 0, 0], [s * 0.66, 0.95, 0], 0.03, 0.025, 5, C.timber);
    g.cyl([-0.72, 0.92, 0], [0.72, 0.92, 0], 0.02, 0.02, 5, C.timber);
    g.cyl([0, 0.92, 0], [0, 0.78, 0], 0.01, 0.01, 4, SEA.tar, 0, false);
    g.blob([0, 0.66, 0], [0.17, 0.13, 0.17], 1, [0.24, 0.24, 0.27]);
  });
  MESH.seat = mk((g) => {
    g.cyl([-0.75, 0.19, 0], [0.75, 0.19, 0], 0.19, 0.18, 9, C.bark);
    g.cyl([-0.76, 0.19, 0], [-0.75, 0.19, 0], 0.16, 0.16, 9, [0.86, 0.7, 0.48]);
    g.cyl([0.75, 0.19, 0], [0.76, 0.19, 0], 0.15, 0.15, 9, [0.86, 0.7, 0.48]);
  });
  MESH.wedge = mk((g) => {
    g.box(0, 0, 0, 0.7, 0.34, 0.5, C.stone);
    crate(g, 1.1, 0, 0.9, 0.85, 0.4);
    crate(g, 1.35, 0, -0.5, 0.8, -0.3);
    sack(g, 0.75, 0, 1.7, 0.9);
  });
  MESH.easel = mk((g) => {
    for (const s of [-1, 1]) g.cyl([s * 0.36, 0, 0.1], [s * 0.08, 1.75, -0.06], 0.022, 0.02, 5, C.timberL);
    g.cyl([0, 0, -0.62], [0, 1.6, -0.08], 0.022, 0.02, 5, C.timberL);
    g.box(0, 0.84, 0.02, 0.74, 0.05, 0.1, C.timberL);
    g.push(M4.chain(M4.t(0, 0.88, 0.0), M4.rx(-0.1)));
    g.box(0, 0, 0, 0.92, 0.66, 0.04, [0.98, 0.96, 0.9]);
    g.box(0, 0.34, 0.025, 0.84, 0.28, 0.012, [0.62, 0.8, 0.9]);
    g.box(0, 0.04, 0.025, 0.84, 0.3, 0.012, [0.56, 0.7, 0.38]);
    g.blob([0.2, 0.4, 0.03], [0.09, 0.07, 0.01], 0, [0.9, 0.52, 0.28]);
    g.blob([-0.18, 0.24, 0.03], [0.12, 0.07, 0.01], 0, [0.46, 0.3, 0.22]);
    g.pop();
    g.box(0.62, 0, 0.35, 0.44, 0.3, 0.3, C.timberL);
  });
}
