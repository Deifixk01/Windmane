'use strict';
/* game.js — state, movement, horses, taming, farming, quests, the main loop. */

let G = null; // everything that is saved
const W = {
  t: 0,
  dt: 0,
  mode: 'title',
  horses: [],
  people: [],
  statics: [],
  items: [],
  parts: [],
  push: new Float32Array(32),
  ctx: null,
  race: null,
  tame: null,
  train: null,
  hour: 9,
  region: null,
  near: {},
};
const cam = { yaw: 0.5, pitch: 0.26, d: 6.5, dd: 6.5, eye: [0, 30, 0], tgt: [0, 20, 0], fov: 1.0, idle: 9, shake: 0 };
/* the size of the picture, measured in resize() */
const SCR = { w: innerWidth, h: innerHeight, l: 0, r: 0, t: 0 };
const In = { mx: 0, my: 0, kx: 0, ky: 0, keys: {}, sprint: false };
const now = () => Date.now();
const near = (a, b, r) => Math.hypot(a.x - b[0], a.z - b[1]) < r;
const stp = (id) => (id === 'home' ? [0, 0] : STATIONS.find((s) => s.id === id).p);

/* ---------- horses as data ---------- */
let uid = 1;
const activeHorse = () => G && G.horses.find((h) => h.id === G.active);
const horseById = (id) => G.horses.find((h) => h.id === id);
function statOf(h, k) {
  return clamp(h.s[k] + ((SADDLES[h.saddle] || { b: {} }).b[k] || 0) + ((BLANKETS[h.blanket] || { b: {} }).b[k] || 0), 1, 115);
}
const capOf = (h, k) => Math.min(100, h.cap[k] + CAPUP[G.b.ring || 0]);
const hasX = (h, x) => (SADDLES[h.saddle] || {}).x === x || (BLANKETS[h.blanket] || {}).x === x;
const spursOf = (h) => 2 + Math.floor(statOf(h, 'sta') / 20) + (h.trust >= 95 ? 1 : 0);
const stars = (v) => clamp(Math.round(v / 10) / 2, 0.5, 5);
function newHorse(key, r = Math.random, o = {}) {
  const b = BREEDS[key],
    q = r() * r(),
    s = {},
    cap = {};
  for (const k in STATS) {
    const [lo, hi] = b.s[k],
      v = lerp(lo, hi, clamp(q * 0.7 + r() * 0.45, 0, 1));
    s[k] = Math.round(v);
    cap[k] = Math.round(clamp(v + 20 + r() * 22 + q * 10, 0, 100));
  }
  let pat = 0;
  for (const p in b.pats) if (!pat && r() < b.pats[p]) pat = +p;
  let ck = pick(b.coats, r);
  if (r() < 0.05) ck = pick(['silver', 'cream', 'champagne', 'white', 'grey', 'palomino'], r);
  const coat = makeCoat(ck, pat, r),
    avg = Object.values(cap).reduce((a, c) => a + c, 0) / 4;
  return {
    id: 0,
    name: '',
    breed: key,
    bn: b.n,
    coat,
    kind: key,
    size: +lerp(b.size[0], b.size[1], r()).toFixed(3),
    s,
    cap,
    trust: 10,
    wild: clamp(b.wild + (r() - 0.5) * 0.16 + coat.r * 0.05, 0.1, 1),
    trait: pick(Object.keys(TRAITS), r),
    saddle: '',
    blanket: '',
    en: 3,
    enT: 0,
    full: 30,
    rar: Math.min(3, coat.r + (avg > 68 ? 1 : 0)),
    reg: false,
    ...o,
  };
}
function legendHorse(k) {
  const l = LEGENDS[k],
    cap = {};
  for (const s in STATS) cap[s] = Math.min(100, l.s[s] + 12);
  return {
    id: 0,
    name: l.n,
    breed: 'legend',
    bn: 'Legendary',
    leg: k,
    coat: { ...l.coat },
    kind: l.kind,
    size: l.size,
    s: { ...l.s },
    cap,
    trust: 5,
    wild: l.wild,
    trait: pick(Object.keys(TRAITS)),
    saddle: '',
    blanket: '',
    en: 3,
    enT: 0,
    full: 30,
    rar: 4,
    reg: false,
  };
}
const freeName = () => {
  const u = new Set(G.horses.map((h) => h.name)),
    f = NAMES.filter((n) => !u.has(n));
  return pick(f.length ? f : NAMES);
};
function valueOf(h) {
  let t = 0;
  for (const k in STATS) t += h.s[k];
  return Math.round((t * 0.32 + h.rar * 26 + h.trust * 0.3) * (G.b.market >= 2 ? 1.25 : 1));
}
function addTrust(h, n) {
  if (h.trait === 'greedy' && addTrust.food) n *= 1.5;
  if (hasX(h, 'trust')) n *= 1.5;
  const a = trustName(h.trust);
  h.trust = clamp(h.trust + n, 0, 100);
  const b = trustName(h.trust);
  if (a !== b && n > 0) {
    UI.banner(
      `${h.name} is ${b.toLowerCase()} now`,
      {
        Curious: 'Close enough to tack up soon.',
        Friendly: 'Keeps to the road by itself and wears any tack.',
        Loyal: 'Rarely strays from your line.',
        Devoted: 'One extra spur, always.',
      }[b],
    );
    snd('trust');
  }
}
function learn(h, k, n) {
  if (h.trait === 'quick') n *= 1.3;
  const c = capOf(h, k),
    a = h.s[k];
  h.s[k] = Math.min(Math.max(a, c), a + n);
  return h.s[k] - a;
}

/* ---------- world horses ---------- */
function spawn(d, x, z, o = {}) {
  const e = {
    d,
    x,
    z,
    y: groundAt(x, z),
    yaw: Math.random() * TAU,
    slope: 0,
    lean: 0,
    v: 0,
    tv: 0,
    ph: Math.random(),
    t: Math.random() * 50,
    sd: Math.random() * 9,
    ...HORSE.still(),
    an: POSE0(),
    ai: 'idle',
    aiT: Math.random() * 5,
    vy: 0,
    air: false,
    aw: 0,
    home: [x, z],
    ...o,
  };
  look(e);
  W.horses.push(e);
  return e;
}
function look(e) {
  const d = e.d,
    foal = d.foal && d.foal.grown > now(),
    kind = foal ? 'foal' : d.kind;
  let sc = HORSE.KIND[kind].z * d.size;
  if (foal) sc *= lerp(0.62, 0.98, clamp((now() - d.foal.born) / (d.foal.grown - d.foal.born), 0, 1));
  Object.assign(e, {
    sc,
    kind,
    coat: d.coat,
    saddle: d.saddle,
    blanket: d.blanket,
    mane: foal || d.mane === 'natural' ? '' : d.mane || '',
    tail: foal || d.tail === 'natural' ? '' : d.tail || '',
    rib: d.rib,
    dyeS: d.dyeS,
    dyeB: d.dyeB,
    dirt: e.wild ? null : d.dirt,
    glo: d.glo || 0,
    look: null,
  });
}
const entOf = (id) => W.horses.find((e) => e.d.id === id && !e.wild);
function dropEnt(e) {
  const i = W.horses.indexOf(e);
  if (i >= 0) W.horses.splice(i, 1);
}

function push(e, r) {
  // keep clear of trunks, rocks and walls
  nearProps(e.x, e.z, r + 5.2, SOLID, (t, k, x, y, z, s, d) => {
    const R = PROPS[t].r * s + r;
    if (d < R && e.y < y + 2.2 * s) {
      const q = (R - d) / Math.max(d, 0.01),
        X = e.x - x,
        Z = e.z - z;
      e.x += X * q;
      e.z += Z * q;
      if (e.v > 0.4) {
        /* walk into a trunk and you slip round it */ const c = Math.cos(e.yaw),
          n = Math.sin(e.yaw),
          l = (X * c - Z * n >= 0 ? 0.7 : -0.7) * (R - d);
        e.x += c * l;
        e.z -= n * l;
      }
    }
  });
  for (const c of W.walls || []) {
    if (c.y !== undefined && e.y > c.y) continue;
    const dx = e.x - c.x,
      dz = e.z - c.z;
    if (dx * dx + dz * dz > 400) continue;
    const s = Math.sin(c.rot),
      q = Math.cos(c.rot),
      lx = dx * q - dz * s,
      lz = dx * s + dz * q,
      ox = c.w + r - Math.abs(lx),
      oz = c.d + r - Math.abs(lz);
    if (ox > 0 && oz > 0) {
      let nx = lx,
        nz = lz;
      if (ox < oz) nx = Math.sign(lx || 1) * (c.w + r);
      else nz = Math.sign(lz || 1) * (c.d + r);
      e.x = c.x + nx * q + nz * s;
      e.z = c.z - nx * s + nz * q;
    }
  }
  railing(e, r);
  yardPush(e, r);
  timberPush(e, r);
}
/* Shape one step to the ground ahead. Hills only slow you; past `lim` the climb fades out and you
   slip along the foot of the cliff instead of stopping. Banks by the water can always be climbed. */
function stride(e, yaw, dist, lim, hard) {
  let dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  const x = e.x + dx * 0.8,
    z = e.z + dz * 0.8;
  if (bridgeAt(e.x, e.z) < -50 && hAt(x, z) > 0.9) {
    const gx = slopeAt(x, z, 1, 0, 1.5),
      gz = slopeAt(x, z, 0, 1, 1.5),
      g = Math.hypot(gx, gz),
      up = gx * dx + gz * dz;
    if (up > lim) {
      const ux = gx / g,
        uz = gz / g,
        into = up / g,
        cut = into * sstep(lim, hard, up);
      dx -= ux * cut;
      dz -= uz * cut;
      const side = Math.hypot(dx, dz);
      if (cut > 0.5 && side < 0.5) {
        const s = dx * uz - dz * ux >= 0 ? 1 : -1;
        dx += uz * s * (0.5 - side);
        dz -= ux * s * (0.5 - side);
      }
    }
  }
  return [e.x + dx * dist, e.z + dz * dist];
}
/* One step of horse movement towards a heading and pace. */
function moveHorse(e, wantYaw, wantV, dt, opt = {}) {
  const d = e.d,
    str = statOf(d, 'str'),
    agi = statOf(d, 'agi'),
    fx = Math.sin(e.yaw),
    fz = Math.cos(e.yaw),
    h0 = hAt(e.x, e.z),
    wet = h0 < -1.05 * e.sc && bridgeAt(e.x, e.z) < -50;
  if (!e.air) {
    const up = slopeAt(e.x, e.z, fx, fz, 1.4),
      hill = up > 0 ? 1 - clamp(up * (1.35 - str * 0.0095) * (d.trait === 'climber' ? 0.7 : 1), 0, 0.62) : 1 + Math.min(0.08, -up * 0.2);
    wantV *= hill;
    if (e === W.ride) wantV *= footing(e) * hoofMul(d);
    if (wet) wantV = Math.min(wantV, (hasX(d, 'swim') ? 8 : d.trait === 'water' ? 6 : 3.4 + str * 0.015) * (e.gal > 0 ? 1.7 : 1));
    e.v = damp(e.v, wantV, wantV > e.v ? (e.v > 9 ? 1.5 : 2.4) : 3.2, dt);
    if (Math.abs(e.v) < 0.04 && !wantV) e.v = 0;
    const rate = (2.5 + agi * 0.02) / (1 + e.v * 0.055),
      da = clamp(angDiff(e.yaw, wantYaw), -1.6, 1.6),
      turn = clamp(da * 3.2, -rate, rate);
    e.yaw += turn * dt;
    e.lean = damp(e.lean, clamp(-turn * e.v * 0.011, -0.2, 0.2), 5, dt);
    e.bend = damp(e.bend, clamp(-turn * 0.085, -0.13, 0.13), 7, dt);
    e.turn = turn;
  }
  if (e.air) {
    e.x += Math.sin(e.yaw) * e.v * dt;
    e.z += Math.cos(e.yaw) * e.v * dt;
  } else [e.x, e.z] = stride(e, e.yaw, e.v * dt, 1.15 + str * 0.003, 2.2);
  const R = Math.hypot(e.x, e.z);
  if (R > 1500) {
    e.x *= 1500 / R;
    e.z *= 1500 / R;
  }
  push(e, 0.62 * e.sc);
  const S = e.sc,
    sx = Math.sin(e.yaw),
    cz = Math.cos(e.yaw),
    gf = groundAt(e.x + sx * 0.5 * S, e.z + cz * 0.5 * S, e.y + 1),
    gb = groundAt(e.x - sx * 0.67 * S, e.z - cz * 0.67 * S, e.y + 1),
    gr = Math.max((gf + gb) / 2, Math.max(gf, gb) - 0.5),
    fl = -1.12 * S + Math.sin(W.t * 1.6 + e.sd) * 0.05,
    floor = Math.max(gr, fl);
  /* a jump: a short gather, both hinds drive, then the flight; the landing sinks into the forelegs */
  const lift = (vy, own) => {
    e.air = true;
    e.at = 0;
    e.kf = 0;
    e.jp = 0;
    e.vy = vy;
    e.ldp = 9;
    e.gt = 0;
    if (own) {
      e.fly = e.big = 1;
      puff(e.x, e.y, e.z, 8, 0.4);
      snd('jump');
    }
  };
  if (!e.air) {
    if (e.gt > 0 && (e.gt -= dt) <= 0) {
      lift(e.jv, true);
      e.y = Math.max(e.y, floor) + e.vy * dt;
    } else {
      /* keep the feet on the hill exactly; only smooth out what is left over */
      const df = e.fl0 === undefined ? 0 : floor - e.fl0;
      e.gv = damp(e.gv || 0, Math.abs(df) < 0.7 ? df / dt : 0, 12, dt);
      if (Math.abs(df) < 0.7) e.y += df;
      const ahead = e.v * 0.3,
        crest = e.v > 9 && e.gv > -1 && !e.swim ? e.y + e.gv * 0.3 - 0.77 - groundAt(e.x + sx * ahead, e.z + cz * ahead, e.y + 1) : 0;
      if (crest > 0.45) lift(Math.max(e.gv, 0), false);
      else if (e.y - floor > 0.6 && e.v > 5) lift(0, false);
      else e.y = damp(e.y, floor, 14, dt);
    }
  } else {
    e.vy -= 17 * dt;
    e.y += e.vy * dt;
    e.at += dt;
    if (e.y <= floor && e.vy < 0) {
      const im = -e.vy;
      e.air = false;
      e.y = floor;
      if (e.at > 0.22) {
        const f = clamp(im / 13, 0.15, 1);
        e.nod = -0.1 * f;
        e.sq = Math.max(e.sq, f);
        if (e.big > 0.5) {
          e.ph = HORSE.LAND;
          e.ldp = 0;
        }
        puff(e.x, floor, e.z, Math.round(5 + f * 9), 0.5);
        snd('land', HOOFVOL);
      }
      e.vy = 0;
    }
  }
  e.fl0 = e.air ? undefined : floor;
  e.hgt = Math.max(0, e.y - floor);
  e.cr = damp(e.cr, e.gt > 0 ? 1 : 0, e.gt > 0 ? 38 : 26, dt);
  e.sq *= Math.exp(-dt * 6.5);
  e.nod *= Math.exp(-dt * 6);
  e.kf = Math.min(1, e.kf + dt / 0.18);
  if (e.air) {
    let left = 0,
      up = e.hgt;
    while (left < 2.2) {
      left += 0.06;
      const q = e.v * left,
        h = e.y + e.vy * left - 8.5 * left * left - Math.max(hAt(e.x + sx * q, e.z + cz * q), fl);
      if (h <= 0) {
        left -= (0.06 * h) / (h - up - 1e-6);
        break;
      }
      up = h;
    }
    const all = e.at + left;
    e.jp += clamp(e.at / all - e.jp, 0, dt * 4.5);
    e.big += (sstep(0.26, 0.62, all) - e.big) * Math.min(1, dt * 20);
  }
  e.ja = damp(e.ja, e.fly * e.big, 12, dt);
  e.fly = damp(e.fly, e.air ? 1 : 0, 23, dt);
  const path = e.air ? clamp((Math.atan2(e.vy, Math.max(e.v, 8)) - e.slope) * 1.6, -0.5, 0.5) * e.big : 0;
  e.bp = damp(e.bp, path, e.air ? (e.at < 0.2 ? 15 : 9) : lerp(13, 6, e.sq), dt);
  e.swim = floor === fl;
  e.slope = damp(e.slope, e.swim ? 0.05 : Math.atan((gf - gb) / (1.17 * S)), e.air ? 4 : 12, dt);
  const gw = HORSE.gaitOf(Math.abs(e.v));
  e.gg = e.gg === undefined ? gw : e.gg + clamp(gw - e.gg, -dt * 2.4, dt * 2.0);
  const gt = gaitAt(Math.abs(e.v), e.gg),
    dp = (Math.abs(e.v) / (gt.S * S)) * dt;
  if (!e.air || e.big < 0.4) e.ph = (e.ph + dp) % 1;
  e.ldp += dp;
  e.t += dt;
  if (e.near)
    for (let i = 0; i < 4; i++) {
      const f = (i < 2 ? -0.5 : 0.38) * 1.55 * S,
        l = (i % 2 ? 0.14 : -0.14) * S,
        x = e.x + sx * f + cz * l,
        z = e.z + cz * f - sx * l;
      e.foot[i] = damp(
        e.foot[i],
        e.swim ? 0 : clamp((groundAt(x, z, e.y + 1) - e.y - f * Math.tan(e.slope)) / (1.55 * S), -0.1, 0.16),
        14,
        dt,
      );
    }
}
function jumpHorse(e) {
  if (e.air || e.v < (e.swim ? 1.2 : 2.5) || e.gt > 0) return false;
  const d = e.d;
  if (e.swim) {
    e.jv = 5.2;
    e.gt = 0.085;
    e.v = Math.max(e.v, 5);
    puff(e.x, 0, e.z, 14, 0.5);
    return true;
  }
  e.jv = 5.9 + statOf(d, 'agi') * 0.026 + (d.trait === 'bold' ? 0.8 : 0);
  e.gt = 0.085;
  learn(d, 'agi', 0.06);
  return true;
}
function relax(e, dt, o = {}) {
  const A = e.an;
  for (const [k, v] of Object.entries({ graze: 0, up: 0, look: 0, ears: 0, pitch: 0, nod: 0, ...o }))
    A[k] = damp(A[k], v, k === 'pitch' ? 9 : 4, dt);
}

/* Horses that nobody is riding. */
function thinkHorse(e, dt) {
  const p = G.p,
    dx = p.x - e.x,
    dz = p.z - e.z,
    dist = Math.hypot(dx, dz),
    toP = Math.atan2(dx, dz);
  e.near = dist < 55;
  e.aiT -= dt;
  if (e.wild) {
    const ride = W.ride,
      sp = ride ? ride.v : p.v,
      noise = p.sneak ? (sp > 0.3 ? 5.2 : 3.4) : ride ? 13 + sp * 1.5 : 7 + sp * 3.8,
      facing = Math.cos(angDiff(e.yaw, toP)),
      N = noise * (0.72 + 0.28 * facing) * (0.7 + e.d.wild * 0.55) * (e.calm > 0 ? 0.45 : 1) * (1 - 0.07 * quietOf()) * hush();
    e.calm = Math.max(0, (e.calm || 0) - dt);
    if (e.ai !== 'flee') {
      e.aw = clamp(e.aw + (dist < N ? (1.15 - dist / N) * 1.5 : -0.28) * dt, 0, 1);
      if (e.aw >= 1) {
        for (const o of W.horses)
          if (o.wild && o.herd === e.herd && o.ai !== 'flee') {
            o.ai = 'flee';
            o.aiT = 3.5 + Math.random() * 3 + o.d.wild * 2;
            o.fy = Math.atan2(o.x - p.x, o.z - p.z) + (Math.random() - 0.5) * 0.7;
            o.aw = 1;
          }
        if (dist < 60) snd('neigh', 0.5);
      }
    }
    if (e.ai === 'roped') return;
    if (e.ai === 'flee' || e.aw > 0.35) {
      if (e.do) e.do = null;
      settle(e, dt * 2);
    }
    if (e.ai === 'flee') {
      e.fy = dampAng(e.fy, Math.atan2(e.x - p.x, e.z - p.z), 0.5, dt);
      let y = e.fy;
      if (hAt(e.x + Math.sin(y) * 14, e.z + Math.cos(y) * 14) < 0.3 || Math.hypot(e.x - e.home[0], e.z - e.home[1]) > 130) {
        y = Math.atan2(e.home[0] - e.x, e.home[1] - e.z);
        e.fy = dampAng(e.fy, y, 3, dt);
      }
      moveHorse(e, avoid(e, y), 11 + e.d.s.spd * 0.06, dt);
      relax(e, dt, { ears: 0.5 });
      if (e.aiT < 0) {
        e.ai = 'idle';
        e.aiT = 3;
        e.aw = 0.3;
      }
      return;
    }
    if (e.aw > 0.35) {
      relax(e, dt, { up: 1, look: clamp(angDiff(e.yaw, toP), -1, 1) });
      moveHorse(e, e.yaw, 0, dt);
      return;
    }
  }
  if (e.ai === 'come' && e.do && e.do.k !== 'shake') e.do = null;
  if ((e.do || e.ai !== 'come') && lifeOf(e, dt, dist)) return;
  if (e.ai === 'come') settle(e, dt);
  if ((e.ai === 'come' || e.ai === 'follow') && e.v > 4 && !e.air && (W.fell.length || Math.hypot(e.x, e.z) < YM)) {
    const k = e.v * 0.34 + 0.9,
      X = e.x + Math.sin(e.yaw) * k,
      Z = e.z + Math.cos(e.yaw) * k;
    if (fenced(e.x, e.z, X, Z) || barred(e.x, e.z, X, Z)) jumpHorse(e);
  }
  if (e.ai === 'come') {
    const stop = 2.6;
    if (dist > 170) {
      const a = cam.yaw + Math.PI + (Math.random() - 0.5);
      e.x = p.x + Math.sin(a) * 55;
      e.z = p.z + Math.cos(a) * 55;
      e.y = groundAt(e.x, e.z);
    }
    if (dist > stop) {
      moveHorse(e, avoid(e, toP), dist > 16 ? 12 : dist > 6 ? 5 : 2.2, dt);
      relax(e, dt, { up: 0.3 });
    } else {
      e.ai = 'stand';
      e.aiT = 14;
      moveHorse(e, e.yaw, 0, dt);
    }
    return;
  }
  if (e.ai === 'follow') {
    if (dist > 5) moveHorse(e, avoid(e, toP), dist > 22 ? 13 : dist > 10 ? Math.max(5, p.v || (W.ride ? W.ride.v : 0)) : 2.4, dt);
    else moveHorse(e, e.yaw, 0, dt);
    if (dist > 90) {
      const a = (W.ride ? W.ride.yaw : p.yaw) + Math.PI;
      e.x = p.x + Math.sin(a) * 9;
      e.z = p.z + Math.cos(a) * 9;
      e.y = groundAt(e.x, e.z);
      e.fl0 = undefined;
    }
    relax(e, dt, { up: 0.2 });
    return;
  }
  if (e.ai === 'stand') {
    moveHorse(e, e.yaw, 0, dt);
    relax(e, dt, { look: dist < 9 ? clamp(angDiff(e.yaw, toP), -0.9, 0.9) : 0, up: dist < 6 ? 0.25 : 0 });
    if (e.aiT < 0) {
      e.ai = 'idle';
      e.aiT = 2;
    }
    return;
  }
  if (e.ai === 'wander') {
    const gx = e.go[0] - e.x,
      gz = e.go[1] - e.z;
    if (Math.hypot(gx, gz) < 1.5 || e.aiT < 0) {
      e.ai = 'idle';
      e.aiT = 5 + Math.random() * 9;
    }
    moveHorse(e, avoid(e, Math.atan2(gx, gz)), 1.5, dt);
    relax(e, dt);
    return;
  }
  moveHorse(e, e.yaw, 0, dt);
  relax(e, dt, { graze: e.grz && !e.d.reg0 ? 1 : 0 });
  if (e.aiT < 0) {
    if (Math.random() < 0.5) {
      e.grz = Math.random() < 0.75;
      e.aiT = 5 + Math.random() * 9;
    } else {
      const a = Math.random() * TAU,
        r = 3 + Math.random() * (e.rad || 14),
        x = e.home[0] + Math.cos(a) * r,
        z = e.home[1] + Math.sin(a) * r;
      if (hAt(x, z) > 1.5 && !fenced(e.x, e.z, x, z)) {
        e.go = [x, z];
        e.ai = 'wander';
        e.aiT = 14;
      } else e.aiT = 1;
    }
  }
}
/* steer around trunks a few strides ahead */
function avoid(e, yaw) {
  let st = 0;
  const L = 3 + e.v * 0.75,
    fx = Math.sin(yaw),
    fz = Math.cos(yaw);
  nearProps(e.x + fx * L * 0.5, e.z + fz * L * 0.5, L * 0.6 + 3, STEER, (t, k, x, y, z, s) => {
    const dx = x - e.x,
      dz = z - e.z,
      f = dx * fx + dz * fz,
      l = dx * fz - dz * fx,
      R = PROPS[t].r * s + 1.3;
    if (f > 0 && f < L + R && Math.abs(l) < R) st -= (l >= 0 ? 1 : -1) * (1 - (Math.abs(l) / R) * 0.6) * (1.2 - f / (L + R)) * 1.15;
  });
  return yaw + clamp(st, -1.1, 1.1);
}

/* ---------- wild herds ---------- */
const LEGSPOT = LEGEND_SPOTS;
function herdLife() {
  const p = G.p,
    gen = Math.floor(G.days / 2);
  for (const h of HERDS) {
    const d = Math.hypot(h.p[0] - p.x, h.p[1] - p.z),
      live = W.horses.some((e) => e.wild && e.herd === h.id);
    if (!live && d < 235 && h.gen !== gen + ':' + G.time0) {
      h.gen = gen + ':' + G.time0;
      const r = rng(h.id * 977 + gen * 131 + 7),
        key = Object.keys(BREEDS).find((k) => BREEDS[k].reg === h.region),
        n = h.tutorial ? 4 : 3 + Math.floor(r() * 2);
      const si = W.wx.si,
        guest =
          si === 3 && ['home', 'mist', 'high', 'lake'].includes(h.region)
            ? 'frostmane'
            : si === 2 && ['gold', 'lake'].includes(h.region)
              ? 'ember'
              : si === 1 && h.region === 'home'
                ? 'runner'
                : '';
      for (let i = 0; i < n; i++) {
        const d0 = newHorse(guest && !h.tutorial && r() < 0.28 ? guest : key, r),
          a = r() * TAU,
          q = 4 + r() * 13;
        if (h.tutorial) d0.wild = Math.min(d0.wild, 0.24);
        const tag = h.id + '_' + gen + '_' + i;
        if (G.taken.includes(tag)) continue;
        const e = spawn(d0, h.p[0] + Math.cos(a) * q, h.p[1] + Math.sin(a) * q, { wild: true, herd: h.id, tag, home: h.p, rad: 20 });
        e.grz = r() < 0.7;
        if (si === 0 && i === 1 && r() < 0.7) {
          const f = newHorse(d0.breed, r);
          f.foal = { born: now() - 9e5, grown: now() + 9e9, by: '', wild: 1 };
          f.foal.born = now() - 4e9;
          const q = spawn(f, e.x + 2, e.z + 1.5, { wild: true, herd: h.id, home: h.p, rad: 14 });
          q.grz = false;
        }
      }
    } else if (live && d > 330) {
      W.horses = W.horses.filter((e) => !(e.wild && e.herd === h.id && Math.hypot(e.x - p.x, e.z - p.z) > 250));
      if (!W.horses.some((e) => e.wild && e.herd === h.id)) h.gen = null;
    } else if (!live && d > 330) h.gen = null;
  }
  const night = W.hour > 20 || W.hour < 5;
  const X = W.wx,
    when = { moon: night, mist: X.fog > 0.35, rain: X.bowT > 0 || (X.wet > 0.25 && X.rain < 0.25) };
  for (const k in LEGENDS) {
    const s = LEGSPOT[k],
      id = 'L' + k,
      e = W.horses.find((q) => q.herd === id),
      d = Math.hypot(s[0] - p.x, s[1] - p.z),
      ok = when[k] ?? true;
    if (!e && d < 260 && !G.leg.includes(k) && ok) spawn(legendHorse(k), s[0], s[1], { wild: true, herd: id, home: s, rad: 26 });
    else if (e && (d > 380 || (!ok && e !== W.ride && e.ai !== 'roped' && Math.hypot(e.x - p.x, e.z - p.z) > 60))) dropEnt(e);
  }
}

/* ---------- mounting, feeding, whistling ---------- */
function mount(e) {
  if (e.d.foal && e.wild) return;
  e.do = null;
  W.pr.lh = W.pr.rh = null;
  if (G.led === e.d.id) G.led = null;
  if (W.lasso) W.lasso = null;
  W.ride = e;
  G.p.fl0 = undefined;
  e.fl0 = undefined;
  W.act = null;
  W.busy = 0;
  G.p.sneak = false;
  W.pr.an.ride = 0;
  e.rdT = 8 + Math.random() * 8;
  e.stray = 0;
  e.win = 0;
  e.sp = spursOf(e.d);
  e.spT = 0;
  e.gal = 0;
  snd('mount');
  if (e.wild) return startTame(e);
  if (e.d.id !== G.active) setActive(e.d.id, false);
  e.ai = 'ridden';
  if (!e.d.reg) UI.tip('reg', `Ride ${e.d.name} to any stable to keep ${'them'} for good.`);
}
function dismount() {
  const e = W.ride;
  if (!e || e.air) return;
  if (cartOn(e)) return unhitch();
  if (e.do) e.do = null;
  W.lasso = null;
  const p = G.p,
    s = Math.sin(e.yaw),
    c = Math.cos(e.yaw);
  p.x = e.x + c * 1.15;
  p.z = e.z - s * 1.15;
  p.y = groundAt(p.x, p.z, e.y + 1);
  p.yaw = e.yaw;
  p.v = 0;
  p.fl0 = undefined;
  W.act = null;
  W.busy = 0;
  e.ai = 'stand';
  e.aiT = 25;
  W.ride = null;
  e.home = [e.x, e.z];
  e.rad = 7;
  if (onLand(e.x, e.z)) e.d.spot = [r2(e.x), r2(e.z)];
  W.jumpT = 0;
  snd('mount');
}
function setActive(id, place = true, at) {
  const old = entOf(G.active);
  G.active = id;
  const h = horseById(id);
  let e = entOf(id);
  if (place && h) {
    if (e) dropEnt(e);
    const q = at || [G.p.x + 3, G.p.z + 2];
    e = spawn(h, q[0], q[1], { ai: 'stand', aiT: 30, yaw: G.p.yaw || 0 });
  }
  if (old && old !== e && old !== W.ride) {
    if (old.d.reg) {
      if (cartOn(old)) {
        W.ride = null;
        unhitch();
      }
      dropEnt(old);
    }
  }
  stableYard();
  return e;
}
/* the horses you see loose around the yard */
const YARD = [
  [14, -9],
  [33, -10],
  [40, -34],
  [20, -8],
  [38, -4],
  [28, -2],
  [44, -28],
  [10, -20],
];
function stableYard() {
  const home = Math.hypot(G.p.x, G.p.z) < 420,
    busy = new Set(G.errands.map((e) => e.h));
  let i = 0;
  for (const h of G.horses) {
    if (h.id === G.led) continue;
    if (h.id === G.active || !h.reg || busy.has(h.id) || (h.foal && h.foal.born > now())) {
      const e = entOf(h.id);
      if (e && h.id !== G.active && e !== W.ride) dropEnt(e);
      continue;
    }
    const e = entOf(h.id);
    if (i++ < 7 && home) {
      if (!e) {
        const s = h.spot || YARD[i - 1];
        spawn(h, s[0], s[1], { rad: 6 });
      }
    } else if (e && e !== W.ride) dropEnt(e);
  }
}
const FOOD = { apple: [4, 25, 0], carrot: [7, 30, 1], sunroot: [15, 0, 3] };
function feedWith(h, k, e) {
  if (!G.inv[k]) return false;
  if (k !== 'sunroot' && h.full > 92) {
    UI.toast(`${h.name || 'The horse'} isn't hungry right now`);
    return false;
  }
  G.inv[k]--;
  const [t, f, s] = FOOD[k];
  addTrust.food = 1;
  addTrust(h, t * (h.trust > 70 ? 0.6 : 1));
  addTrust.food = 0;
  h.full = Math.min(100, h.full + f);
  if (k === 'sunroot') h.en = Math.min(3, h.en + 1);
  if (e) {
    e.sp = Math.min(spursOf(h), (e.sp || 0) + s);
    e.chewT = 1.7;
    hearts(e.x + Math.sin(e.yaw) * 0.8, e.y + 1.7 * e.sc, e.z + Math.cos(e.yaw) * 0.8, k === 'sunroot' ? 7 : 4);
  }
  snd('munch');
  ev('feed');
  UI.dirty = 1;
  return true;
}
let feedCd = 0;
function feed() {
  if (feedCd > 0 || W.mode !== 'play') return;
  const p = G.p,
    k = G.inv.apple ? 'apple' : G.inv.carrot ? 'carrot' : G.inv.sunroot ? 'sunroot' : null;
  if (!k) return UI.toast('No apples or carrots. Try the apple trees.');
  let e = W.ride;
  if (!e) {
    let b = 7;
    for (const o of W.horses) {
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d < b) {
        b = d;
        e = o;
      }
    }
  }
  if (!e) return UI.toast('Stand near a horse to feed it');
  feedCd = 1.3;
  if (e.wild) {
    G.inv[k]--;
    e.aw = Math.max(0, e.aw - 0.7);
    e.calm = 7;
    e.lure = (e.lure || 0) + 1;
    W.pr.an.reach = 1;
    hearts(e.x, e.y + 1.8 * e.sc, e.z, 2);
    snd('munch');
    UI.toast('It takes the treat. Its ears soften.');
    UI.dirty = 1;
    return;
  }
  if (k !== 'sunroot' && e.d.full > 92) {
    /* a full horse turns its nose up */ feedCd = 0.9;
    UI.toast(`${e.d.name || 'The horse'} is full. Try again later.`);
    snd('snort', 0.8);
    if (e !== W.ride && !e.do && e.v < 0.3) e.do = { k: 'shake', t: 0, T: 0.7, q: 1 };
    return;
  }
  if (!W.ride) {
    W.reachT = 0.7;
    G.p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
  }
  feedWith(e.d, k, e);
}
const careHorse = () => {
  if (W.ride || W.mode !== 'play') return null;
  const p = G.p;
  let b = 3.3,
    r = null;
  for (const e of W.horses)
    if (!e.wild && e.d.id > 0 && !(e.d.foal && e.d.foal.grown > now()) && !e.harn) {
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < b) {
        b = d;
        r = e;
      }
    }
  return r && !(r.do && ['play', 'roll', 'spook'].includes(r.do.k)) ? r : null;
};
function whistle() {
  if (W.ride) return lassoBtn();
  const cr = careHorse();
  if (cr) return startCare(cr);
  if (W.ride || W.mode !== 'play') return;
  W.armT = 0.9;
  snd('whistle');
  const h = activeHorse();
  if (!h) return;
  let e = entOf(h.id);
  const d = e ? Math.hypot(e.x - G.p.x, e.z - G.p.z) : 999;
  if (!h.reg && d > 90) return UI.toast(`${h.name} is too far off to hear you`);
  if (!e) {
    const a = cam.yaw + Math.PI;
    e = spawn(h, G.p.x + Math.sin(a) * 50, G.p.z + Math.cos(a) * 50);
  }
  e.do = null;
  e.ai = 'come';
}

/* ---------- taming ---------- */
function startTame(e) {
  W.mode = 'tame';
  const w = e.d.wild;
  W.tame = {
    e,
    x: 0,
    vx: 0,
    calm: Math.min(30, (e.lure || 0) * 10),
    grip: 100,
    max: 100 + G.grip * 14,
    kick: 0.8,
    cd: 0,
    zone: 0.44 - w * 0.1,
    w,
    t: 0,
    dir: 1,
  };
  W.tame.grip = W.tame.max;
  e.aw = 0;
  UI.tame(true);
  snd('neigh', 1);
}
function tameStep(dt) {
  const T = W.tame,
    e = T.e,
    w = T.w;
  T.t += dt;
  T.cd -= dt;
  T.kick -= dt;
  if (T.kick < 0) {
    T.dir = Math.random() < 0.5 ? -1 : 1;
    T.vx += T.dir * (0.8 + w * 0.62) * (0.75 + Math.random() * 0.5);
    T.kick = 1.35 - w * 0.35 + Math.random() * 0.55;
    T.buck = 1;
    cam.shake = 0.25;
    if (Math.random() < 0.3) snd('neigh', 0.4);
    puff(e.x, e.y, e.z, 7, 0.5);
  }
  T.buck = Math.max(0, (T.buck || 0) - dt * 1.5);
  T.vx += (T.x * (0.35 + w * 0.55) + stick()[0] * (4.4 + G.grip * 0.12)) * dt;
  T.vx *= Math.exp(-2.7 * dt);
  T.x = clamp(T.x + T.vx * dt, -1, 1);
  if (Math.abs(T.x) >= 1) T.vx *= -0.2;
  const inz = Math.abs(T.x) < T.zone;
  T.calm = clamp(T.calm + (inz ? 3.4 - w * 1.4 : -2.2) * dt, 0, 100);
  T.grip -= (inz ? 1.5 + w * 2 : 5.5 + w * 4.5) * dt;
  T.in = inz;
  const s = Math.sin(T.t * 7.5);
  e.yaw += (T.dir * T.buck * 2.2 + Math.sin(T.t * 0.9) * 0.5) * dt;
  const k = 1 - T.calm / 130;
  moveHorse(e, e.yaw, 3.4 * k, dt);
  e.an.pitch = damp(e.an.pitch, (s > 0 ? 0.42 : -0.4) * k * (0.45 + T.buck * 0.75), 13, dt);
  e.an.ears = 1 - T.calm / 100;
  e.an.up = damp(e.an.up, 0.5, 4, dt);
  e.an.look = Math.sin(T.t * 3) * 0.3 * k;
  W.pr.an.lean = damp(W.pr.an.lean, -e.an.pitch * 0.6, 9, dt);
  W.pr.an.roll = damp(W.pr.an.roll, -T.x * 0.5, 8, dt);
  if (T.calm >= 100) return tamed(e);
  if (T.grip <= 0) return thrown(e);
}
function soothe() {
  const T = W.tame;
  if (!T || T.cd > 0) return;
  T.cd = 0.3;
  if (T.in) {
    T.calm = Math.min(100, T.calm + 4.4 - T.w * 2);
    snd('soothe');
    hearts(T.e.x, T.e.y + 2 * T.e.sc, T.e.z, 1);
    UI.pulse(true);
  } else {
    T.grip -= 3;
    UI.pulse(false);
  }
}
function thrown(e) {
  W.mode = 'play';
  W.tame = null;
  UI.tame(false);
  const p = G.p;
  W.ride = null;
  p.x = e.x + 1.6;
  p.z = e.z;
  p.y = groundAt(p.x, p.z);
  p.vy = 4;
  p.airb = true;
  e.ai = 'flee';
  e.aiT = 6;
  e.fy = e.yaw;
  e.aw = 1;
  e.lure = 0;
  cam.shake = 0.6;
  snd('fail');
  UI.toast('Thrown! Offer treats first, or find lucky horseshoes for a better grip.');
}
function tamed(e) {
  W.mode = 'play';
  W.tame = null;
  UI.tame(false);
  const d = e.d;
  const prev = G.horses.find((h) => !h.reg);
  if (prev) {
    const o = entOf(prev.id);
    if (o) {
      o.wild = true;
      o.herd = 'x';
      o.ai = 'flee';
      o.fy = 0;
      o.aiT = 9;
    }
    if (G.led === prev.id) G.led = null;
    G.horses = G.horses.filter((h) => h !== prev);
    UI.toast(`${prev.name} slipped back to the wild`);
  }
  d.id = G.nid++;
  if (!d.name) d.name = freeName();
  d.trust = d.leg ? 8 : Math.round(22 - d.wild * 12);
  G.horses.push(d);
  if (e.tag) G.taken.push(e.tag);
  G.taken = G.taken.slice(-90);
  if (d.leg) {
    G.leg.push(d.leg);
    ev('legend');
  }
  e.wild = false;
  e.herd = null;
  e.sp = spursOf(d);
  e.rdT = 6;
  G.tamed++;
  noteBook(d, 3);
  ev('tame');
  const old = entOf(G.active);
  if (old && old !== e && old.d.reg) dropEnt(old);
  G.active = d.id;
  e.ai = 'ridden';
  snd('win');
  hearts(e.x, e.y + 2, e.z, 12);
  UI.banner(`You tamed ${d.name}`, `${RARITY[d.rar]} ${d.coat.n.toLowerCase()} ${d.leg ? '' : d.bn}. Ride to a stable to register.`);
  save();
}

/* ---------- riding ---------- */
function stick() {
  let x = In.mx + In.kx,
    y = In.my + In.ky;
  const m = Math.hypot(x, y);
  if (m > 1) {
    x /= m;
    y /= m;
  }
  return [x, y, Math.min(1, m)];
}
function camDir(x, y) {
  const s = Math.sin(cam.yaw),
    c = Math.cos(cam.yaw);
  return Math.atan2(s * y - c * x, c * y + s * x);
}
function rideStep(dt) {
  if (W.act) actStep(dt);
  if (W.ride.do) {
    const e = W.ride,
      q = e.do,
      p = G.p,
      A = W.pr.an;
    if (q.k !== 'trick' || (stick()[2] > 0.5 && q.t > 0.5)) {
      e.do = null;
    } else {
      q.t += dt;
      settle(e, dt, 'lie bow pia nuz');
      e.near = true;
      if (!DOERS.trick(e, q, dt, 0)) e.do = null;
      p.x = e.x;
      p.z = e.z;
      p.y = e.y;
      p.v = 0;
      p.yaw = e.yaw;
      A.ride = 1;
      A.lean = damp(A.lean, q.n === 'rear' ? 0.42 : q.n === 'bow' ? -0.22 : 0, 6, dt);
      A.roll = damp(A.roll, 0, 6, dt);
      A.look = damp(A.look, 0, 5, dt);
      return;
    }
  }
  settle(W.ride, dt);
  const e = W.ride,
    d = e.d,
    [sx, sy, m] = stick(),
    p = G.p,
    spd = statOf(d, 'spd');
  let wy = m > 0.12 ? camDir(sx, sy) : e.yaw,
    tv = m < 0.12 ? 0 : m < 0.5 ? 2.1 : m < 0.82 ? 5 : 8.5 + spd * 0.018;
  if (W.race && W.race.cd > 0) tv = 0;
  const hx = cartOn(e);
  if (hx) {
    tv = Math.min(tv, cartMax(e));
    const fx = Math.sin(e.yaw),
      fz = Math.cos(e.yaw),
      q = 2.6 + e.v * 0.5;
    if (hAt(e.x + fx * q, e.z + fz * q) < -0.75 && bridgeAt(e.x + fx * q, e.z + fz * q) < -50) {
      tv = 0;
      e.v = Math.min(e.v, 2);
      e.gal = 0;
      UI.tip('float' + G.days, 'The wagon would float away. Look for a bridge.');
    }
  }
  if (e.sip) tv *= m < 0.3 ? 0 : 1;
  if (e.gal > 0) {
    e.gal -= dt;
    tv = hx ? Math.min(cartMax(e) + 1.6, 12) : Math.max(tv, 12.2 + spd * 0.082);
    learn(d, 'spd', dt * 0.01);
    if (m < 0.12) {
      wy = e.yaw;
    }
  } else {
    e.spT += dt * (d.trait === 'owl' && (W.hour > 20 || W.hour < 5) ? 1.7 : 1) * careMul(d) * (1 + 0.08 * windOf());
    if (e.spT > 3.6 && e.sp < spursOf(d)) {
      e.sp++;
      e.spT = 0;
    }
  }
  /* a horse that does not trust you yet asks questions */
  e.rdT -= dt * (e.v > 3 ? 1 : 0);
  if (e.rdT < 0 && !e.stray && d.trust < 78 && !W.race) {
    if (Math.random() < (1 - d.trust / 84) * (d.trait === 'steady' ? 0.4 : 1)) {
      e.stray = 1.5 + Math.random() * 1.4 + d.wild;
      e.sdir = Math.random() < 0.5 ? -1 : 1;
    }
    e.rdT = 7 + Math.random() * 9;
  }
  if (e.stray > 0) {
    e.stray -= dt;
    wy += e.sdir * 0.95;
    tv *= 0.8;
    if (e.stray <= 0) {
      e.stray = 0;
      e.win = 3;
    }
  } else if (e.win > 0) e.win -= dt;
  if (m > 0.12 || e.gal > 0) {
    wy = avoid(e, wy);
    if (d.trust >= 45 && Math.abs(sx) < 0.3 && sy >= 0 && !W.race) {
      const r = roadPull(e);
      if (r !== null) wy = e.yaw + clamp(angDiff(e.yaw, wy) * 0.35 + r, -0.6, 0.6);
    }
  }
  e.near = true;
  moveHorse(e, wy, tv, dt);
  const up = Math.max(0, Math.tan(e.slope));
  if (up > 0.12 && e.v > 3) learn(d, 'str', dt * 0.014);
  if (e.v > 7) learn(d, 'sta', dt * 0.003);
  relax(e, dt, {
    ears: e.stray ? 0.6 : 0,
    up: e.stray ? 1 : e.v < 0.3 ? 0.35 : 0,
    look: clamp((e.turn || 0) * 0.22, -0.4, 0.4) + (e.stray ? e.sdir * 0.3 : 0),
    nod: e.nodT > 0 ? Math.sin(W.t * 14) * 0.12 : e.chewT > 0 ? Math.sin(W.t * 12) * 0.035 : 0,
    graze: e.sip && e.v < 0.4 ? 0.8 : 0,
  });
  if (e.nodT > 0) e.nodT -= dt;
  if (e.chewT > 0) e.chewT -= dt;
  const mv = e.v * dt;
  G.dist += mv;
  W.rideM = (W.rideM || 0) + mv;
  if (W.rideM > 5) {
    ev('ride', Math.round(W.rideM));
    addTrust(d, W.rideM * 0.0022);
    W.rideM = 0;
  }
  hoofs(e);
  p.x = e.x;
  p.z = e.z;
  p.y = e.y;
  p.v = e.v;
  p.yaw = e.yaw;
  const A = W.pr.an;
  A.ride = damp(A.ride, 1, 12, dt);
  A.lean = damp(A.lean, clamp(e.v * 0.024, 0, 0.46) + (e.air ? 0.22 : 0), 5, dt);
  A.roll = damp(A.roll, 0, 6, dt);
  A.rein = clamp(e.turn || 0, -1, 1);
  A.look = damp(A.look, clamp((e.turn || 0) * 0.3, -0.6, 0.6), 5, dt);
  A.sneak = A.stoop = A.jump = 0;
}
function roadPull(e) {
  if (ROADD[tAt(e.x, e.z)] > 26 || STATIONS.some((s) => Math.hypot(s.p[0] - e.x, s.p[1] - e.z) < 24)) return null;
  /* and never into a station tent */ let b = 1e9,
    r,
    k;
  for (const P of ROADS)
    for (let i = 0; i < P.length; i++) {
      const d = (P[i][0] - e.x) ** 2 + (P[i][1] - e.z) ** 2;
      if (d < b) {
        b = d;
        r = P;
        k = i;
      }
    }
  if (b > 400) return null;
  const s =
      Math.cos(
        angDiff(
          e.yaw,
          Math.atan2(
            r[Math.min(k + 1, r.length - 1)][0] - r[Math.max(k - 1, 0)][0],
            r[Math.min(k + 1, r.length - 1)][1] - r[Math.max(k - 1, 0)][1],
          ),
        ),
      ) > 0
        ? 1
        : -1,
    t = r[clamp(k + s * 2, 0, r.length - 1)],
    a = angDiff(e.yaw, Math.atan2(t[0] - e.x, t[1] - e.z));
  return Math.abs(a) > 1 ? null : a;
}
function spur() {
  if (W.mode === 'tame') return soothe();
  if (W.mode !== 'play') return;
  const e = W.ride;
  if (e && e.do) return;
  if (!e) {
    In.sprint = !In.sprint;
    UI.dirty = 1;
    return;
  }
  if (W.race && W.race.cd > 0) return;
  if (e.sp <= 0) {
    e.nodT = 0.7;
    if (e.d.trust < 60) addTrust(e.d, -0.4);
    snd('refuse');
    return;
  }
  e.sp--;
  e.spT = 0;
  e.gal = Math.min(e.gal, 0.6) + 2.9;
  e.v = Math.max(e.v, Math.min(e.v + 2.6, 12));
  learn(e.d, 'sta', 0.05);
  snd('spur');
  puff(e.x, e.y, e.z, 9, 0.6);
  ev('spur');
  cam.shake = 0.12;
}
function soothRide() {
  const e = W.ride;
  if (!e || (e.sc0 || 0) > W.t) return;
  e.sc0 = W.t + 0.9;
  W.patT = 0.6;
  snd('soothe');
  if (e.stray > 0) {
    e.stray = Math.min(e.stray, 0.25);
    addTrust(e.d, 1);
    hearts(e.x, e.y + 2, e.z, 1);
  } else if (e.win > 0) {
    e.win = 0;
    addTrust(e.d, 3);
    hearts(e.x, e.y + 2, e.z, 5);
    UI.toast(`${e.d.name} settles. +3 trust`);
  } else {
    addTrust(e.d, 0.1);
    hearts(e.x, e.y + 2, e.z, 1);
  }
}
function jump() {
  if (W.mode !== 'play') return;
  if (W.ride) {
    if (cartOn(W.ride)) return UI.toast('Not with a wagon behind you');
    if (W.ride.do) return;
    return void jumpHorse(W.ride);
  }
  const p = G.p;
  if (!p.airb) {
    p.vy = 6.2;
    p.airb = true;
    p.sneak = false;
    snd('jump');
  }
}
function sneak() {
  if (W.mode !== 'play') return;
  if (W.ride) return dismount();
  G.p.sneak = !G.p.sneak;
  In.sprint = false;
  UI.dirty = 1;
}

/* ---------- on foot ---------- */
function footStep(dt) {
  const p = G.p,
    [sx, sy, m] = stick(),
    A = W.pr.an,
    deep = hAt(p.x, p.z) < -1.15 && bridgeAt(p.x, p.z) < -50;
  let v = m < 0.12 ? 0 : p.sneak ? 1.7 * Math.max(0.5, m) : lerp(1.6, 4.7, sstep(0.15, 0.85, m));
  if (In.sprint && m > 0.6 && !p.sneak && p.st > 0 && !deep) {
    v = 6.9;
    p.st = Math.max(0, p.st - dt * 13);
    if (!p.st) {
      In.sprint = false;
      UI.dirty = 1;
    }
  } else p.st = Math.min(100, p.st + dt * 20);
  if (deep) v *= 0.55;
  if (W.busy) v = m > 0.5 && W.act && W.act.st && !W.act.on ? ((W.act = null), (W.busy = 0), v) : actStep(dt) || 0;
  if (m > 0.12 && v) p.yaw = dampAng(p.yaw, camDir(sx, sy), 11, dt);
  p.v = damp(p.v || 0, v, 10, dt);
  if (p.v < 0.03) p.v = 0;
  if (p.v)
    [p.x, p.z] = stride(p, p.yaw, p.v * dt * (1 - clamp(slopeAt(p.x, p.z, Math.sin(p.yaw), Math.cos(p.yaw)) * 0.32, 0, 0.5)), 1.5, 2.6);
  const R = Math.hypot(p.x, p.z);
  if (R > 1500) {
    p.x *= 1500 / R;
    p.z *= 1500 / R;
  }
  push(p, 0.34);
  const fl = Math.max(groundAt(p.x, p.z, p.y + 0.8), -1.28);
  if (p.airb) {
    p.vy -= 16 * dt;
    p.y += p.vy * dt;
    if (p.y <= fl && p.vy < 0) {
      p.y = fl;
      p.airb = false;
      p.vy = 0;
    }
  } else {
    const df = p.fl0 === undefined ? 0 : fl - p.fl0;
    if (Math.abs(df) < 0.5) p.y += df;
    if (p.y - fl > 0.5) {
      p.airb = true;
      p.vy = 0;
    } else p.y = damp(p.y, fl, 16, dt);
  }
  p.fl0 = p.airb ? undefined : fl;
  const r = W.pr;
  const step = p.v > 0.1 ? (p.v / lerp(1.35, 2.9, clamp(p.v / 6.5, 0, 1))) * dt : 0,
    o = r.ph;
  r.ph = (r.ph + step) % 1;
  if (p.v > 1 && !p.airb && ((o < 0.25 && r.ph >= 0.25) || (o < 0.75 && r.ph >= 0.75))) {
    const k = p.y < 0.1 ? wade(p.x, p.z) : 0,
      v = p.sneak ? 0.25 : 0.6;
    if (k < 0.97) snd('step', v * (1 - 0.8 * k));
    if (k > 0.03) snd('splash', v * k);
  }
  A.ride = damp(A.ride, 0, 12, dt);
  A.sneak = damp(A.sneak, p.sneak ? 1 : 0, 8, dt);
  A.lean = damp(A.lean, 0, 8, dt);
  A.roll = damp(A.roll, 0, 8, dt);
  A.jump = damp(A.jump, p.airb ? 1 : 0, 10, dt);
  A.look = damp(A.look, 0, 5, dt);
  A.rein = 0;
}
/* What the hands are doing. per: seconds a stroke, n: strokes, at: when in the stroke it lands, tool: what is held */
const ACTS = {
  axe: { per: 0.74, n: 3, at: 0.62, tool: 'axe', s: 'chop' },
  log: { per: 0.78, n: 2, tool: 'axe', at: 0.62, s: 'chop' },
  pick: { per: 0.8, n: 2, at: 0.62, tool: 'pick', s: 'clink' },
  sickle: { per: 0.5, n: 2, at: 0.6, tool: 'sickle', s: 'swish' },
  pluck: { per: 0.8, n: 1, at: 0.46, s: 'pick' },
  apple: { per: 0.62, n: 2, at: 0.46, s: 'pick' },
  sow: { per: 0.66, n: 1, at: 0.5, s: 'dig' },
  pull: { per: 0.85, n: 1, at: 0.48, s: 'pick' },
  open: { per: 0.8, n: 1, at: 0.55, s: 'mount' },
};
/* o: {at: [x, z, how far to stand], stand: the very spot to stand on, n: strokes, h: how high above your feet the axe lands, hit: called on every stroke} */
function busy(kind, fn, o = {}) {
  const a = ACTS[kind];
  W.act = { ...a, k: kind, n: o.n || a.n, h: o.h, t: 0, i: 0, fn, hit: o.hit, to: o.at, st: o.stand };
  W.busy = 1;
  if (o.at && !W.ride) G.p.yaw = Math.atan2(o.at[0] - G.p.x, o.at[1] - G.p.z);
}
/* returns how fast to walk, while the spot to stand on is still a few steps off. Pushing the stick calls it off */
function actStep(dt) {
  const a = W.act;
  if (!a) {
    W.busy = 0;
    return;
  }
  const p = G.p;
  if (a.st && !a.on) {
    const dx = a.st[0] - p.x,
      dz = a.st[1] - p.z,
      d = Math.hypot(dx, dz);
    a.w = (a.w || 0) + dt;
    if (d > 0.28 && a.w < 1.8) {
      p.yaw = dampAng(p.yaw, Math.atan2(dx, dz), 18, dt);
      return clamp(d * 5, 1.8, 4.4);
    }
    a.on = 1;
  }
  a.t += dt;
  if (a.st) {
    p.x = damp(p.x, a.st[0], 9, dt);
    p.z = damp(p.z, a.st[1], 9, dt);
    p.yaw = dampAng(p.yaw, Math.atan2(a.to[0] - p.x, a.to[1] - p.z), 14, dt);
  } else if (a.to && !W.ride) {
    const dx = p.x - a.to[0],
      dz = p.z - a.to[1],
      d = Math.hypot(dx, dz) || 1,
      q = damp(d, a.to[2], 11, dt) / d;
    p.x = a.to[0] + dx * q;
    p.z = a.to[1] + dz * q;
  }
  while (a.i < a.n && a.t >= (a.i + a.at) * a.per) {
    a.i++;
    snd(a.s, 0.9);
    if (a.tool && a.tool !== 'sickle') cam.shake = 0.06;
    if (a.hit) a.hit(a.i);
    if (a.i === a.n && a.fn) {
      const f = a.fn;
      a.fn = null;
      f();
    }
  }
  if (a.t >= a.n * a.per) {
    W.act = null;
    W.busy = 0;
  }
}

/* ---------- gathering ---------- */
function give(k, n = 1, quiet) {
  if (k === 'bits') G.bits += n;
  else G.inv[k] = (G.inv[k] || 0) + n;
  if (!quiet) UI.gain(k, n);
  ev('got:' + k, n);
  UI.dirty = 1;
}
const cutSet = new Map();
/* secs: when it comes back at the latest, if you stay about. See regrow in timber.js */
function harvest(t, k, secs) {
  const o = k * 8 + 4;
  cutSet.set(t * 1e5 + k, { t, k, at: W.t + secs, s: PROPS[t].d[o] });
  PROPS[t].d[o] = 0;
}
const hauls = () => {
  if (W.cart && Math.hypot(W.cart.x - G.p.x, W.cart.z - G.p.z) < 48) return 3;
  const h = activeHorse();
  return h &&
    SADDLES[h.saddle] &&
    SADDLES[h.saddle].x === 'haul' &&
    entOf(h.id) &&
    Math.hypot(entOf(h.id).x - G.p.x, entOf(h.id).z - G.p.z) < 40
    ? 2
    : 1;
};
/* a struck tree shivers */
function shiver(t, k) {
  const P = PROPS[t].d,
    o = k * 8;
  if (!W.shk || W.shk.o !== o || W.shk.P !== P) W.shk = { P, o, x: P[o], z: P[o + 2], t: 0 };
  W.shk.t = 0.34;
}
function shiverStep(dt) {
  const q = W.shk;
  if (!q) return;
  q.t -= dt;
  const a = Math.max(0, q.t) * 0.16;
  q.P[q.o] = q.x + Math.sin(q.t * 62) * a;
  q.P[q.o + 2] = q.z + Math.cos(q.t * 55) * a;
  if (q.t <= 0) {
    q.P[q.o] = q.x;
    q.P[q.o + 2] = q.z;
    W.shk = null;
  }
}
function gather(t, k, x, y, z) {
  const P = PROPS[t],
    s = P.d[k * 8 + 4],
    rot = P.d[k * 8 + 3],
    face = () => [x + (G.p.x - x) * 0.25, z + (G.p.z - z) * 0.25];
  if (P.wood) return chop(t, k, x, y, z);
  if (t === PT.FRUIT)
    return busy(
      'apple',
      () => {
        give('apple', 3);
        harvest(t, k, 420);
        leaves(x, y + 3, z, [0.9, 0.3, 0.2], 5);
      },
      {
        at: [x, z, 0.36 * s + 0.98],
        hit: () => {
          shiver(PT.APPLE, k);
          leaves(x, y + 3, z, C.leaf, 3);
        },
      },
    );
  if (t === PT.FLAX)
    return busy(
      'sickle',
      () => {
        give('fibre', 2 + (Math.random() < 0.4));
        harvest(t, k, 600);
        leaves(x, y + 0.5, z, [0.8, 0.74, 0.42], 6);
      },
      { at: [x, z, 0.74], hit: () => leaves(x, y + 0.3, z, [0.62, 0.68, 0.32], 4) },
    );
  if (t === PT.FLOWER)
    return busy(
      'pluck',
      () => {
        give(DYES[P.sub[k]], 1 + (Math.random() < 0.5));
        harvest(t, k, 600);
        leaves(x, y + 0.4, z, DYE_RGB[P.sub[k]], 6);
      },
      { at: [x, z, 0.5] },
    );
  if (t === PT.LOG)
    return busy(
      'log',
      () => {
        give('wood', 4 * hauls());
        harvest(t, k, 700);
        snd('crack');
        snd('rails', 0.4);
        leaves(x, y + 0.5, z, C.bark, 8);
        tumble(
          [-0.9, -0.3, 0.3, 0.9].map((d) => [x + Math.cos(rot) * d * s, y + 0.3, z - Math.sin(rot) * d * s]),
          0.24 * s,
          rot,
          C.bark,
        );
      },
      {
        at: [x, z, 0.98],
        hit: () => {
          const f = face();
          leaves(f[0], y + 0.5, f[1], [0.88, 0.72, 0.5], 6);
        },
      },
    );
  if (t === PT.ROCK)
    return busy(
      'pick',
      () => {
        const n = 2 + (Math.random() < 0.5);
        lumps(x, y - 0.1, z, 0.45 * s, n, [P.d[k * 8 + 5], P.d[k * 8 + 6], P.d[k * 8 + 7]]);
        give('stone', n * hauls());
        harvest(t, k, 700);
        snd('crack');
        leaves(x, y + 0.4, z, C.stone, 9);
      },
      {
        at: [x, z, 0.7 * s + 0.48],
        hit: () => {
          const f = face();
          sparks(f[0], y + 0.45, f[1]);
          leaves(f[0], y + 0.4, f[1], C.stone, 4);
        },
      },
    );
  if (t === PT.ORE)
    return busy(
      'pick',
      () => {
        lumps(x, y, z, 0.7 * s, 3, [0.98, 0.7, 0.42]);
        give('iron', (1 + (Math.random() < 0.5)) * hauls());
        give('stone', 1);
        harvest(t, k, 900);
        snd('crack');
        leaves(x, y + 0.6, z, [0.9, 0.7, 0.4], 10);
      },
      {
        n: 3,
        at: [x, z, 0.95 * s + 0.74],
        hit: () => {
          const f = face();
          sparks(f[0], y + 0.6, f[1]);
          leaves(f[0], y + 0.5, f[1], [0.93, 0.72, 0.42], 4);
        },
      },
    );
}
const plotPos = (i) => {
  const t = G.b.field,
    c = [0, 4, 6, 8][t],
    q = Math.floor(i / 4),
    j = i % 4,
    [x, z] = BUILD.field.pos;
  return [x - (c - 1) * 1.1 + q * 2.2, z - 3.15 + j * 2.1];
};
const growT = () => [0, 150, 110, 80][G.b.field] * 1000;
const plotStage = (f) => (!f ? -1 : clamp(Math.floor(((now() - f.t) / growT()) * 3), 0, 3));
const orchPos = (i) => {
  const [x, z] = BUILD.orchard.pos,
    t = G.b.orchard;
  return [x + [-6, -2, 2, 6][i % 4], z + (t > 1 ? (i < 4 ? -4.4 : 4.4) : 0)];
};

/* ---------- what the action button does ---------- */
function frontOf(id) {
  const b = BUILD[id],
    o = {
      cottage: 5,
      stable: 5.5,
      workshop: 4.4,
      field: 0,
      ring: 16.4,
      orchard: b.pos ? (G.b.orchard > 1 ? 10 : 6) : 6,
      foaling: 4.6,
      market: 3.2,
      lodge: 4.4,
    }[id],
    q = G.b[id] ? o : 3.6;
  return id === 'field' && G.b.field
    ? [b.pos[0] - 2 * 0, b.pos[1] + 6.6]
    : [b.pos[0] + Math.sin(b.rot) * q, b.pos[1] + Math.cos(b.rot) * q];
}
function findCtx() {
  const p = G.p,
    e = W.ride,
    list = [],
    add = (d, label, fn, x, y, z, o = {}) => list.push({ d, label, fn, x, y, z, ...o }),
    D = (x, z) => Math.hypot(x - p.x, z - p.z);
  for (const n of W.people)
    if (n.npc) {
      const d = D(n.x, n.z);
      if (d < (e ? 6 : 3.4)) add(d * 0.5, talkLabel(n.npc), () => talk(n), n.x, n.y + 2, n.z);
    }
  if (!W.race) {
    folkCtx(add);
    troveCtx(add);
    portCtx(add);
    const b = baleNear();
    if (b) add(0.2, 'Heave on', () => heave(b), b[0], hAt(b[0], b[1]) + 1.6, b[1]);
  }
  if (!e && D(...WELL) < 2.7 && !G.bucket) add(D(...WELL) * 0.6, 'Draw water', drawWater, WELL[0], HOME_Y + 1.6, WELL[1]);
  if (!e && G.bucket && D(...TROUGH) < 3.2) add(0.1, 'Pour', pourWater, TROUGH[0], HOME_Y + 1.2, TROUGH[1]);
  const ct = W.cart;
  if (ct && !ct.hit) {
    const q = [ct.x + Math.sin(ct.yaw) * 2.4, ct.z + Math.cos(ct.yaw) * 2.4],
      d = Math.min(D(...q), D(ct.x, ct.z));
    if (d < (e ? 5 : 2.8)) add(d * 0.7 + 0.3, 'Hitch', hitch, q[0], ct.y + 1.5, q[1]);
  }
  if (D(...BOARD.pos) < 3.6) add(D(...BOARD.pos), 'Errands', () => UI.open('errands'), BOARD.pos[0], HOME_Y + 2.8, BOARD.pos[1]);
  if (Math.hypot(p.x, p.z) < 120)
    for (const id in BUILD) {
      const f = frontOf(id),
        d = D(...f);
      if (d < (e ? 5.5 : 3.6)) {
        const lv = G.b[id];
        add(
          d + 0.6,
          lv
            ? {
                cottage: 'Homestead',
                stable: 'Stable',
                workshop: 'Craft',
                field: 'Field',
                ring: 'Train',
                orchard: 'Orchard',
                foaling: 'Foals',
                market: 'Trade',
                lodge: 'Collect',
              }[id]
            : 'Build',
          () => openBuilding(id),
          f[0],
          HOME_Y + 2.2,
          f[1],
        );
      }
    }
  if (G.b.field && D(...BUILD.field.pos) < 14 && !e) {
    let b = 1.5,
      bi = -1;
    for (let i = 0; i < PLOTN[G.b.field]; i++) {
      const q = plotPos(i),
        d = D(...q);
      if (d < b) {
        b = d;
        bi = i;
      }
    }
    if (bi >= 0) {
      const f = G.field[bi],
        s = plotStage(f),
        q = plotPos(bi);
      if (!f) add(b * 0.4, G.inv.seed ? 'Plant' : 'No seeds', () => plant(bi), q[0], HOME_Y + 0.7, q[1]);
      else if (s === 3) add(b * 0.4, 'Harvest', () => reap(bi), q[0], HOME_Y + 0.9, q[1]);
    }
  }
  if (G.b.orchard && D(...BUILD.orchard.pos) < 14)
    for (let i = 0; i < ORCHN[G.b.orchard]; i++)
      if ((G.orch[i] || 0) < now()) {
        const q = orchPos(i),
          d = D(...q);
        if (d < 3)
          add(
            d * 0.5,
            'Pick',
            () =>
              busy(
                'apple',
                () => {
                  give('apple', 3);
                  G.orch[i] = now() + 240000;
                },
                { at: [q[0], q[1], 1.3], hit: () => leaves(q[0], HOME_Y + 2.7, q[1], C.leaf, 3) },
              ),
            q[0],
            HOME_Y + 2.6,
            q[1],
          );
      }
  for (const c of CHESTS) if (!G.chests.includes(c.id) && D(c.x, c.z) < 3) add(0.2, 'Open', () => openChest(c), c.x, c.y + 1.3, c.z);
  for (const c of COURSES) {
    const g = c.gates[0];
    if (!W.race && D(...g) < 9)
      add(1, e ? 'Race' : 'Ride to race', () => (e ? startRace(c) : UI.toast('Come back on horseback')), g[0], hAt(...g) + 3.6, g[1]);
  }
  if (!e)
    for (const h of W.horses) {
      const d = D(h.x, h.z);
      if (d > 4.5) continue;
      const m = d - 0.5 * h.sc;
      if (h.pip && h.ai !== 'follow') {
        if (m < 2.6)
          add(
            0.1,
            'Reassure',
            () => {
              h.ai = 'follow';
              hearts(h.x, h.y + 2, h.z, 6);
              snd('soothe');
              UI.toast('Pip will follow you now');
            },
            h.x,
            h.y + 2,
            h.z,
          );
      } else if (h.wild) {
        if (m < 2.3 && h.ai !== 'flee' && !h.d.foal) add(0.05, 'Leap on', () => mount(h), h.x, h.y + 1.9 * h.sc, h.z, { hot: 1 });
      } else if (!h.pip && m < 2.2) {
        if (h.d.foal && h.d.foal.grown > now())
          add(
            m,
            'Pat',
            () => {
              h.nodT = 1;
              hearts(h.x, h.y + 1, h.z, 3);
              addTrust(h.d, 0.3);
              snd('soothe');
            },
            h.x,
            h.y + 1.3,
            h.z,
          );
        else add(m * 0.5, 'Mount', () => mount(h), h.x, h.y + 1.9 * h.sc, h.z);
      }
    }
  if (!e && !W.race) trunkCtx(add);
  if (!W.race)
    nearProps(p.x, p.z, e ? 3.8 : 3.4, e ? [PT.FRUIT, PT.FLAX, PT.FLOWER] : GATHER, (t, k, x, y, z, s, d) => {
      if (e && e.v > 4) return;
      const P = PROPS[t],
        m = d - P.r * s;
      if (m > (t === PT.FRUIT ? 2.8 : 2)) return;
      add(
        m + (P.wood ? 1.6 : 0.8),
        t === PT.FRUIT || t === PT.FLOWER || t === PT.FLAX ? 'Pick' : P.wood || t === PT.LOG ? 'Chop' : 'Break',
        () => gather(t, k, x, y, z),
        x,
        y + (t === PT.FRUIT ? 2.6 : P.wood ? 1.6 : 0.9),
        z,
      );
    });
  list.sort((a, b) => a.d - b.d);
  return list[0] || null;
}
function act() {
  if (UI.talking) return UI.next();
  if (W.mode === 'tame') return soothe();
  if (W.mode === 'train') return trainTap();
  if (W.mode === 'care') return careTap();
  if (W.mode !== 'play' || W.busy) return;
  const c = W.ctx,
    e = W.ride;
  if (W.lasso) return lassoBtn();
  if (e && (e.stray > 0 || e.win > 0)) return soothRide();
  if (c) return c.fn();
  if (e) return soothRide();
  if (G.p.v > 0.5) return;
}
function plant(i) {
  if (!G.inv.seed) return UI.toast('You need carrot seeds. Traders sell them.');
  busy(
    'sow',
    () => {
      G.inv.seed--;
      G.field[i] = { t: now(), g: Math.random() < [0, 0.05, 0.09, 0.16][G.b.field] ? 1 : 0 };
      ev('plant');
      puff(plotPos(i)[0], HOME_Y, plotPos(i)[1], 4, 0.3, C.soil);
    },
    { at: [...plotPos(i), 0.55] },
  );
}
function reap(i) {
  const f = G.field[i];
  busy(
    'pull',
    () => {
      G.field[i] = null;
      puff(plotPos(i)[0], HOME_Y, plotPos(i)[1], 4, 0.25, C.soil);
      if (f.g) {
        give('sunroot', 1);
        UI.toast('A sunroot! Horses remember who brought them one.');
      } else give('carrot', 1 + (Math.random() < 0.55));
      if (Math.random() < 0.75) give('seed', 1, true);
      ev('harvest');
    },
    { at: [...plotPos(i), 0.52] },
  );
}
function openBuilding(id) {
  if (!G.b[id]) return UI.open('home', id);
  ({
    cottage: () => UI.open('home'),
    stable: () => UI.open('horses'),
    workshop: () => UI.open('craft'),
    field: () => UI.open('home', 'field'),
    ring: () => UI.open('train'),
    orchard: () => UI.open('home', 'orchard'),
    foaling: () => UI.open('foals'),
    market: () => UI.open('trade', 'home'),
    lodge: collectLodge,
  })[id]();
}
function lodgeStock() {
  if (!G.b.lodge) return {};
  const t = G.b.lodge,
    n = Math.min(24, (now() - G.lodge) / (t > 2 ? 30000 : 60000)),
    f = Math.floor,
    r = { wood: f(n), stone: f(n * 0.8) };
  if (t > 1) {
    r.fibre = f(n * 0.5);
    r.leather = f(n * 0.16);
  }
  if (t > 2) r.iron = f(n * 0.25);
  return r;
}
function collectLodge() {
  const s = lodgeStock(),
    k = Object.keys(s).filter((x) => s[x] > 0);
  if (!k.length) return UI.toast('The gatherers are still out. Come back in a minute.');
  k.forEach((x) => give(x, s[x]));
  G.lodge = now();
  snd('coin');
  save();
}
function learnRecipe(code) {
  const [t, k0] = code.split(':'),
    k = k0.replace('+', ''),
    L = t === 'saddle' ? G.rs : G.rb;
  if (L.includes(k)) {
    give('leather', 4);
    give('bits', 40);
    return;
  }
  L.push(k);
  const o = (t === 'saddle' ? SADDLES : BLANKETS)[k];
  UI.banner(`Pattern found: ${o.n}`, 'Craft it at your tack workshop.');
  snd('win');
}
function openChest(c) {
  busy(
    'open',
    () => {
      G.chests.push(c.id);
      G.marks = G.marks.filter((m) => m[0] !== 'chests' || m[1] !== c.id);
      snd('win');
      puff(c.x, c.y + 0.5, c.z, 14, 0.5, [1, 0.85, 0.45]);
      learnRecipe(CHEST_LOOT[c.id]);
      give('leather', 3);
      give('bits', 25 + Math.floor(Math.random() * 20));
      ev('chest');
      ev('chest:' + c.id);
      save();
    },
    { at: [c.x, c.z, 0.85] },
  );
}

/* ---------- building and crafting ---------- */
const canPay = (c) => Object.entries(c || {}).every(([k, n]) => (k === 'bits' ? G.bits : G.inv[k] || 0) >= n);
const pay = (c) => {
  for (const [k, n] of Object.entries(c)) k === 'bits' ? (G.bits -= n) : (G.inv[k] -= n);
};
function buildUp(id) {
  const t = (G.b[id] || 0) + 1,
    q = BUILD[id].t[t];
  if (!q || !canPay(q.cost) || (q.home || 1) > G.b.cottage) return false;
  pay(q.cost);
  G.b[id] = t;
  if (id === 'field') G.field.length = PLOTN[t];
  if (id === 'lodge' && t === 1) G.lodge = now();
  layout();
  makeWay(id);
  const [x, z] = BUILD[id].pos;
  for (let i = 0; i < 5; i++) puff(x + (Math.random() - 0.5) * 8, HOME_Y + 1, z + (Math.random() - 0.5) * 6, 9, 1.2, [0.96, 0.9, 0.75]);
  snd('build');
  UI.banner(t > 1 ? `${BUILD[id].n}, level ${t}` : `${BUILD[id].n} built`, q.d);
  ev('build');
  checkQuests();
  save();
  return true;
}
function craft(t, k) {
  const o = (t === 'saddle' ? SADDLES : BLANKETS)[k];
  if (!canPay(o.cost) || G.b.workshop < o.need) return false;
  pay(o.cost);
  G.own[t[0] + ':' + k] = (G.own[t[0] + ':' + k] || 0) + 1;
  snd('build');
  UI.banner(o.n, 'Finished. Put it on a horse from the stable.');
  ev('craft');
  ev('craft:' + t);
  save();
  return true;
}
const usedTack = (t, k) => G.horses.filter((h) => h[t] === k).length;
const freeTack = (t, k) => (G.own[t[0] + ':' + k] || 0) - usedTack(t, k);
function wear(h, t, k) {
  if (k && freeTack(t, k) < 1 && h[t] !== k) return;
  if (h[t] !== k) delete h[t === 'saddle' ? 'dyeS' : 'dyeB'];
  h[t] = k;
  const e = entOf(h.id);
  if (e) look(e);
  snd('mount');
  checkQuests();
  save();
}

/* ---------- races ---------- */
function startRace(c) {
  if (cartOn(W.ride)) return UI.toast('Leave the wagon behind first');
  W.lasso = null;
  if (W.ride.do) W.ride.do = null;
  const e = W.ride,
    g = c.gates[0],
    n = c.gates[1];
  e.x = g[0];
  e.z = g[1];
  e.y = groundAt(...g);
  e.fl0 = undefined;
  e.yaw = c.face ?? Math.atan2(n[0] - g[0], n[1] - g[1]);
  e.v = 0;
  e.sp = spursOf(e.d);
  cam.yaw = e.yaw;
  W.fx = null;
  UI.tip('race', 'Follow the blue arrows from gate to gate. Spur as often as you can: the dots fill up again.');
  W.race = { c, i: 1, t: 0, cd: 3.2 };
  raceLine();
  UI.race(true);
  snd('beep');
}
function raceStep(dt) {
  const r = W.race;
  lineStep();
  if (r.cd > 0) {
    const a = Math.ceil(r.cd);
    r.cd -= dt;
    if (Math.ceil(r.cd) !== a) snd(r.cd > 0 ? 'beep' : 'go');
    if (r.cd <= 0) {
      UI.flash('Go!');
      UI.aim();
    } else UI.flash(String(Math.ceil(r.cd)));
    return;
  }
  r.t += dt;
  if (!W.ride) return endRace(false);
  const n = r.c.gates.length,
    g = r.c.gates[r.i % n];
  if (Math.hypot(G.p.x - g[0], G.p.z - g[1]) < (r.c.line ? 7 : 5.2)) {
    if (r.c.line) {
      snd('gate');
      return endDuel(true);
    }
    r.i++;
    snd('gate');
    puff(g[0], G.p.y + 1, g[1], 12, 0.4, [1, 0.85, 0.4]);
    if (r.i > n) return endRace(true);
    raceLine();
    UI.aim();
  }
  if (r.t > r.c.bronze * 2.2) endRace(false);
}
/* ---------- the way to the next gate ---------- */
/* A line of arrows from the horse to the next gate, and a little way on toward the one after, so that you see the turn coming. It bends round trees and rocks.
   It is laid when a gate is passed, and again when the rider strays from it. In a race down a road it follows the road */
function raceLine() {
  const r = W.race,
    e = W.ride;
  if (!r || !e) return;
  const g = r.c.gates,
    n = g.length,
    A = [e.x, e.z],
    B = g[r.i % n],
    P = [],
    len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    dir = (a, b) => {
      const l = len(a, b);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    };
  /* a smooth curve from a, setting off along u, to b, arriving along v */
  const curve = (a, u, b, v) => {
      const N = Math.max(2, Math.ceil(len(a, b) / 2));
      for (let i = P.length ? 1 : 0; i <= N; i++) {
        const t = i / N,
          q = t * t,
          c = q * t,
          h = [2 * c - 3 * q + 1, c - 2 * q + t, 3 * q - 2 * c, c - q];
        P.push([0, 1].map((k) => a[k] * h[0] + u[k] * h[1] + b[k] * h[2] + v[k] * h[3]));
      }
    },
    times = (v, k) => [v[0] * k, v[1] * k];
  let gate;
  if (r.c.line) {
    const R_ = ROADS[r.c.rival.r],
      d = r.c.rival.dir,
      end = r.c.k;
    let k = 0,
      b = 1e9;
    for (let i = 0; i < R_.length; i++) {
      const l = len(A, R_[i]);
      if (l < b) {
        b = l;
        k = i;
      }
    }
    const L = [A];
    for (let i = k + d; (end - i) * d > 0; i += d) if (L.length > 1 || len(A, R_[i]) > 7) L.push(R_[i]);
    L.push(B);
    for (let i = 0; i + 1 < L.length; i++)
      curve(
        L[i],
        times(i ? dir(L[i - 1], L[i + 1]) : [Math.sin(e.yaw), Math.cos(e.yaw)], len(L[i], L[i + 1])),
        L[i + 1],
        times(dir(L[i], L[Math.min(i + 2, L.length - 1)]), len(L[i], L[i + 1])),
      );
    gate = P.length - 1;
  } else {
    const C_ = r.i < n ? g[(r.i + 1) % n] : null,
      L = len(A, B),
      u = dir(A, B),
      w = C_ ? dir(B, C_) : u,
      m = [u[0] + w[0] * 0.55, u[1] + w[1] * 0.55],
      T = times(m, 1 / (Math.hypot(...m) || 1)),
      a = r.cd > 0 ? Math.atan2(u[0], u[1]) : e.yaw;
    curve(A, times([Math.sin(a), Math.cos(a)], Math.min(L * 0.9, 22)), B, times(T, L * 0.8));
    gate = P.length - 1;
    if (C_) curve(B, times(T, 13), [B[0] + (T[0] + w[0]) * 8, B[1] + (T[1] + w[1]) * 8], times(w, 13));
    const O = new Map();
    for (let i = 0; i < P.length; i += 4)
      nearProps(P[i][0], P[i][1], 10, SOLID, (t, k, x, y, z, s) => O.set(t * 1e6 + k, [x, z, PROPS[t].r * s + 1.9]));
    for (let j = 0; j < 14; j++)
      for (let i = 2; i < P.length - 1; i++) {
        if (i === gate) continue;
        const p = P[i],
          a = P[i - 1],
          b = P[i + 1],
          [tx, tz] = dir(a, b);
        for (const [x, z, m] of O.values()) {
          const dx = p[0] - x,
            dz = p[1] - z,
            d = Math.hypot(dx, dz);
          if (d < m) {
            const k = (dx * tz - dz * tx >= 0 ? 1 : -1) * (m - d) * 0.9;
            p[0] += tz * k;
            p[1] -= tx * k;
          }
        }
        p[0] += ((a[0] + b[0]) / 2 - p[0]) * 0.3;
        p[1] += ((a[1] + b[1]) / 2 - p[1]) * 0.3;
      }
  }
  const S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(P[i - 1], P[i]));
  r.line = { P, S, gate, t: W.t, at: 0 };
}
function lineStep() {
  const r = W.race,
    L = r.line,
    e = W.ride;
  if (!L || !e) return;
  let b = 1e9,
    k = L.at;
  for (let i = L.at; i < Math.min(L.P.length, L.at + 12); i++) {
    const d = Math.hypot(L.P[i][0] - e.x, L.P[i][1] - e.z);
    if (d < b) {
      b = d;
      k = i;
    }
  }
  L.at = k;
  if (b > 8 && W.t - L.t > 0.8) raceLine();
}
/* what lights the way: a column of light over the gate, and the arrows of the line, running on ahead */
const snowy = (q) => coverAt(q[0], q[1]) > 0.3,
  lit4 = (q) => (snowy(q) ? MESH.gateOnSnow : MESH.gateOn);
function raceItems(I) {
  const r = W.race,
    L = r.line,
    g = r.c.gates[r.i % r.c.gates.length],
    y = hAt(...g),
    sn = snowy(g);
  W.cols = [[g[0], y + 3.9, g[1], 36, 0.85, sn]];
  if (!L) return;
  const s0 = L.S[L.at],
    end = L.S[L.S.length - 1];
  let i = L.at;
  for (let s = Math.ceil((s0 + 5) / 4.5) * 4.5; s < Math.min(end, s0 + 62); s += 4.5) {
    while (i < L.S.length - 2 && L.S[i + 1] < s) i++;
    const a = L.P[i],
      b = L.P[i + 1],
      t = clamp((s - L.S[i]) / (L.S[i + 1] - L.S[i] || 1), 0, 1),
      x = lerp(a[0], b[0], t),
      z = lerp(a[1], b[1], t),
      f = s - s0,
      k =
        sstep(4, 8, f) *
        (1 - 0.7 * sstep(48, 62, f)) *
        clamp((W.t - L.t) * 7 - f / 16 + 0.4, 0, 1) *
        (s > L.S[L.gate] + 1 ? 0.7 : 1) *
        (1 + 0.3 * Math.max(0, Math.sin(f * 0.34 - W.t * 9)));
    if (k > 0.03)
      I.push({ m: sn ? MESH.chevSnow : MESH.chev, x, y: groundAt(x, z) + 1.0, z, rot: Math.atan2(b[0] - a[0], b[1] - a[1]), s: k });
  }
}
function endRace(ok) {
  const r = W.race,
    c = r.c,
    h = W.ride ? W.ride.d : activeHorse();
  W.race = null;
  UI.race(false);
  if (!ok) return UI.toast('Race called off');
  const m = r.t <= c.gold ? 3 : r.t <= c.silver ? 2 : r.t <= c.bronze ? 1 : 0,
    old = G.race[c.id] || { m: 0, t: 1e9 },
    better = m > old.m;
  G.race[c.id] = { m: Math.max(m, old.m), t: Math.min(r.t, old.t) };
  const g1 = learn(h, 'spd', 1 + m * 0.7),
    g2 = learn(h, 'agi', 1 + m * 0.7);
  addTrust(h, 2 + m);
  give('bits', [5, 15, 30, 55][m] + (better ? [0, 20, 40, 90][m] : 0));
  if (better && m === 3) give('sunroot', 2);
  if (m >= 2) {
    ev('medal2');
    ev('medal2:' + c.id);
  }
  snd(m ? 'win' : 'fail');
  UI.banner(
    m ? ['', 'Bronze', 'Silver', 'Gold'][m] + ` on the ${c.name}` : `${c.name} finished`,
    `${fmtT(r.t)}. ${m < 3 ? 'Next medal at ' + fmtT([c.bronze, c.silver, c.gold][m]) + '. ' : ''}Speed +${g1.toFixed(1)}, Agility +${g2.toFixed(1)}`,
  );
  save();
}
const fmtT = (t) => (t > 1e8 ? '' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.${Math.floor((t * 10) % 10)}`);

/* ---------- training ring ---------- */
function energy(h) {
  while (h.en < 3 && h.enT && now() - h.enT > 180000) {
    h.en++;
    h.enT += 180000;
  }
  if (h.en >= 3) h.enT = 0;
  return h.en;
}
function startTrain(h, k) {
  if (energy(h) < 1) return UI.toast(`${h.name} is tired. Rest, or a sunroot, will help.`);
  h.en--;
  if (!h.enT) h.enT = now();
  if (W.ride) dismount();
  let e = entOf(h.id);
  if (!e) e = spawn(h, 0, 0);
  const [cx, cz] = BUILD.ring.pos;
  e.do = null;
  if (cartOn(e)) unhitch();
  e.ai = 'train';
  e.v = 0;
  G.p.x = cx;
  G.p.z = cz;
  G.p.y = HOME_Y + 0.05;
  G.p.sneak = false;
  UI.close();
  const o = { spd: [1.35, 0.15, 9], sta: [0.85, 0.15, 10], str: [1.0, 0.105, 7], agi: [1.15, 0.13, 9], trust: [0.7, 0.17, 7] }[k];
  W.train = { h, e, k, a: 0, x: 0, d: 1, sp: o[0], w: o[1], n: o[2], i: 0, sc: 0, b: 0.7, seen: false, lead: 1.2 };
  W.mode = 'train';
  UI.train(true);
}
function trainStep(dt) {
  if (W.train.trick) return teachStep(dt);
  const T = W.train,
    e = T.e,
    [cx, cz] = BUILD.ring.pos,
    R = 8.6,
    v = { spd: 12.5, sta: 7, str: 3, agi: 8.5, trust: 1.9 }[T.k] * (1 + T.sc * 0.02);
  T.a += (v / R) * dt;
  const x = cx + Math.sin(T.a) * R,
    z = cz + Math.cos(T.a) * R;
  e.x = x;
  e.z = z;
  e.yaw = T.a + Math.PI / 2;
  e.y = HOME_Y + 0.06;
  e.v = v;
  e.slope = 0;
  e.lean = -v * 0.01;
  const g = gaitAt(v);
  e.ph = (e.ph + (v / (g.S * e.sc)) * dt) % 1;
  e.t += dt;
  e.bend = -0.1;
  e.foot.fill(0);
  relax(e, dt, { look: 0.15 });
  G.p.yaw = Math.atan2(x - cx, z - cz);
  G.p.v = 0;
  Object.assign(W.pr.an, { reach: 0.55, ride: 0, lean: 0, roll: 0, jump: 0, sneak: 0, stoop: 0, rein: 0, look: 0 });
  hoofs(e);
  if (T.lead > 0) {
    T.lead -= dt;
    return;
  }
  T.x += T.d * T.sp * dt;
  if (T.x > 1 || T.x < 0) {
    T.x = clamp(T.x, 0, 1);
    T.d *= -1;
    if (T.k === 'agi') T.sp *= 1.02;
    if (T.pass++ > 0) trainHit(0);
    T.pass = T.pass || 1;
  }
}
function trainTap() {
  const T = W.train;
  if (!T || T.lead > 0) return;
  const q = Math.abs(T.x - T.b);
  trainHit(q < T.w * 0.38 ? 2 : q < T.w ? 1 : 0);
}
function trainHit(s) {
  const T = W.train;
  T.sc += s;
  T.i++;
  T.pass = 0;
  if (s) T.pose = 1;
  UI.trainHit(s);
  snd(s === 2 ? 'gate' : s ? 'soothe' : 'refuse');
  if (s) hearts(T.e.x, T.e.y + 2, T.e.z, s);
  let b;
  do b = 0.12 + Math.random() * 0.76;
  while (Math.abs(b - T.b) < 0.22);
  T.b = b;
  if (T.i >= T.n) endTrain();
}
function endTrain() {
  if (W.train.trick) return endTeach();
  const T = W.train,
    h = T.h,
    q = T.sc / (T.n * 2);
  W.train = null;
  W.mode = 'play';
  UI.train(false);
  T.e.ai = 'stand';
  T.e.aiT = 10;
  W.pr.an.reach = 0;
  let msg;
  addTrust(h, T.k === 'trust' ? 3 + q * 6 : 1 + q * 2);
  if (T.k === 'trust') msg = `Trust is now ${Math.round(h.trust)}`;
  else {
    const c = capOf(h, T.k),
      room = clamp((c - h.s[T.k]) / 30, 0.12, 1),
      g = learn(h, T.k, (1.2 + q * 4.6) * [0, 1, 1.35, 1.7][G.b.ring] * lerp(0.55, 1, room));
    msg = g > 0.05 ? `${STATS[T.k]} +${g.toFixed(1)}, now ${Math.round(h.s[T.k])} of ${c}` : `${STATS[T.k]} is at its limit for this horse`;
  }
  UI.banner(q > 0.85 ? 'A perfect session' : q > 0.55 ? 'Good work' : 'A start', msg);
  snd(q > 0.5 ? 'win' : 'quest');
  ev('train');
  G.p.z += 2;
  save();
}

/* ---------- errands, breeding, trade ---------- */
function refreshOffers() {
  while (G.offers.length < 3) {
    const o = ERRANDS.map((e, i) => i).filter((i) => !G.offers.includes(i) && !G.errands.some((e) => e.i === i));
    const easy = o.filter((i) => ERRANDS[i].q < 45);
    G.offers.push(pick(G.b.cottage < 2 && easy.length ? easy : o));
  }
}
function errandOdds(h, i) {
  const E = ERRANDS[i];
  return clamp(0.55 + (statOf(h, E.s) - E.q) * 0.018 + h.trust * 0.0025, 0.1, 1);
}
function sendErrand(h, i) {
  if (h.id === G.active || G.errands.length >= G.b.cottage + 1) return;
  G.errands.push({ i, h: h.id, end: now() + ERRANDS[i].m * 60000, ok: Math.random() < errandOdds(h, i) });
  G.offers = G.offers.filter((x) => x !== i);
  refreshOffers();
  stableYard();
  snd('mount');
  save();
}
function claimErrand(e) {
  const E = ERRANDS[e.i],
    h = horseById(e.h);
  G.errands = G.errands.filter((x) => x !== e);
  if (h) {
    learn(h, E.s, e.ok ? 1.4 : 0.6);
    addTrust(h, 2);
  }
  for (const k in E.r) give(k, Math.max(1, Math.round(E.r[k] * (e.ok ? 1 : 0.4) * (h && h.trait === 'homebody' ? 1.25 : 1))));
  UI.toast(e.ok ? `${h ? h.name : 'Your horse'} is back. ${E.n} went well.` : `${h ? h.name : 'Your horse'} is back with less than hoped.`);
  snd('coin');
  stableYard();
  ev('errand');
  save();
}
const stalls = () => STALLS[G.b.stable],
  regd = () => G.horses.filter((h) => h.reg).length;
function breed(a, b) {
  if (regd() >= stalls()) return UI.toast('No empty stall for a foal');
  const r = Math.random,
    c = {},
    s = {};
  for (const k in STATS) {
    c[k] = Math.round(clamp((a.cap[k] + b.cap[k]) / 2 + r() * 14 - 4, 10, 100));
    s[k] = Math.round(c[k] * 0.5);
  }
  const g = r() < 0.5 ? a : b,
    o = g === a ? b : a;
  let coat;
  if ((a.leg || b.leg || a.coat.pat > 5 || b.coat.pat > 5) && r() < 0.3) {
    const L = [a, b].find((h) => h.leg || h.coat.pat > 5);
    coat = {
      ...L.coat,
      a:
        '#' +
        mix3(hex(L.coat.a), hex((L === a ? b : a).coat.a), 0.3)
          .map((v) =>
            Math.round(v * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
      seed: r() * 50,
      n: L.coat.n + ' blood',
      sock: [0, 0, 0, 0],
    };
  } else {
    const kk = (h) => (COATS[h.coat.key] ? h.coat.key : pick(Object.keys(COATS))),
      key = r() < 0.1 ? pick(['silver', 'cream', 'champagne', 'white', 'palomino', 'grey']) : kk(g),
      pat = r() < 0.06 ? pick([1, 2, 5]) : r() < 0.55 ? g.coat.ov || 0 : o.coat.ov || 0;
    coat = makeCoat(key, pat);
  }
  const T = G.b.foaling >= 2 ? 0.5 : 1,
    born = now() + 240000 * T,
    avg = Object.values(c).reduce((x, y) => x + y) / 4,
    f = {
      id: G.nid++,
      name: freeName(),
      breed: g.breed === 'legend' ? o.breed : g.breed,
      kind: r() < 0.5 ? a.kind : b.kind,
      bn: a.breed === b.breed ? a.bn : 'Crossbred',
      coat,
      size: +((a.size + b.size) / 2 + (r() - 0.5) * 0.05).toFixed(3),
      s,
      cap: c,
      trust: 40,
      wild: 0.1,
      trait: r() < 0.5 ? a.trait : b.trait,
      saddle: '',
      blanket: '',
      en: 3,
      enT: 0,
      full: 60,
      rar: Math.min(3, coat.r + (avg > 68 ? 1 : 0)),
      reg: true,
      foal: { born, grown: born + 300000 * T, by: a.name + ' and ' + b.name },
    };
  if (coat.r > 3) f.rar = 4;
  G.horses.push(f);
  ev('breed');
  snd('trust');
  UI.toast(`A foal is due in ${Math.round((240 * T) / 60)} minutes`);
  save();
  return f;
}
function foalLife() {
  for (const h of G.horses)
    if (h.foal) {
      if (h.foal.born < now() && !h.foal.seen) {
        h.foal.seen = 1;
        UI.banner('A foal is born', `${h.coat.n} foal of ${h.foal.by}. Meet ${h.name} in the yard.`);
        snd('win');
        stableYard();
      }
      if (h.foal.grown < now()) {
        delete h.foal;
        UI.banner(`${h.name} is grown`, 'Ready to ride and train.');
        const e = entOf(h.id);
        if (e) look(e);
        save();
      } else {
        const e = entOf(h.id);
        if (e) look(e);
      }
    }
}
function register(h) {
  if (regd() >= stalls()) return false;
  h.reg = true;
  if (G.led === h.id) {
    G.led = null;
    const e = entOf(h.id);
    if (e) {
      e.ai = 'idle';
      e.home = [e.x, e.z];
      e.rad = 8;
    }
  }
  ev('stabled');
  snd('win');
  UI.banner(`${h.name} has a stall`, `${regd()} of ${stalls()} stalls filled.`);
  save();
  return true;
}
function adopt(h) {
  give('bits', valueOf(h));
  if (G.led === h.id) G.led = null;
  const e = entOf(h.id);
  if (e && cartOn(e)) unhitch();
  if (e) {
    if (W.ride === e) dismount();
    dropEnt(e);
  }
  G.horses = G.horses.filter((x) => x !== h);
  if (G.active === h.id) {
    const n = G.horses.find((x) => x.reg && !x.foal);
    G.active = n ? n.id : null;
    if (n) setActive(n.id, true);
  }
  snd('coin');
  save();
}
const atStable = () => {
  const p = G.p;
  if (near(p, [0, 0], 95)) return 'home';
  const s = STATIONS.find((s) => near(p, s.p, s.R || 42));
  return s && G.st.includes(s.id) ? s.id : null;
};
function travel(id) {
  if (W.race || W.mode !== 'play') return;
  if (G.haul && W.cart && W.cart.hit)
    return UI.toast(G.haul.k === 'seat' ? `${G.haul.n} would like to see the road` : 'Not with a load on. This one has to be driven.');
  const p = stp(id),
    e = W.ride || entOf(G.active);
  UI.fade(() => {
    W.horses = W.horses.filter((x) => !x.wild || Math.hypot(x.x - p[0], x.z - p[1]) < 300);
    const x = p[0] + (id === 'home' ? 3 : id === 'port' ? 0 : -4),
      z = p[1] + (id === 'home' ? 8 : id === 'port' ? 0 : 10);
    G.p.x = x;
    G.p.z = z;
    G.p.y = groundAt(x, z);
    G.p.fl0 = undefined;
    if (e) {
      e.fl0 = undefined;
      e.x = x + (W.ride ? 0 : 2.5);
      e.z = z;
      e.y = G.p.y;
      e.v = 0;
      if (!W.ride) {
        e.ai = 'stand';
        e.aiT = 20;
      }
    }
    cam.yaw = Math.PI;
    G.p.yaw = Math.PI;
    if (e) {
      e.yaw = Math.PI;
      e.do = null;
    }
    if (e && cartOn(e)) placeCart(e);
    const ld = ledEnt();
    if (ld) {
      ld.x = x + 4;
      ld.z = z + 3;
      ld.y = groundAt(ld.x, ld.z);
      ld.fl0 = undefined;
    }
    W.prints.length = 0;
    W.wx.hard = 1;
    stableYard();
    W.fx = null;
    save();
  });
}
function sleep(h) {
  UI.fade(() => {
    if (W.hour > h) G.days++;
    W.hour = G.hour = h;
    W.t += 300;
    G.wx.left = 0;
    W.wx.hard = 1;
    for (const x of G.horses) x.full = Math.max(0, x.full - 40);
    save();
  });
}

/* ---------- particles ---------- */
const part = (x, y, z, vx, vy, vz, s, c, l, a = 1, g = 0) => {
  if (W.parts.length < 650) W.parts.push({ x, y, z, vx, vy, vz, s, c, l, L: l, a, g });
};
const R1 = () => Math.random() - 0.5;
function puff(x, y, z, n, s, c) {
  const q = hAt(x, z) < -0.2 && y < 0.4 ? [0.9, 0.97, 1] : c || groundTint(x, z);
  for (let i = 0; i < n; i++)
    part(
      x + R1() * 0.8,
      Math.max(y, 0) + 0.1,
      z + R1() * 0.8,
      R1() * 2.2,
      0.6 + Math.random() * 1.6,
      R1() * 2.2,
      s * (0.35 + Math.random() * 0.6),
      q,
      0.5 + Math.random() * 0.6,
      0.55,
      1.2,
    );
}
const groundTint = (x, z) => {
  if (snowHere(x, z) > 0.4) return [0.94, 0.97, 1];
  if (W.wx.wet > 0.55) return [0.5, 0.42, 0.33];
  const o = tAt(x, z) * 4;
  return [(GROUND[o] / 255) * 0.6 + 0.36, (GROUND[o + 1] / 255) * 0.6 + 0.34, (GROUND[o + 2] / 255) * 0.6 + 0.3];
};
function hearts(x, y, z, n) {
  for (let i = 0; i < n; i++)
    part(
      x + R1() * 0.9,
      y + R1() * 0.4,
      z + R1() * 0.9,
      R1() * 0.4,
      0.7 + Math.random() * 0.7,
      R1() * 0.4,
      0.07 + Math.random() * 0.05,
      i % 2 ? [1, 0.62, 0.55] : [1, 0.88, 0.55],
      1 + Math.random() * 0.7,
    );
}
function sparks(x, y, z) {
  for (let i = 0; i < 7; i++)
    part(x, y, z, R1() * 3.4, 1 + Math.random() * 2.2, R1() * 3.4, 0.025, [1, 0.86, 0.45], 0.3 + Math.random() * 0.25, 1, 7);
}
function leaves(x, y, z, c, n) {
  for (let i = 0; i < n; i++)
    part(
      x + R1() * 2,
      y + R1(),
      z + R1() * 2,
      R1() * 1.6,
      Math.random(),
      R1() * 1.6,
      0.06 + Math.random() * 0.06,
      c,
      1.2 + Math.random(),
      1,
      2.2,
    );
}
/* What is underfoot: 1 a hard road, 0 turf, down to -1 deep snow. It follows the ground over a few beats, so riding along the edge of a road does not flicker between two kinds of sound */
function underfoot(e) {
  const b = bridgeAt(e.x, e.z) > -50,
    t = b ? 1 : lerp(roadAt(e.x, e.z), -1, snowHere(e.x, e.z));
  return (e.sf = e.sf === undefined ? t : e.sf + (t - e.sf) * 0.3);
}
const wade = (x, z) => (bridgeAt(x, z) > -50 ? 0 : sstep(0.04, 0.4, -hAt(x, z)));
/* what a bridge is made of, to the ear */
const deckOf = (e) => {
  const b = bridgeOn(e.x, e.z);
  return b && e.y > hAt(e.x, e.z) + 0.3 ? BRIDGE_KINDS[b.kind].sound : PAVES[paved(e.x, e.z)] || '';
};
/* sound and dust land where and when each hoof does. A horse that nobody rides is quieter the farther off it is, and only the nearest is heard at all (see herdStep) */
function hoofs(e, other) {
  const hit = e.hit;
  e.hit = 0;
  if (!hit || e.air) return;
  let n = 0,
    lead = 0;
  const Z = 1.55 * e.sc,
    s = Math.sin(e.yaw),
    c = Math.cos(e.yaw),
    wet = hAt(e.x, e.z) < -0.12 && bridgeAt(e.x, e.z) < -50;
  for (let i = 0; i < 4; i++)
    if ((hit >> i) & 1 && e.hoof[i]) {
      const [px, pf] = e.hoof[i],
        x = e.x + (s * pf - c * px) * Z,
        z = e.z + (c * pf + s * px) * Z;
      n++;
      lead = Math.max(lead, i > 1 ? 1 : 0.85);
      if (!wet && !(other && !e.do)) addPrint(x, z, e.yaw, 0.15 * e.sc);
      if (e.v > 6.5 || wet) puff(x, e.y, z, e.v > 11 ? 2 : 1, e.v > 11 ? 0.4 : 0.26);
    }
  /* two feet that come down together make one beat, and the second of two close ones is softer */
  if (n) {
    const gap = W.t - (e.beat ?? -1),
      v = clamp(0.22 + e.v * 0.045, 0, 0.95) * lead * (n > 1 ? 1.12 : 1) * lerp(0.35, 1, sstep(0.02, 0.11, gap)),
      k = wade(e.x, e.z);
    e.beat = W.t;
    const f = underfoot(e),
      o = { x: f, kind: deckOf(e), low: clamp(1.09 - (e.sc - 1) * 0.55, 0.84, 1.12) };
    let a = v;
    if (other) {
      if (e !== W.solo || !ready()) return;
      const h = heard(e.x, e.z),
        t = Snd.ctx.currentTime - Fol.beat;
      if (W.ride && t < 0.075) return;
      o.pan = h.pan;
      o.far = clamp(h.d / 42, 0, 1);
      a *= h.g * (W.ride ? 0.55 : 0.85);
      if (a < 0.012) return;
    }
    if (k < 0.97) snd('hoof', a * (1 - 0.8 * k), o);
    if (k > 0.03) snd('splash', a * k * HOOFVOL);
  }
  if (e.d.leg === 'ember' && e.v > 4) part(e.x, e.y + 0.1, e.z, R1(), 1, R1(), 0.12, [1, 0.5, 0.15], 0.8, 1);
}
function ambient(dt) {
  W.amb = (W.amb || 0) + dt * (R.lod < 0.8 ? 8 : 16);
  const p = G.p,
    rg = W.region ? W.region.id : 'home',
    night = W.hour > 20 || W.hour < 5;
  while (W.amb > 1) {
    W.amb--;
    const a = cam.yaw + R1() * 2.2,
      d = 3 + Math.random() * 17,
      x = p.x + Math.sin(a) * d,
      z = p.z + Math.cos(a) * d,
      y = p.y + Math.random() * 6;
    if (W.wx.rain > 0.3 || W.wx.snow > 0.3) continue;
    if (rg === 'frost' || p.y > 125) part(x, y + 3, z, 0.8 + R1(), -1.3, 0.4 + R1(), 0.035 + Math.random() * 0.03, [1, 1, 1], 4, 0.9);
    else if (night && rg !== 'mesa') {
      if (Math.random() < 0.3)
        part(x, p.y + 0.4 + Math.random() * 1.6, z, R1() * 0.6, R1() * 0.3, R1() * 0.6, 0.035, [0.92, 1, 0.55], 3, 0.95);
    } else if (rg === 'ember')
      part(
        x,
        y + 2,
        z,
        1.2 + R1(),
        -0.7,
        0.5 + R1(),
        0.07,
        pick([
          [0.92, 0.45, 0.16],
          [0.95, 0.7, 0.25],
          [0.8, 0.25, 0.15],
        ]),
        5,
        1,
      );
    else if (Math.random() < 0.35)
      part(
        x,
        y * 0.6 + p.y * 0.4,
        z,
        0.7 + R1() * 0.6,
        R1() * 0.3,
        0.4 + R1() * 0.5,
        0.025,
        rg === 'mesa' ? [0.95, 0.75, 0.55] : [1, 1, 0.92],
        4,
        0.7,
      );
  }
}

/* ---------- the homestead as it stands ---------- */
const meshCache = {};
function bMesh(id, t) {
  const k = id + t;
  if (!meshCache[k]) {
    const g = new Geo();
    BMESH[id](t)(g);
    meshCache[k] = g.build();
  }
  return meshCache[k];
}
function layout() {
  W.statics = W.fixed.slice();
  W.walls = W.stWalls.slice();
  for (const id in BUILD) {
    const b = BUILD[id],
      t = G.b[id] || 0;
    W.statics.push({ m: t ? bMesh(id, t) : bMesh('plot', 1), x: b.pos[0], z: b.pos[1], y: HOME_Y, rot: b.rot, R: t ? b.R : 5, far: 1100 });
    const w =
      t &&
      {
        cottage: [3.9, 3.1],
        stable: [[0, 3, 5, 7, 9][t] * 1.45 + 0.2, 3.2],
        workshop: [3.6, 2.8],
        foaling: [3.6, 2.9],
        lodge: [3.8, 2.8],
        market: [4.2, 1.2],
      }[id];
    if (w) {
      W.walls.push({ x: b.pos[0], z: b.pos[1], rot: b.rot, w: w[0], d: w[1] });
      if (id === 'cottage')
        for (const [q, n, u, v] of [
          [-5.6, 2, 2.4, 2.5],
          [5.9, 3, 2.1, 2.1],
        ])
          if (t >= n) W.walls.push({ x: b.pos[0] + Math.cos(b.rot) * q, z: b.pos[1] - Math.sin(b.rot) * q, rot: b.rot, w: u, d: v });
    }
  }
  W.statics.push(
    { m: MESH.well, x: WELL[0], z: WELL[1], y: HOME_Y, rot: 0.4, R: 3, far: 500 },
    { m: MESH.trough, x: TROUGH[0], z: TROUGH[1], y: HOME_Y, rot: 0, R: 3, far: 400 },
  );
  W.walls.push({ x: WELL[0], z: WELL[1], rot: 0.4, w: 0.8, d: 0.8 }, { x: TROUGH[0], z: TROUGH[1], rot: 0, w: 1.3, d: 0.42 });
  W.statics.push({ m: bMesh('board', 1), x: BOARD.pos[0], z: BOARD.pos[1], y: HOME_Y, rot: BOARD.rot, R: 3, far: 400 });
  for (const c of Y.ch) if (c.m) W.statics.push(c);
  lightYard();
}
function fixedWorld() {
  const st = buildStation();
  W.fixed = [];
  W.stWalls = [];
  for (const s of STATIONS)
    if (!s.town) {
      W.fixed.push({ m: st, x: s.p[0], z: s.p[1], y: s.y, rot: 0, R: 18, far: 1500 });
      W.stWalls.push({ x: s.p[0], z: s.p[1] - 2.6, rot: 0, w: 3, d: 0.5 });
    }
  for (const b of BRIDGES)
    if (!b.deck) {
      const q = buildBridge(b),
        o = { x: b.x, z: b.z, y: 0, rot: Math.atan2(-b.sz, b.sx), R: b.L / 2 + 6, far: 1300 };
      W.fixed.push({ m: q.m, ...o });
      if (q.lid) W.fixed.push((b.lid = { m: q.lid, ...o, cut: 0 }));
    }
  for (const c of CHESTS) W.fixed.push({ m: MESH.ruin, x: c.x, z: c.z, y: c.y, rot: c.rot, R: 8, far: 900 });
  fixedPort();
}
function dynItems() {
  const I = W.items;
  I.length = 0;
  const p = G.p,
    hd = Math.hypot(p.x, p.z);
  if (hd < 170) {
    if (G.b.field)
      for (let i = 0; i < PLOTN[G.b.field]; i++) {
        const q = plotPos(i),
          f = G.field[i],
          s = plotStage(f);
        I.push({ m: MESH.soil, x: q[0], y: HOME_Y + 0.04, z: q[1], rot: i });
        if (f) I.push({ m: MESH.carrots[s === 3 && f.g ? 4 : s], x: q[0], y: HOME_Y + 0.19, z: q[1], rot: i * 1.7, s: 1.15, sh: s > 1 });
      }
  }
  if (hd < 500 && G.b.orchard)
    for (let i = 0; i < ORCHN[G.b.orchard]; i++) {
      const q = orchPos(i),
        t = [0.47, 0.66, 0.27];
      I.push({ m: MESH.apple1, x: q[0], y: HOME_Y, z: q[1], rot: i * 2.1, s: 0.9, t, sh: 1 });
      if ((G.orch[i] || 0) < now()) I.push({ m: MESH.fruit1, x: q[0], y: HOME_Y, z: q[1], rot: i * 2.1, s: 0.9 });
    }
  lifeItems(I, hd);
  timberItems(I);
  if (hd < 260) yardItems(I);
  if (W.plan) I.push({ m: MESH.marker, x: W.plan.x, y: HOME_Y + 0.05, z: W.plan.z, rot: cam.yaw, s: clamp(W.plan.sd / 17, 0.7, 2) });
  troveItems(I);
  folkItems(I);
  portItems(I);
  if (G.q.w_hay)
    for (const b of G.bales || []) if (!b[2]) I.push({ m: MESH.hay, x: b[0], y: hAt(b[0], b[1]), z: b[1], rot: b[0] * 1.7, sh: 1, far: 3 });
  for (const c of CHESTS)
    if (Math.hypot(c.x - p.x, c.z - p.z) < 200)
      I.push({ m: G.chests.includes(c.id) ? MESH.chestO : MESH.chest, x: c.x, y: c.y + 0.05, z: c.z, rot: c.rot, sh: 1 });
  for (const c of COURSES) {
    const n = c.gates.length,
      act = W.race && W.race.c === c;
    for (let i = 0; i < n; i++) {
      if (i && !act) break;
      const g = c.gates[i];
      if (Math.hypot(g[0] - p.x, g[1] - p.z) > 500) continue;
      /* a gate faces you as you ride up to it, turned a little toward where the way goes on */ const o = {
        m: MESH.gate,
        x: g[0],
        y: hAt(...g),
        z: g[1],
        rot: c.rot[i],
        sh: 1,
      };
      I.push(o);
      if (act && W.race.i % n === i) I.push({ ...o, m: lit4(g), sh: 0 });
    }
  }
  W.cols = null;
  if (W.race) raceItems(I);
}

/* ---------- saving ---------- */
const KEY = 'windmane-save-1';
function fresh() {
  const r = rng(12),
    b = newHorse('meadow', r, {
      id: 1,
      name: 'Biscuit',
      reg: true,
      trust: 12,
      saddle: 'trail',
      wild: 0.2,
      trait: 'greedy',
      first: 1,
      size: 1.04,
    });
  b.coat = { ...makeCoat('chestnut', 0, r), blaze: 0.03, sock: [0.34, 0, 0.3, 0.24], m: '#e2b270' };
  b.s = { spd: 32, sta: 34, str: 28, agi: 36 };
  b.cap = { spd: 66, sta: 72, str: 60, agi: 74 };
  b.rar = 0;
  const b2 = newHorse('cob', rng(40), { id: 2, name: 'Juniper', reg: true, trust: 18, wild: 0.2, trait: 'steady' });
  b2.coat = makeCoat('black', 1, rng(6));
  b2.rar = 1;
  return {
    v: 1,
    p: { x: 3, z: 13, y: HOME_Y, yaw: Math.PI, v: 0, st: 100, sneak: false },
    inv: { apple: 0, carrot: 0, seed: 0, wood: 0, stone: 0 },
    bits: 40,
    horses: [b, b2],
    active: 1,
    nid: 3,
    b: { cottage: 1, stable: 1, field: 0, workshop: 0, ring: 0, orchard: 0, foaling: 0, market: 0, lodge: 0 },
    field: [],
    orch: [],
    lodge: 0,
    own: { 's:trail': 1 },
    rs: ['trail', 'rancher'],
    rb: ['check'],
    q: {},
    qd: [],
    qr: [],
    track: null,
    st: [],
    reg: ['home'],
    chests: [],
    shoes: [],
    grip: 0,
    leg: [],
    rum: [],
    taken: [],
    race: {},
    errands: [],
    offers: [],
    job: null,
    mark: null,
    cnt: {},
    qx: {},
    work: {},
    jobs: [],
    bells: [],
    plumes: [],
    bottles: [],
    marks: [],
    bales: [],
    gear: {},
    look: { ...LOOK0 },
    ward: [],
    wx: { k: 'clear', left: 260, dir: 0.8 },
    book: {},
    bookN: 0,
    trough: 34,
    bucket: 0,
    led: null,
    haul: null,
    cart: null,
    hd: {},
    yard: [],
    days: 0,
    hour: 7.4,
    dist: 0,
    tamed: 0,
    tips: [],
    time0: 0,
    at: 0,
  };
}
function snap() {
  G.hour = W.hour;
  if (W.cart) saveCart();
  G.at = now();
  return JSON.parse(JSON.stringify(G));
}
const store = { db: null, path: null, ready: false, last: 0, busy: false };
function save(force) {
  if (!G || W.mode === 'title') return;
  const s = snap();
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (e) {}
  cloudSave(s, force);
}
async function cloudSave(s, force) {
  if (!store.ready || store.busy || (!force && now() - store.last < 20000)) return;
  store.busy = true;
  store.last = now();
  try {
    await store.db.doc(store.path).set({ at: s.at, json: JSON.stringify(s) });
  } catch (e) {}
  store.busy = false;
}
const loadLocal = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.v === 1 ? s : null;
  } catch (e) {
    return null;
  }
};
async function openCloud() {
  if (!window.claude || !claude.use) return null;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
  if (!db || !user) return null;
  const id = await user.id();
  if (!id) return null;
  store.db = db;
  store.path = `data/users/${id}/save`;
  const s = await db.doc(store.path).get();
  if (s.metadata && s.metadata.fromCache) return null;
  store.ready = true;
  if (!s.exists) return null;
  const d = s.data();
  try {
    const g = JSON.parse(d.json);
    return g && g.v === 1 ? g : null;
  } catch (e) {
    return null;
  }
}
function begin(g) {
  if (W.plan) endPlan();
  G = { ...fresh(), ...g };
  G.look = { ...LOOK0, ...G.look };
  Object.assign(W, {
    wx: freshWx(),
    prints: [],
    pi: 0,
    birds: [],
    fauna: [],
    flies: [],
    hol: [],
    later: [],
    lasso: null,
    tug: null,
    cart: null,
    care: null,
    bolt: null,
    camFn: null,
    fell: [],
    logs: [],
    bite: null,
  });
  regrow(true);
  W.wx.hard = 1;
  W.wx.si = seasonNow().i;
  if (G.gear.wagon) newCart();
  if (W.pr && W.pr.m && G.look) dressRider();
  G.time0 = Math.floor(Math.random() * 1e6);
  W.hour = G.hour;
  W.horses = [];
  HERDS.forEach((h) => (h.gen = null));
  G.p.sneak = false;
  G.p.airb = false;
  G.p.v = 0;
  G.p.y = groundAt(G.p.x, G.p.z);
  G.p.fl0 = undefined;
  W.act = null;
  W.busy = 0;
  W.ride = null;
  W.race = W.tame = W.train = null;
  G.taken = [];
  G.field.length = PLOTN[G.b.field];
  refreshOffers();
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
  });
  W.pr = { x: 0, y: 0, z: 0, yaw: 0, v: 0, ph: 0, t: 0, an: pan(), m: PM.rider };
  W.people = [
    W.pr,
    { npc: 'maren', x: MAREN[0], z: MAREN[1], y: HOME_Y, yaw: 0.3, v: 0, ph: 0, t: 3, an: pan(), m: PM.maren },
    ...STATIONS.filter((s) => !s.town).map((s, i) => ({
      npc: s.id,
      x: s.p[0] + 0.4,
      z: s.p[1] + 2.4,
      y: s.y,
      yaw: 0,
      v: 0,
      ph: 0,
      t: i,
      an: pan(),
      m: i % 2 ? PM.keeper : PM.trader,
    })),
  ];
  W.all = W.people;
  const lh = G.led && horseById(G.led);
  if (lh && G.led !== G.active) spawn(lh, G.p.x - 3, G.p.z - 3, { ai: 'follow' });
  else G.led = null;
  /* tack this version does not know, from a save made by another one */ for (const h of G.horses) {
    if (h.saddle && !SADDLES[h.saddle]) h.saddle = 'trail';
    if (h.blanket && !BLANKETS[h.blanket]) h.blanket = null;
  }
  const h = activeHorse();
  if (h) {
    const e = spawn(h, G.p.x + 3.2, G.p.z - 2.5, { ai: 'stand', aiT: 40, yaw: 2.4 });
    e.home = [e.x, e.z];
  }
  loadYard();
  mendQuests();
  hereNowAt = null;
  W.folk = [];
  W.fav = null;
  seatP = null;
  W.folkT = 6;
  W.beams = [];
  W.gulls.length = 0;
  if (G.q.s_gold) spawnPip(goalsDone(QM.s_gold));
  townFolk();
  layout();
  yardBuild(99);
  stableYard();
  W.region = regionAt(G.p.x, G.p.z);
  cam.yaw = Math.PI;
  cam.pitch = 0.22;
  W.mode = 'play';
  for (const h of G.horses) noteBook(h, 3, true);
  UI.dirty = 1;
}

/* ---------- the camera ---------- */
function camStep(dt) {
  if (W.camFn) return W.camFn(dt);
  const p = G.p,
    e = W.ride;
  let tx = p.x,
    ty = p.y + (e ? 2.0 * e.sc : p.sneak ? 1.15 : 1.55),
    tz = p.z,
    d = e ? 7.2 + e.sc * 1.2 + clamp(e.v - 9, 0, 9) * 0.16 : 5.4;
  const tall = SCR.h > SCR.w;
  if (tall) d *= 1.12;
  cam.idle += dt;
  if (e && cartOn(e)) {
    d += 2.6;
    tx -= Math.sin(e.yaw) * 1.4;
    tz -= Math.cos(e.yaw) * 1.4;
  }
  if (W.mode === 'train') {
    const [cx, cz] = BUILD.ring.pos;
    tx = cx;
    tz = cz;
    ty = HOME_Y + 1.2;
    d = tall ? 25 : 18;
    cam.pitch = damp(cam.pitch, 0.42, 2, dt);
    cam.yaw += dt * 0.06;
  } else if (W.mode === 'tug') {
    const o = W.tug.e,
      a = Math.atan2(o.x - p.x, o.z - p.z);
    d = 8.6;
    cam.yaw = dampAng(cam.yaw, a + 0.32, 2.2, dt);
    cam.pitch = damp(cam.pitch, 0.24, 2, dt);
    tx = lerp(tx, o.x, 0.22);
    tz = lerp(tz, o.z, 0.22);
  } else if (W.mode === 'tame') {
    d = 7.8;
    cam.pitch = damp(cam.pitch, 0.22, 2, dt);
    cam.yaw += dt * 0.15;
  } else if (cam.idle > 1.1) {
    if (e && e.v > 1.5) cam.yaw = dampAng(cam.yaw, e.yaw, clamp(e.v * 0.13, 0.3, 1.7), dt);
    else if (!e && p.v > 1) cam.yaw = dampAng(cam.yaw, p.yaw, Math.abs(Math.sin(angDiff(cam.yaw, p.yaw))) * 0.9, dt);
    if (p.v > 1.5) cam.pitch = damp(cam.pitch, e ? 0.2 + Math.max(0, -e.slope) * 0.4 : 0.24, 0.7, dt);
  }
  cam.dd = damp(cam.dd, d * (cam.zoom || 1), 3, dt);
  if (!W.fx) {
    W.fx = [tx, ty, tz];
  }
  W.fx[0] = damp(W.fx[0], tx, 14, dt);
  W.fx[1] = damp(W.fx[1], ty, 9, dt);
  W.fx[2] = damp(W.fx[2], tz, 14, dt);
  cam.shake = Math.max(0, cam.shake - dt);
  const k = cam.shake * 0.35,
    D = cam.dd,
    cp = Math.cos(cam.pitch),
    f = [Math.sin(cam.yaw) * cp, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cp];
  let t = 1;
  for (let i = 1; i <= 6; i++) {
    const q = (i / 6) * D,
      y = W.fx[1] - f[1] * q;
    if (Math.max(hAt(W.fx[0] - f[0] * q, W.fx[2] - f[2] * q), 0) + 0.35 > y) {
      t = Math.max(0.3, (i - 1) / 6);
      break;
    }
  }
  cam.col = damp(cam.col || 1, t, t < (cam.col || 1) ? 14 : 3, dt);
  const q = D * cam.col;
  const ex = W.fx[0] - f[0] * q + R1() * k,
    ez = W.fx[2] - f[2] * q + R1() * k;
  let ey = W.fx[1] - f[1] * q + R1() * k;
  ey = Math.max(ey, hAt(ex, ez) + 0.55, 0.5);
  cam.eye = [ex, ey, ez];
  const L = tall ? 0.1 : 0.02;
  cam.tgt = [W.fx[0] + f[0] * 4, W.fx[1] + f[1] * 4 - L * D * 0.5, W.fx[2] + f[2] * 4];
  const sp = e ? clamp((e.v - 9) / 9, 0, 1) : 0;
  cam.fov = damp(cam.fov, (tall ? 1.12 : 0.92) + sp * 0.16, 3, dt);
}

/* ---------- one tick ---------- */
let slow = 0,
  sec = 0,
  tenth = 0;
function update(dt) {
  W.dt = dt;
  W.t += dt;
  const run = W.mode !== 'title';
  if (!run) return;
  const p = G.p,
    paused = UI.isOpen && !W.race;
  if (W.mode === 'photo') {
    photoStep(dt);
    camStep(dt);
    return;
  }
  W.hour += (dt / 38) * (W.hour > 21 || W.hour < 5 ? 1.7 : 1);
  if (W.hour >= 24) {
    W.hour -= 24;
    G.days++;
  }
  feedCd -= dt;
  if (!paused) {
    if (UI.talking) {
      In.sprint = false;
      const m = [In.mx, In.my, In.kx, In.ky];
      In.mx = In.my = In.kx = In.ky = 0;
      W.ride ? rideStep(dt) : footStep(dt);
      [In.mx, In.my, In.kx, In.ky] = m;
    } else if (W.mode === 'tame') {
      tameStep(dt);
      if (W.ride) {
        p.x = W.ride.x;
        p.z = W.ride.z;
        p.y = W.ride.y;
        W.pr.an.ride = damp(W.pr.an.ride, 1, 14, dt);
      }
    } else if (W.mode === 'train') trainStep(dt);
    else if (W.mode === 'tug') tugStep(dt);
    else if (W.mode === 'care') careStep(dt);
    else if (W.mode === 'plan') planStep(dt);
    else if (W.ride) rideStep(dt);
    else footStep(dt);
    if (W.race) raceStep(dt);
  }
  lifeStep(dt, paused || !!UI.talking);
  wildStep(dt, paused);
  for (const e of W.horses)
    if (e !== W.ride && e.ai !== 'train' && e.ai !== 'roped') {
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < 340 && !(paused && d > 60)) {
        thinkHorse(e, dt);
        if (d < 55 && e.v > 0.5) hoofs(e, 1);
        if (e.nodT > 0) {
          e.nodT -= dt;
          e.an.nod = Math.sin(W.t * 14) * 0.14;
        } else if (e.chewT > 0) {
          e.chewT -= dt;
          e.an.nod = Math.sin(W.t * 12) * 0.035;
        }
      }
    }
  herdStep(dt);
  lidStep(dt);
  if (!paused) {
    troveStep(dt);
    haulStep(dt);
  }
  folkStep(dt, paused);
  portStep(dt);
  gateStep(dt);
  jumpStep(dt);
  timberStep(dt);
  yardBuild();
  const A = W.pr.an;
  W.reachT = (W.reachT || 0) - dt;
  W.armT = (W.armT || 0) - dt;
  W.patT = (W.patT || 0) - dt;
  if (W.mode !== 'train') A.reach = damp(A.reach, W.reachT > 0 || W.patT > 0 ? 1 : 0, 9, dt);
  A.arm = damp(A.arm, W.armT > 0 ? 1 : 0, 10, dt);
  shiverStep(dt);
  Object.assign(W.pr, { act: W.act, x: p.x, y: p.y, z: p.z, yaw: p.yaw, v: p.v || 0, on: W.ride });
  W.pr.t += dt;
  for (const n of W.people) if (n.npc) n.t += dt;
  for (const q of W.parts) {
    q.l -= dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.z += q.vz * dt;
    q.vy -= q.g * dt;
  }
  W.parts = W.parts.filter((q) => q.l > 0);
  ambient(dt);
  camStep(dt);
  tenth += dt;
  if (tenth > 0.1) {
    tenth = 0;
    W.ctx = W.mode === 'play' && !paused && !UI.talking ? findCtx() : null;
    UI.tick();
  }
  sec += dt;
  if (sec > 0.8) {
    sec = 0;
    haulCheck();
    if (W.wx.rain > 0.3 && G.b.field) for (const f of G.field) if (f) f.t -= 900;
    herdLife();
    regrow();
    foalLife();
    for (const h of G.horses) h.full = Math.max(0, h.full - 0.13);
    const r = regionAt(p.x, p.z);
    W.regN = r === W.region ? 0 : (W.regN || 0) + 1;
    if (W.regN > 2 || !W.region) {
      W.regN = 0;
      W.region = r;
      UI.region(r, !G.reg.includes(r.id));
      if (!G.reg.includes(r.id)) {
        G.reg.push(r.id);
        UI.mapDirty = 1;
      }
    }
    for (const s of STATIONS)
      if (near(p, s.p, s.R || 40)) {
        if (!G.st.includes(s.id)) {
          G.st.push(s.id);
          snd('win');
          UI.banner(s.name, 'Found. You can board horses here and travel back any time.');
          ev('station');
          checkQuests();
          save();
        }
        if (s.id === 'gold') {
          const e = W.horses.find((e) => e.pip);
          if (e && e.ai === 'follow' && near(e, s.p, 40)) {
            e.ai = 'stand';
            e.aiT = 9e9;
            ev('rescue');
            hearts(e.x, e.y + 2, e.z, 10);
          }
        }
      }
    if (G.mark && near(p, G.mark, 12)) {
      G.mark = null;
      UI.mapDirty = 1;
    }
    checkQuests();
    if (W.mode === 'play' && !UI.talking && !UI.isOpen) arriveStep();
  }
  slow += dt;
  if (slow > 12) {
    slow = 0;
    stableYard();
    save();
    keepNudge();
  }
}
const push4 = () => {
  const a = W.push;
  a.fill(0);
  let i = 0;
  const add = (x, z, r) => {
    if (i < 8) {
      a[i * 4] = x;
      a[i * 4 + 1] = z;
      a[i * 4 + 2] = r;
      i++;
    }
  };
  if (G) {
    if (!W.ride) add(G.p.x, G.p.z, 0.7);
    for (const e of W.horses.slice().sort((a, b) => (a._d || 99) - (b._d || 99))) {
      if (i > 3) break;
      add(e.x, e.z, 1.1 * e.sc);
    }
    i = Math.max(i, 1);
    for (const g of W.folk)
      if (g.props && g.d < 45) for (const [m, x, z] of g.props) add(x, z, m === MESH.tent ? 2.5 : m === MESH.fire ? 1.5 : 1);
    for (const o of W.fauna.filter((o) => o._v && o._d < 34 && !FAUNA[o.k].wet).sort((a, b) => a._d - b._d)) {
      if (i > 7) break;
      add(o.x, o.z, 0.46 * o.sc * o.in);
    }
  }
  for (; i < 8; i++) {
    a[i * 4] = 1e5;
    a[i * 4 + 1] = 1e5;
    a[i * 4 + 2] = 0.1;
  }
  return a;
};
function titleScene(t) {
  const b = W.ride,
    a = Math.sin(t * 0.11) * 0.16,
    tall = SCR.h > SCR.w,
    D = tall ? 6.4 : 5.6,
    ex = b.x + Math.sin(-0.62 + a) * D,
    ez = b.z + Math.cos(-0.62 + a) * D;
  return {
    eye: [ex, Math.max(b.y + 1.75, hAt(ex, ez) + 1.25), ez],
    tgt: [b.x + (tall ? 0.35 : 2.0), b.y + (tall ? 1.75 : 1.65), b.z],
    fov: tall ? 1.02 : 0.78,
  };
}
function draw() {
  dynItems();
  W.VP = renderFrame({
    eye: cam.eye,
    tgt: cam.tgt,
    fov: cam.fov,
    hour: W.hour,
    t: W.t,
    statics: W.statics,
    horses: W.folk.length ? W.horses.concat(folkHorses()) : W.horses,
    people: W.people
      .filter((n) => !n.npc || (Math.hypot(n.x - G.p.x, n.z - G.p.z) < 120 && (n.m || (n.look && dress(n)))))
      .concat(folkPeople()),
    items: W.items,
    parts: lampGlow(W.parts),
    focus: W.fx || [G.p.x, G.p.y, G.p.z],
    clear: W.clear,
    push: push4(),
    felled: logs3(),
    wx: W.wx,
    tubes: G ? lifeTubes : 0,
    carts: [...(W.cart ? [W.cart] : []), ...folkCarts()],
    prints: W.prints,
    fauna: W.hol.length ? W.fauna.concat(W.hol) : W.fauna,
    flies: W.flies.length,
    beams: W.beams,
    cols: W.cols,
    ghost: W.plan && W.plan.ghost,
  });
}
