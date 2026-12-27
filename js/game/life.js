'use strict';
/* life.js — weather and seasons, what horses do by themselves, tricks, care, the lasso and the wagon. */

const calmFx = matchMedia('(prefers-reduced-motion:reduce)').matches;
const freshWx = () => ({
  k: 'clear',
  si: 0,
  cov: 0.06,
  wet: 0,
  rain: 0,
  snow: 0,
  fog: 0,
  flash: 0,
  bow: 0,
  bowT: 0,
  cover: 0,
  wind: [1, 1],
  gust: 1,
  sea: [1, 0, 0, 0],
  thT: 6,
});
Object.assign(W, { wx: freshWx(), prints: [], pi: 0, birds: [], birdT: 20, later: [], lasso: null, tug: null, cart: null, care: null });
const after = (s, fn) => W.later.push({ t: s, fn });

/* ---------- weather and seasons ---------- */
function seasonNow() {
  const s = (G.days + W.hour / 24) / SEASON_D,
    i = Math.floor(s) % 4,
    k = sstep(0.9, 1, s % 1),
    w = [0, 0, 0, 0];
  w[i] += 1 - k;
  w[(i + 1) % 4] += k;
  return { i, w };
}
/* the same front looks different in the snow, the desert and the deep woods */
function localWx(k, r, si) {
  if (r === 'mesa') return { rain: 'cloudy', storm: 'wind', snow: 'cloudy', fog: 'clear' }[k] || k;
  if (r === 'frost') return k === 'rain' || k === 'storm' ? 'snow' : k;
  if (si === 3 && (k === 'rain' || k === 'storm')) return 'snow';
  if (r === 'mist' && k === 'cloudy') return 'fog';
  return k;
}
function nextWx(si) {
  const q = G.wx,
    was = q.k;
  let k = 'clear';
  if ((was === 'rain' || was === 'storm') && Math.random() < 0.8) k = 'clear';
  else {
    const P = WXP[si],
      tot = Object.values(P).reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (const n in P) {
      r -= P[n];
      if (r <= 0) {
        k = n;
        break;
      }
    }
    if (k === was) k = was === 'clear' ? 'cloudy' : 'clear';
  }
  q.k = k;
  q.left = k === 'clear' ? 110 + Math.random() * 130 : 70 + Math.random() * 80;
  q.dir = (q.dir || 0) + R1() * 1.6;
}
function wxStep(dt) {
  const q = G.wx,
    S = seasonNow(),
    X = W.wx,
    r = W.region ? W.region.id : 'home';
  q.left -= dt;
  if (q.left <= 0) nextWx(S.i);
  const was = X.k,
    k = (X.k = localWx(q.k, r, S.i)),
    T = WX[k],
    a = X.hard ? 1e3 : 0.32;
  X.hard = 0;
  if (X.si !== S.i && X.si !== undefined && W.t > 3)
    UI.banner(
      `${SEASONS[S.i]} on the island`,
      [
        'Blossom on the trees, and foals with the herds.',
        'Long light and dry ground.',
        'The oaks turn. Mind the fog.',
        'Snow on the pastures. Frostmanes come down from the hills.',
      ][S.i],
    );
  X.si = S.i;
  X.sea = S.w;
  for (const n of ['cov', 'rain', 'snow', 'fog']) X[n] = damp(X[n], T[n] || 0, n === 'fog' ? a * 0.7 : a, dt);
  X.gust = damp(X.gust, T.wind || 1, 0.5, dt);
  const d = q.dir || 0;
  X.wind[0] = Math.sin(d) * X.gust;
  X.wind[1] = Math.cos(d) * X.gust;
  X.wet = clamp(X.wet + (X.rain > 0.1 ? X.rain * 0.032 : -0.0095) * dt, 0, 1);
  const want = Math.max(S.w[3] * 0.92, X.snow > 0.3 ? 0.8 : 0);
  X.cover = a > 9 ? want : X.cover + clamp(want - X.cover, -0.008 * dt, 0.022 * dt);
  if ((was === 'rain' || was === 'storm') && k !== was && k !== 'storm' && k !== 'rain' && W.hour > 6.4 && W.hour < 18) {
    X.bowT = 95;
    UI.toast('The rain is over. Look for a rainbow.');
  }
  X.bowT = Math.max(0, X.bowT - dt);
  X.bow = damp(X.bow, X.bowT > 0 && X.cov < 0.7 && X.fog < 0.3 && X.snow < 0.1 ? 1 : 0, 0.5, dt);
  X.flash = Math.max(0, X.flash - dt * 4.5);
  if (W.bolt && (W.bolt.t -= dt) <= 0) W.bolt = null;
  if (k === 'storm' && X.rain > 0.55) {
    X.thT -= dt;
    if (X.thT < 0) {
      X.thT = 7 + Math.random() * 9;
      thunder();
    }
  }
}
function thunder() {
  const X = W.wx,
    p = G.p,
    a = cam.yaw + R1() * 1.5,
    D = 260 + Math.random() * 420,
    x = p.x + Math.sin(a) * D,
    z = p.z + Math.cos(a) * D,
    y = Math.max(0, hAt(x, z)),
    top = p.y + 270,
    pts = [];
  for (let i = 0; i <= 11; i++) {
    const t = i / 11;
    pts.push([x + R1() * 46 * Math.sin(t * Math.PI), lerp(top, y, t), z + R1() * 46 * Math.sin(t * Math.PI)]);
  }
  W.bolt = { pts, t: 0.24, r: D * 0.0035 };
  X.flash = calmFx ? 0.12 : 0.8;
  after(0.25 + D / 420, () => {
    snd('thunder', clamp(1.25 - D / 800, 0.3, 1));
    for (const e of W.horses) {
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d > 180) continue;
      if (e.wild) e.aw = Math.min(1, e.aw + 0.22);
      else shy(e, x, z, 0.9);
    }
  });
}
/* how deep the snow lies here, 0 to 1 */
function snowHere(x, z) {
  const o = tAt(x, z) * 4,
    g = GROUND[o + 2] > 188 && GROUND[o] > 170 ? 0.9 : 0;
  return Math.max(g, W.wx.cover * sstep(330, 560, Math.hypot(x + 840, z - 740)));
}
/* soft ground slows a horse, and the road never does */
function footing(e) {
  const d = e.d;
  if (W.race || onRoad(e.x, e.z) || bridgeAt(e.x, e.z) > -50) return 1;
  const sn = snowHere(e.x, e.z),
    str = clamp(statOf(d, 'str') / 80, 0, 1);
  let m = 1 - 0.13 * W.wx.wet * (d.trait === 'climber' ? 0.4 : 1);
  if (sn > 0.3 && !hasX(d, 'snow') && d.kind !== 'frostmane') m *= lerp(1, lerp(0.8, 1, str), sstep(0.3, 0.8, sn));
  return m;
}
const hush = () => {
  const X = W.wx;
  return (1 - 0.42 * X.fog) * (1 - 0.24 * X.rain) * (1 - 0.06 * (X.gust - 1));
};
/* prints stay in snow, sand and mud until the weather takes them */
function addPrint(x, z, yaw, s) {
  if (bridgeAt(x, z) > -50 || hAt(x, z) < 0.15) return;
  const o = tAt(x, z) * 4,
    sn = snowHere(x, z) > 0.35;
  if (!sn && onRoad(x, z)) return;
  const sand = !sn && GROUND[o] > 150 && GROUND[o + 3] < 90,
    mud = W.wx.wet > 0.3;
  if (!sn && !sand && !mud) return;
  const q = [x, hAt(x, z), z, yaw, s, sn ? 0.85 : sand ? 0.42 : 0.75 * W.wx.wet, sn ? 1 : 0, W.t];
  if (W.prints.length < 300) W.prints.push(q);
  else {
    W.prints[W.pi] = q;
    W.pi = (W.pi + 1) % 300;
  }
}

/* ---------- temperament ---------- */
const persOf = (h) =>
  PERS[h.pers] ? h.pers : (h.pers = Object.keys(PERS)[Math.floor(Math.abs(Math.sin((h.coat.seed || 1) * 91.7 + 1)) * 997) % 6]);
const XTRA = ['lie', 'rol', 'bow', 'pia', 'nuz', 'shake', 'hfA', 'nap'];
function ease(e, k, v, r, dt) {
  const A = e.an;
  A[k] = damp(A[k] || 0, v, r, dt);
  if (!v && Math.abs(A[k]) < 0.004) A[k] = 0;
}
function settle(e, dt, keep = '') {
  for (const k of XTRA) if (e.an[k] && !keep.includes(k)) ease(e, k, 0, k === 'lie' ? 3 : 6, dt);
  e.paw = 0;
}
const still = (e, dt, o) => {
  moveHorse(e, e.yaw, 0, dt);
  relax(e, dt, o);
};
function shake(e, d = 0.95) {
  e.do = { k: 'shake', t: 0, T: d };
}
/* startle. Brave horses and old friends hardly notice */
function shy(e, x, z, k = 1) {
  const d = e.d,
    P = PERS[persOf(d)],
    c = P[2] * k * (1 - d.trust / 135) * (d.trait === 'steady' ? 0.5 : 1);
  if (e.do && e.do.k === 'nap') e.do = null;
  if (Math.random() > c) {
    e.an.ears = 0.6;
    return false;
  }
  const side = Math.sin(e.yaw) * (z - e.z) - Math.cos(e.yaw) * (x - e.x) > 0 ? 1 : -1;
  if (e === W.ride) {
    if (W.mode !== 'play' || W.race) return false;
    e.stray = 1.1 + Math.random() * 0.9;
    e.sdir = side;
    e.hopT = 0.34;
    cam.shake = 0.3;
    snd('neigh', 0.5);
    UI.tip('shy', 'Something startled your horse. Soothe it right away and it will trust you more.');
    return true;
  }
  if (e.ai === 'train' || e.harn) return false;
  e.do = { k: 'spook', t: 0, T: 1.5, y: Math.atan2(e.x - x, e.z - z) + R1() * 0.6 };
  return true;
}
function pickMood(e, dist) {
  const h = e.d,
    P = persOf(h),
    own = !e.wild && h.id > 0,
    bare = !h.saddle && !h.blanket && !e.harn,
    o = tAt(e.x, e.z) * 4,
    grass = GROUND[o + 3] > 70 && steepAt(e.x, e.z) < 0.2,
    night = W.hour > 21 || W.hour < 5,
    idle = e.ai === 'idle',
    L = [],
    add = (k, w) => {
      if (w > 0) L.push([k, w]);
    };
  if (own && !W.ride && dist < 9 && h.trust >= 18 && (G.p.v || 0) < 0.4 && W.mode === 'play' && !W.busy && W.t > (e.nzT || 0))
    add('nuz', P === 'cuddly' ? 9 : 3);
  add('shake', (e.wetH || 0) > 0.3 && W.wx.rain < 0.1 ? 5 : 0.35);
  add('paw', P === 'proud' ? 0.9 : 0.3);
  if (idle && own && (h.water ?? 60) < 55 && G.trough > 6 && Math.hypot(e.x - TROUGH[0], e.z - TROUGH[1]) < 60) add('drink', 9);
  if (idle && bare && grass && dist > 4) {
    if (W.t > (e.noRoll || 0)) add('roll', P === 'playful' ? 1.8 : 0.55);
    if (W.wx.rain < 0.1) add('nap', (night ? 1.3 : 0) + (P === 'lazy' ? 1.5 : 0));
  }
  if (idle && bare && dist > 5) {
    const m = W.horses.find(
      (q) =>
        q !== e &&
        q !== W.ride &&
        !q.do &&
        q.ai === 'idle' &&
        q.wild === e.wild &&
        !q.pip &&
        !(q.d.foal && !own) &&
        !q.d.saddle &&
        !q.harn &&
        Math.hypot(q.x - e.x, q.z - e.z) < 22,
    );
    if (m) {
      add('play', P === 'playful' ? 2.4 : 0.5);
      e._m = m;
    }
  }
  add('', 2.2);
  let r = Math.random() * L.reduce((a, b) => a + b[1], 0);
  for (const [k, w] of L) {
    r -= w;
    if (r <= 0) return startMood(e, k);
  }
}
function startMood(e, k) {
  if (!k) return;
  if (k === 'play') {
    const m = e._m,
      c = [(e.x + m.x) / 2, (e.z + m.z) / 2],
      T = 7 + Math.random() * 4;
    e.do = { k, t: 0, T, c, role: 0, m, d: Math.random() < 0.5 ? 1 : -1 };
    m.do = { k, t: 0, T, c, role: 1, m: e };
    return;
  }
  e.do = { k, t: 0, T: { nuz: 9, roll: 6.6, nap: 18 + Math.random() * 16, paw: 2.2, shake: 0.95, drink: 40 }[k] };
}
const DOERS = {
  nuz(e, q, dt, dist) {
    const p = G.p,
      to = Math.atan2(p.x - e.x, p.z - e.z),
      arm = 1.62 * e.sc;
    if (dist > 13 || (p.v || 0) > 2 || W.ride) return 0;
    if (dist > arm + 0.15) {
      moveHorse(e, avoid(e, to), Math.min(1.7, (dist - arm) * 2 + 0.4), dt);
      relax(e, dt, { up: 0.1 });
      return 1;
    }
    q.s = (q.s || 0) + dt;
    moveHorse(e, to, 0, dt);
    relax(e, dt, { look: clamp(angDiff(e.yaw, to), -0.7, 0.7) });
    ease(e, 'nuz', q.s < 2.6 ? 1 : 0, 4, dt);
    if (q.s > 0.55 && !q.hit) {
      q.hit = 1;
      e.nzT = W.t + (persOf(e.d) === 'cuddly' ? 28 : 55);
      if (!W.busy && W.mode === 'play') {
        W.reachT = 1.7;
        p.yaw = to + Math.PI;
      }
      hearts(p.x, p.y + 1.6, p.z, 4);
      snd('snort');
      addTrust(e.d, persOf(e.d) === 'cuddly' ? 0.9 : 0.5);
    }
    return q.s < 3.1;
  },
  roll(e, q, dt) {
    still(e, dt, { ears: 0.2 });
    const u = clamp((q.t - 1.3) / 3.9, 0, 1),
      s = Math.sin(u * TAU);
    ease(e, 'lie', q.t < 5.4 ? 1 : 0, 3.2, dt);
    e.an.rol = 2.6 * s * sstep(0, 0.08, u) * (1 - sstep(0.94, 1, u));
    if (u > 0 && u < 1) {
      const D = e.d.dirt || (e.d.dirt = newDirt()),
        b = s > 0 ? 4 : 0,
        k = (0.1 + 0.22 * W.wx.wet) * dt * Math.abs(s);
      if (!e.wild) for (const i of [0, 1, 2]) D[b + i] = Math.min(1, D[b + i] + k * [0.8, 1.4, 1.1][i]);
      q.p = (q.p || 0) - dt;
      if (q.p < 0) {
        q.p = 0.24;
        puff(e.x + R1(), e.y, e.z + R1(), 3, 0.45);
        const d = Math.hypot(e.x - G.p.x, e.z - G.p.z);
        if ((q.n = (q.n || 0) + 1) % 2 && d < 40) snd('rub', 1 - d / 40);
      }
    }
    if (q.t > q.T) {
      shake(e);
      return 1;
    }
    return 1;
  },
  nap(e, q, dt, dist) {
    still(e, dt);
    const up = dist < 3.4 || q.t > q.T;
    ease(e, 'lie', up ? 0 : 1, 2.4, dt);
    ease(e, 'nap', up ? 0 : sstep(1.5, 4, q.t), 1.5, dt);
    if (up && q.t < q.T) q.t = q.T;
    return q.t < q.T + 1;
  },
  paw(e, q, dt) {
    still(e, dt, { up: -0.1 });
    e.paw = 1;
    if (q.t > q.T) e.paw = 0;
    return q.t < q.T;
  },
  shake(e, q, dt) {
    still(e, dt, { ears: 0.4 });
    ease(e, 'shake', q.t < q.T - 0.25 ? 1 : 0, 14, dt);
    if (!q.s) {
      q.s = 1;
      const d = Math.hypot(e.x - G.p.x, e.z - G.p.z);
      if (!q.q && d < 28) snd('shake', 1 - d / 30);
    }
    if ((e.wetH || 0) > 0.1) {
      e.wetH = Math.max(0, e.wetH - dt * 0.7);
      for (let i = 0; i < 2; i++)
        part(e.x + R1(), e.y + 1.1 + R1(), e.z + R1(), R1() * 6, 1 + Math.random() * 2, R1() * 6, 0.03, [0.85, 0.95, 1], 0.5, 0.8, 8);
    }
    return q.t < q.T;
  },
  spook(e, q, dt) {
    moveHorse(e, avoid(e, q.y), q.t < q.T - 0.5 ? 8 : 1.5, dt);
    relax(e, dt, { up: 1, ears: 0.8 });
    return q.t < q.T;
  },
  drink(e, q, dt, dist) {
    const a = e.d.id * 1.3,
      x = TROUGH[0] + Math.sin(a) * 0.7,
      z = TROUGH[1] + 1.95 * e.sc,
      dx = x - e.x,
      dz = z - e.z,
      d = Math.hypot(dx, dz);
    if (d > 0.6 && !q.on) {
      moveHorse(e, avoid(e, Math.atan2(dx, dz)), d > 8 ? 3 : 1.5, dt);
      relax(e, dt);
      return q.t < q.T;
    }
    q.on = 1;
    moveHorse(e, Math.PI, 0, dt);
    relax(e, dt, { graze: 0.62 });
    if (Math.abs(angDiff(e.yaw, Math.PI)) < 0.3) {
      G.trough = Math.max(0, G.trough - dt * 2.2);
      e.d.water = Math.min(100, (e.d.water ?? 50) + dt * 16);
      if (dist < 24 && Math.random() < dt * 2) snd('splash', 0.3 * (1 - dist / 24));
    }
    return e.d.water < 99 && G.trough > 0 && q.t < q.T;
  },
  play(e, q, dt) {
    const o = q.m;
    if (!o || !W.horses.includes(o)) return 0;
    const end = q.t > q.T - 1.3;
    let y, v;
    if (end) {
      moveHorse(e, Math.atan2(o.x - e.x, o.z - e.z), 0, dt);
      relax(e, dt, { ears: 0, pitch: q.role ? 0 : 0.36 * Math.sin(clamp((q.t - q.T + 1.3) / 1.3, 0, 1) * Math.PI) });
      return q.t < q.T;
    }
    if (!q.role) {
      const a = Math.atan2(e.x - q.c[0], e.z - q.c[1]),
        r = Math.hypot(e.x - q.c[0], e.z - q.c[1]);
      y = a + q.d * (Math.PI / 2 + clamp((r - 13) * 0.12, -0.9, 0.9));
      v = 8.6 + Math.sin(q.t * 2) * 1.4;
    } else {
      y = Math.atan2(o.x - Math.sin(o.yaw) * 2 - e.x, o.z - Math.cos(o.yaw) * 2 - e.z);
      v = Math.hypot(o.x - e.x, o.z - e.z) > 4.5 ? 9.4 : 7;
    }
    moveHorse(e, avoid(e, y), v, dt);
    relax(e, dt, { up: 0.4, ears: 0 });
    return 1;
  },
  trick(e, q, dt) {
    const n = q.n,
      T = q.T,
      on = q.t > 0.05 && q.t < T - (n === 'lie' ? 1 : 0.7),
      k = on ? 1 : 0;
    moveHorse(e, n === 'kiss' && !W.ride ? Math.atan2(G.p.x - e.x, G.p.z - e.z) : e.yaw, 0, dt);
    relax(e, dt, { up: n === 'rear' || n === 'dance' ? 0.5 : 0, pitch: n === 'rear' ? 0.44 * k : 0 });
    if (n === 'bow') ease(e, 'bow', k, 3.6, dt);
    if (n === 'lie') ease(e, 'lie', k, 2.8, dt);
    if (n === 'kiss') ease(e, 'nuz', k, 4, dt);
    if (n === 'dance') {
      ease(e, 'pia', k, 4, dt);
      e.ph = (e.ph + dt * 1.28 * (e.an.pia || 0)) % 1;
      q.b = (q.b || 0) + dt;
      if (q.b > 0.39 && k) {
        q.b = 0;
        snd('hoof', 0.5, underfoot(e));
      }
    }
    if (n === 'rear' && !q.s) {
      q.s = 1;
      snd('neigh', 0.7);
    }
    return q.t < T;
  },
};
/* returns true when the horse is busy being itself this frame */
function lifeOf(e, dt, dist) {
  if (e.do) {
    const q = e.do;
    q.t += dt;
    settle(e, dt, { roll: 'lie rol', nap: 'lie nap', nuz: 'nuz', shake: 'shake', trick: 'lie bow pia nuz' }[q.k] || '');
    if (!DOERS[q.k](e, q, dt, dist) && e.do === q) e.do = null;
    return true;
  }
  settle(e, dt);
  if ((e.an.lie || 0) > 0.12) {
    still(e, dt, { up: 0.6 });
    return true;
  }
  if (dist < 60 && (e.ai === 'idle' || e.ai === 'stand') && !e.pip && !(W.care && W.care.e === e)) {
    e.moodT = (e.moodT ?? 3 + Math.random() * 12) - dt;
    if (e.moodT < 0) {
      e.moodT = 6 + Math.random() * 14;
      pickMood(e, dist);
    }
  }
  return false;
}
function flushBirds(x, z) {
  const y = groundAt(x, z),
    a = Math.random() * TAU;
  for (let i = 0; i < 6; i++)
    W.birds.push({
      x: x + R1() * 3,
      y: y + 0.3,
      z: z + R1() * 3,
      vx: Math.sin(a + R1()) * (4 + Math.random() * 3),
      vy: 3.6 + Math.random() * 2,
      vz: Math.cos(a + R1()) * (4 + Math.random() * 3),
      t: 0,
      ph: Math.random() * 6,
    });
  snd('flap');
}

/* ---------- tricks ---------- */
const knows = (h, n) => !!(h.tr && h.tr[n]);
const trickHorse = () =>
  W.ride ||
  (() => {
    const p = G.p;
    let b = 8,
      r = null;
    for (const e of W.horses)
      if (!e.wild && e.d.id > 0 && !(e.d.foal && e.d.foal.grown > now())) {
        const d = Math.hypot(e.x - p.x, e.z - p.z);
        if (d < b) {
          b = d;
          r = e;
        }
      }
    return r;
  })();
function perform(n) {
  const e = trickHorse(),
    T = TRICKS[n];
  if (!e || W.mode !== 'play' || W.race) return;
  if (e.harn) return UI.toast('Not while hitched to the wagon');
  if (T.foot && W.ride) return UI.toast(`Dismount first to ask for that`);
  if (e.do && e.do.k === 'trick') {
    if (e.do.n === n) e.do.t = Math.max(e.do.t, e.do.T - 1);
    return;
  }
  if (W.ride && (e.v > 1.2 || e.air)) return UI.toast('Stop first, then ask');
  if (!knows(e.d, n)) return;
  e.do = { k: 'trick', n, t: 0, T: T.T };
  if (!W.ride) {
    G.p.yaw = Math.atan2(e.x - G.p.x, e.z - G.p.z);
    W.armT = 0.8;
  }
  snd('soothe');
  const h = e.d;
  if (now() - (h.trkT || 0) > 25000) {
    h.trkT = now();
    addTrust(h, 0.6);
  }
  const w = W.people.find((q) => q.npc && near(G.p, [q.x, q.z], 24));
  if (!w) return;
  G.shown = G.shown || {};
  if (now() - (G.shown[w.npc] || 0) < 150000) return;
  G.shown[w.npc] = now();
  const pay = Math.round(8 + T.t * 0.22 + h.rar * 4 + (persOf(h) === 'proud' ? 6 : 0));
  after(T.T * 0.7, () => {
    give('bits', pay);
    snd('clap');
    const nm = w.npc === 'maren' ? 'Maren' : QUESTS.find((q) => q.at === w.npc).by;
    UI.toast(`${nm} applauds. ${pay} bits.`);
    if (w.npc !== 'maren') ev('show');
  });
}
function startTeach(n) {
  const e = trickHorse(),
    T = TRICKS[n];
  if (!e || W.mode !== 'play') return;
  const h = e.d;
  if (h.trust < T.t) return UI.toast(`${h.name} needs ${T.t} trust to learn that`);
  if (e.harn) return UI.toast('Unhitch the wagon first');
  if ((G.inv.carrot || 0) < TEACH.carrot) return UI.toast('Teaching takes two carrots');
  G.inv.carrot -= TEACH.carrot;
  if (W.ride) dismount();
  e.do = null;
  e.ai = 'train';
  e.v = 0;
  const s = Math.sin(e.yaw),
    c = Math.cos(e.yaw),
    p = G.p;
  p.x = e.x + s * 2.5 * e.sc - c * 0.8;
  p.z = e.z + c * 2.5 * e.sc + s * 0.8;
  p.y = groundAt(p.x, p.z);
  p.fl0 = undefined;
  p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
  p.v = 0;
  p.sneak = false;
  const q = persOf(h) === 'proud' ? 0.03 : 0;
  W.train = {
    h,
    e,
    k: 'trust',
    trick: n,
    a: 0,
    x: 0,
    d: 1,
    sp: 0.82 + T.t * 0.006,
    w: 0.155 + q,
    n: 6,
    i: 0,
    sc: 0,
    b: 0.7,
    lead: 1.1,
    pose: 0,
  };
  W.mode = 'train';
  UI.train(true);
}
function teachStep(dt) {
  const T = W.train,
    e = T.e,
    n = T.trick,
    k = (T.pose = Math.max(0, T.pose - dt * 1.1)),
    a = sstep(0, 0.5, k) * (0.35 + (0.65 * T.sc) / (T.n * 2));
  moveHorse(e, e.yaw, 0, dt);
  relax(e, dt, {
    up: 0.2,
    pitch: n === 'rear' ? 0.4 * a : 0,
    look: clamp(angDiff(e.yaw, Math.atan2(G.p.x - e.x, G.p.z - e.z)), -0.6, 0.6) * (1 - a),
  });
  if (n === 'bow') ease(e, 'bow', a, 6, dt);
  if (n === 'lie') ease(e, 'lie', a * 0.8, 5, dt);
  if (n === 'kiss') ease(e, 'nuz', a, 6, dt);
  if (n === 'dance') {
    ease(e, 'pia', a, 6, dt);
    e.ph = (e.ph + dt * 1.28 * a) % 1;
  }
  W.pr.an.reach = damp(W.pr.an.reach, k > 0.3 ? 1 : 0.15, 8, dt);
  G.p.v = 0;
  if (T.lead > 0) {
    T.lead -= dt;
    return true;
  }
  T.x += T.d * T.sp * dt;
  if (T.x > 1 || T.x < 0) {
    T.x = clamp(T.x, 0, 1);
    T.d *= -1;
    if (T.pass++ > 0) trainHit(0);
    T.pass = T.pass || 1;
  }
  return true;
}
function endTeach() {
  const T = W.train,
    h = T.h,
    n = T.trick,
    q = T.sc / (T.n * 2);
  W.train = null;
  W.mode = 'play';
  UI.train(false);
  T.e.ai = 'stand';
  T.e.aiT = 20;
  W.pr.an.reach = 0;
  addTrust(h, 1.5 + q * 2);
  if (q >= 0.42) {
    h.tr = { ...h.tr, [n]: 1 };
    UI.banner(`${h.name} learned: ${TRICKS[n].n}`, 'Use the Tricks button any time you are close.');
    snd('win');
    ev('learned');
    T.e.do = { k: 'trick', n, t: 0, T: TRICKS[n].T };
  } else {
    UI.toast(`${h.name} nearly has it. Try again.`);
    snd('quest');
  }
  UI.dirty = 1;
  save();
}

/* ---------- hands-on care ---------- */
const newDirt = () => [0.1, 0.16, 0.2, 0.34, 0.12, 0.18, 0.16, 0.32].map((v) => v + Math.random() * 0.12);
const dirtOf = (h) => h.dirt || (h.dirt = newDirt()),
  hoofOf = (h) => h.hoof || (h.hoof = [0.5, 0.4, 0.6, 0.45]);
const cleanOf = (h) => 1 - dirtOf(h).reduce((a, b) => a + b, 0) / 8,
  hoofBad = (h) => hoofOf(h).reduce((a, b) => a + b, 0) / 4;
/* spurs come back faster for a horse that is looked after */
const careMul = (h) => (cleanOf(h) > 0.82 ? 1.15 : 1) * ((h.water ?? 60) < 14 ? 0.65 : 1);
const hoofMul = (h) => (hoofBad(h) > 0.8 ? 0.95 : 1);
function bodyStep(dt) {
  const X = W.wx;
  for (const e of W.horses) {
    if (e.d0 > 90 || (e.wild && !e.near)) continue;
    const h = e.d,
      wet = hAt(e.x, e.z) < -0.45 && bridgeAt(e.x, e.z) < -50;
    e.wetH = wet ? 1 : clamp((e.wetH || 0) + (X.rain > 0.15 ? X.rain * 0.05 : -0.022) * dt, 0, 1);
    if (!e.wild && h.id > 0) {
      const D = dirtOf(h),
        F = hoofOf(h),
        mv = Math.min(e.v, 16) * dt,
        off = !onRoad(e.x, e.z) && !wet,
        m = off ? 1 : 0.25,
        mud = X.wet * (1 - 0.5 * X.cover);
      if (e.v > 0.5) {
        for (const b of [0, 4]) {
          D[b + 3] += mv * m * (0.0003 + 0.0022 * mud);
          D[b + 1] += mv * m * (0.0001 + 0.0007 * mud);
          D[b + 2] += mv * m * (0.00011 + 0.0006 * mud);
          D[b] += mv * m * (0.00007 + 0.0004 * mud);
        }
        for (let i = 0; i < 4; i++) F[i] = Math.min(1, F[i] + mv * m * (0.00022 + 0.0012 * mud));
      }
      if (wet) for (let i = 0; i < 8; i++) D[i] -= dt * (i % 4 === 3 ? 0.16 : hAt(e.x, e.z) < -1 ? 0.1 : 0);
      for (let i = 0; i < 8; i++) D[i] = clamp(D[i], 0, 1);
      h.glo = Math.max(0, (h.glo || 0) - dt * 0.0007 - mv * 0.00006 * (1 + 3 * mud));
      h.water = Math.max(0, (h.water ?? 70) - dt * (0.045 + e.v * 0.01));
      if (wet && e.v < 0.6 && e === W.ride && hAt(e.x, e.z) > -1.3) {
        if (h.water < 96) {
          h.water = Math.min(100, h.water + dt * 20);
          e.sip = 1;
        } else e.sip = 0;
      } else e.sip = 0;
      e.glo = (h.glo || 0) * (1 - (1 - cleanOf(h)) * 1.5);
      e.dirt = D;
    } else e.glo = 0.25;
    e.look = null;
  }
}
function startCare(e) {
  if (W.mode !== 'play' || W.ride) return;
  e.do = null;
  e.ai = 'train';
  e.v = 0;
  const p = G.p,
    right = Math.sin(e.yaw) * (p.z - e.z) - Math.cos(e.yaw) * (p.x - e.x) > 0;
  W.care = { e, s: right ? 1 : -1, a: ((right ? 1 : -1) * Math.PI) / 2, hoof: -1, t: 0, P: null, was: cleanOf(e.d), hz: 0 };
  W.mode = 'care';
  W.pr.hide = true;
  e.saddle = e.blanket = '';
  e.look = null;
  W.camFn = careCam;
  UI.care(true);
  snd('soothe');
  if (cleanOf(e.d) > 0.97 && hoofBad(e.d) > 0.15) careHoof();
}
function endCare() {
  bristles(0, 0, 9);
  const C = W.care,
    e = C.e,
    h = e.d;
  W.care = null;
  W.mode = 'play';
  W.pr.hide = false;
  W.camFn = null;
  e.ai = 'stand';
  e.aiT = 14;
  e.noRoll = W.t + 300;
  look(e);
  UI.care(false);
  G.p.x = e.x - Math.cos(e.yaw) * C.s * 1.7 * e.sc;
  G.p.z = e.z + Math.sin(e.yaw) * C.s * 1.7 * e.sc;
  G.p.y = groundAt(G.p.x, G.p.z);
  G.p.fl0 = undefined;
  cam.yaw = e.yaw + (Math.PI / 2) * C.s;
  const c = cleanOf(h);
  if (c > 0.93 && c - C.was > 0.04) {
    h.glo = 1;
    h.gr = now();
    addTrust(h, 2 + (c - C.was) * 9);
    ev('groom');
    hearts(e.x, e.y + 2, e.z, 8);
    UI.toast(`${h.name} shines. Spurs come back faster while the coat stays clean.`);
    snd('trust');
    if (Math.random() < 0.6)
      after(0.6, () => {
        if (!e.do) startMood(e, 'nuz');
      });
  }
  save();
  UI.dirty = 1;
}
function careStep(dt) {
  const C = W.care,
    e = C.e,
    h = e.d;
  C.t += dt;
  C.a = dampAng(C.a, (C.s * Math.PI) / 2, 5, dt);
  C.hz = damp(C.hz, C.hoof >= 0 ? 1 : 0, 5, dt);
  moveHorse(e, e.yaw, 0, dt);
  C.tick = Math.max(0, (C.tick || 0) - dt);
  relax(e, dt, { look: C.hoof < 0 ? -C.s * (0.25 + 0.15 * Math.sin(C.t * 0.6)) : 0, up: C.tick > 0 ? 0.3 : -0.12, ears: 0.1 });
  settle(e, dt, 'hfA');
  e.look = null;
  e.glo = Math.max(h.glo || 0, C.gl || 0) * cleanOf(h);
  if (C.hoof >= 0) {
    e.an.hf = C.hoof;
    ease(e, 'hfA', C.drop > 0 ? 0 : 1, 7, dt);
    if (C.drop > 0 && (C.drop -= dt) <= 0) {
      const n = [2, 0, 3, 1].find((i) => hoofOf(h)[i] > 0.12);
      if (n === undefined) {
        C.hoof = -1;
        C.drop = 0;
        addTrust(h, 1.5);
        UI.toast('All four feet are clean.');
        snd('quest');
        UI.careText();
      } else {
        C.hoof = n;
        C.s = n % 2 ? -1 : 1;
      }
    }
  } else ease(e, 'hfA', 0, 7, dt);
  C.sp = damp(C.sp || 0, (C.rub || 0) / Math.max(dt, 0.008) / Math.max(320, Math.min(SCR.w, SCR.h)), 34, dt);
  C.rub = 0;
  bristles(C.sp, C.grit || 0, dt);
  if (C.P && (C.pT = (C.pT || 0) - dt) < 0) C.P = null;
  G.p.v = 0;
}
/* where on the horse the finger is: forwards and up in withers heights */
function careRay(px, py) {
  const e = W.care.e,
    I = M4.inv(W.VP),
    nx = (px / SCR.w) * 2 - 1,
    ny = 1 - (py / SCR.h) * 2,
    un = (z) => {
      const w = I[3] * nx + I[7] * ny + I[11] * z + I[15];
      return [0, 1, 2].map((i) => (I[i] * nx + I[4 + i] * ny + I[8 + i] * z + I[12 + i]) / w);
    },
    a = un(-1),
    b = un(1),
    d = V3.norm(V3.sub(b, a)),
    r = [-Math.cos(e.yaw), 0, Math.sin(e.yaw)],
    off = 0.26 * e.sc * W.care.s,
    t = (off - V3.dot(V3.sub(a, [e.x, e.y, e.z]), r)) / V3.dot(d, r),
    P = V3.add(a, V3.mul(d, t)),
    Z = 1.55 * e.sc;
  return { P, f: ((P[0] - e.x) * Math.sin(e.yaw) + (P[2] - e.z) * Math.cos(e.yaw)) / Z, y: (P[1] - e.y) / Z };
}
function careRub(px, py, len) {
  const C = W.care;
  if (!C || C.hoof >= 0) return;
  const e = C.e,
    D = dirtOf(e.d),
    q = careRay(px, py),
    b = C.s > 0 ? 4 : 0;
  C.P = q.P;
  C.pT = 0.5;
  if (q.f < -0.72 || q.f > 1.0 || q.y < 0 || q.y > 1.45) return;
  const z = q.y < 0.52 ? 3 : q.f > 0.27 ? 0 : q.f < -0.1 ? 2 : 1,
    old = D[b + z];
  D[b + z] = Math.max(0, old - len * 0.0017);
  C.gl = Math.min(1, (C.gl || 0) + len * 0.0006);
  C.dn = (C.dn || 0) + len;
  C.rub = (C.rub || 0) + len;
  C.grit = damp(C.grit || 0, old > 0.05 ? 1 : 0, 4, 0.016);
  if (C.dn > 26) {
    C.dn = 0;
    if (old > 0.05)
      for (let i = 0; i < 3; i++)
        part(
          q.P[0],
          q.P[1],
          q.P[2],
          R1() * 1.4,
          -0.3 + Math.random() * 0.6,
          R1() * 1.4,
          0.035 + Math.random() * 0.03,
          [0.55, 0.44, 0.3],
          0.6,
          0.7,
          2,
        );
    else if (Math.random() < 0.4) hearts(q.P[0], q.P[1], q.P[2], 1);
    if (persOf(e.d) !== 'lazy' && Math.random() < 0.1) {
      C.tick = 0.8;
    }
  }
  if (old > 0 && D[b + z] === 0 && [0, 1, 2, 3].every((i) => D[b + i] === 0)) {
    snd('gate');
    hearts(e.x, e.y + 1.9, e.z, 5);
    UI.careText(D.every((v) => v < 0.03) ? 'Spotless. Now the hooves?' : 'This side is done. Try the other.');
  }
  UI.careBar();
}
function careSide() {
  const C = W.care;
  if (!C) return;
  C.hoof = -1;
  C.s *= -1;
  snd('step');
  UI.careText();
}
function careHoof() {
  const C = W.care;
  if (!C) return;
  if (C.hoof >= 0) {
    C.hoof = -1;
    UI.careText();
    return;
  }
  const n = [2, 0, 3, 1].find((i) => hoofOf(C.e.d)[i] > 0.12);
  if (n === undefined) return UI.careText('The hooves are already clean.');
  C.hoof = n;
  C.drop = 0;
  C.s = n % 2 ? -1 : 1;
  UI.careText('Tap to pick out each hoof.');
  snd('step');
}
function careTap() {
  const C = W.care;
  if (!C || C.hoof < 0 || C.drop > 0 || (C.e.an.hfA || 0) < 0.75 || (C.cd || 0) > W.t) return;
  C.cd = W.t + 0.16;
  const F = hoofOf(C.e.d),
    i = C.hoof,
    P = C.e.bones ? hoofAt(C.e, i) : [C.e.x, C.e.y + 0.4, C.e.z];
  F[i] = Math.max(0, F[i] - 0.26);
  snd('scrape');
  for (let k = 0; k < 7; k++)
    part(P[0], P[1], P[2], R1() * 2, 0.5 + Math.random(), R1() * 2, 0.03 + Math.random() * 0.03, [0.36, 0.26, 0.17], 0.7, 1, 7);
  C.jab = W.t + 0.12;
  if (F[i] <= 0.02) {
    F[i] = 0;
    C.drop = 0.55;
    snd('gate');
    ev('hoof');
  }
  UI.careBar();
}
const HOOFF = (i) => (i < 2 ? -0.502 : 0.385),
  hoofAt = (e, i, dy = 0) => HORSE.spot(e, [(i % 2 ? -1 : 1) * 0.088, HOOFF(i), 0.008 + dy], 28 + i);
function careCam(dt) {
  const C = W.care,
    e = C.e,
    tall = SCR.h > SCR.w,
    S = e.sc,
    k = C.hz,
    a = e.yaw + Math.PI + Math.PI - C.a,
    D = (tall ? Math.max(4.35, (2.84 * SCR.h) / SCR.w) : 3.5) * S,
    mid_ = 0.22 * S,
    r = [Math.sin(e.yaw - C.a), 0, Math.cos(e.yaw - C.a)];
  const eye = [e.x + r[0] * D, e.y + 1.55 * S, e.z + r[2] * D],
    tgt = [e.x + Math.sin(e.yaw) * mid_, e.y + (tall ? 0.92 : 0.95) * S, e.z + Math.cos(e.yaw) * mid_];
  if (C.hoof >= 0 && e.bones) {
    const h = hoofAt(e, C.hoof);
    C.h = C.h ? C.h.map((v, i) => damp(v, h[i], 8, dt)) : h;
  }
  if (k > 0.01 && C.h) {
    const h = C.h,
      sd = C.s,
      bx = -Math.sin(e.yaw),
      bz = -Math.cos(e.yaw),
      rx = -Math.cos(e.yaw) * sd,
      rz = Math.sin(e.yaw) * sd,
      q = tall ? 1.35 : 1.0,
      E = [h[0] + rx * q * 0.8 + bx * q * 0.75, h[1] + 0.62, h[2] + rz * q * 0.8 + bz * q * 0.75];
    for (let i = 0; i < 3; i++) {
      eye[i] = lerp(eye[i], E[i], k);
      tgt[i] = lerp(tgt[i], h[i] + (i === 1 ? 0.06 : 0), k);
    }
  }
  eye[1] = Math.max(eye[1], hAt(eye[0], eye[2]) + 0.3);
  cam.eye = eye;
  cam.tgt = tgt;
  cam.fov = damp(cam.fov, tall ? 1.02 : 0.82, 6, dt);
  W.fx = [e.x, e.y + 1.2, e.z];
}
/* the well and the trough */
function drawWater() {
  busy(
    'pull',
    () => {
      G.bucket = 1;
      snd('pour');
      UI.toast('Carry it to the trough by the stable');
    },
    { at: [WELL[0], WELL[1], 1.35] },
  );
}
function pourWater() {
  busy(
    'open',
    () => {
      G.bucket = 0;
      G.trough = Math.min(100, (G.trough || 0) + 34);
      snd('pour');
      puff(TROUGH[0], HOME_Y + 0.6, TROUGH[1], 8, 0.25, [0.85, 0.96, 1]);
      ev('water');
      UI.toast(G.trough > 95 ? 'The trough is full. The horses will come and drink.' : `The trough is ${Math.round(G.trough)}% full`);
      save();
    },
    { at: [TROUGH[0], TROUGH[1], 1.25] },
  );
}

/* ---------- the lasso ---------- */
const ledEnt = () => (G.led ? entOf(G.led) : null);
function lassoBtn() {
  const e = W.ride;
  if (!e || W.mode !== 'play' || W.race || W.busy) return;
  const L = W.lasso;
  if (!L) {
    if (e.harn) return UI.toast('Unhitch the wagon first');
    if (!e.d.reg) return UI.toast(`Register ${e.d.name} at a stable first`);
    if (G.horses.some((h) => !h.reg)) return UI.toast('One new horse at a time. Take the last one to a stable first.');
    W.lasso = { st: 'whirl', t: 0, r: 0, tgt: null, far: 0 };
    snd('rope');
    UI.tip('lasso', 'Get close to a wild horse. Throw when the ring closes on it.');
    UI.dirty = 1;
    return;
  }
  if (L.st !== 'whirl') return;
  if (!L.tgt) {
    W.lasso = null;
    UI.dirty = 1;
    return UI.toast('You coil the rope');
  }
  const d = Math.hypot(L.tgt.x - e.x, L.tgt.z - e.z);
  L.ok = L.r > 0.62 && L.r < 0.97 && d < 23;
  L.st = 'fly';
  L.t = 0;
  L.T = 0.22 + d * 0.013;
  L.from = null;
  snd('throw');
}
function lassoStep(dt) {
  const L = W.lasso,
    P = W.pr,
    set = (p, w) => {
      P.rh = P.rh || { p, w: 0 };
      P.rh.p = p;
      P.rh.w = damp(P.rh.w, w, 12, dt);
    };
  if (!L) {
    if (P.rh && !W.tug) {
      P.rh.w = damp(P.rh.w, 0, 12, dt);
      if (P.rh.w < 0.01) P.rh = null;
    }
    return;
  }
  const e = W.ride;
  if (!e || (e.air && 0) || W.race || W.mode === 'tame') {
    W.lasso = null;
    UI.dirty = 1;
    return;
  }
  L.t += dt;
  L.w = (L.w || 0) + dt * 8.5;
  if (L.st === 'whirl') {
    set([-0.2 + 0.07 * Math.sin(L.w), 1.8, 0.06 + 0.07 * Math.cos(L.w)], 1);
    if ((L.s = (L.s || 0) + dt) > 0.74) {
      L.s = 0;
      snd('rope');
    }
    let b = 1e9,
      t = null;
    for (const o of W.horses)
      if (o.wild && !o.d.foal) {
        const dx = o.x - e.x,
          dz = o.z - e.z,
          d = Math.hypot(dx, dz),
          a = Math.min(Math.abs(angDiff(e.yaw, Math.atan2(dx, dz))), Math.abs(angDiff(cam.yaw, Math.atan2(dx, dz))));
        if (d > 27 || a > 1.0) continue;
        const q = d + a * 14 - (o === L.tgt ? 7 : 0);
        if (q < b) {
          b = q;
          t = o;
        }
      }
    if (t !== L.tgt) {
      L.tgt = t;
      L.r = 0;
    }
    if (t) {
      L.r += dt / 1.12;
      if (L.r > 1) L.r -= 1;
      L.far = 0;
    } else {
      L.far += dt;
      if (L.far > 14) {
        W.lasso = null;
        UI.dirty = 1;
      }
    }
    return;
  }
  set([-0.14, 1.34, 0.52], 1);
  if (L.st === 'fly' && L.t >= L.T) {
    const o = L.tgt;
    if (!W.horses.includes(o)) {
      W.lasso = null;
      return;
    }
    if (L.ok) return startTug(o);
    L.st = 'back';
    L.t = 0;
    o.aw = Math.min(1, o.aw + 0.4);
    snd('refuse');
    UI.toast('Wide. Throw when the ring is at its smallest.');
  }
  if (L.st === 'back' && L.t > 0.7) {
    L.st = 'whirl';
    L.t = 0;
    L.r = 0;
  }
}
function startTug(o) {
  const e = W.ride,
    d = Math.hypot(o.x - e.x, o.z - e.z),
    w = o.d.wild;
  W.lasso = null;
  W.mode = 'tug';
  In.hold = 0;
  o.ai = 'roped';
  o.do = null;
  o.aw = 0;
  W.tug = {
    e: o,
    calm: Math.min(24, (o.lure || 0) * 8),
    s: 40,
    zc: 55,
    zw: clamp(13 + statOf(e.d, 'str') * 0.1 - w * 4, 9, 24),
    R: clamp(d, 8, 17),
    t: 0,
    kick: 1.6,
    sg: 0,
    w,
    over: 0,
    slack: 0,
    dir: Math.random() < 0.5 ? 1 : -1,
    len: 0.001,
  };
  e.gal = 0;
  snd('neigh', 1);
  cam.shake = 0.3;
  UI.tug(true);
}
function tugStep(dt) {
  const T = W.tug,
    o = T.e,
    e = W.ride,
    w = T.w,
    P = W.pr;
  if (!e || !W.horses.includes(o)) return endTug();
  T.t += dt;
  T.len = Math.min(1, T.len + dt * 4);
  T.kick -= dt;
  if (T.kick < 0) {
    T.kick = 1.7 + Math.random() * 1.5 - w * 0.3;
    T.sg = 0.42;
    T.dir *= Math.random() < 0.45 ? -1 : 1;
    cam.shake = 0.2;
    puff(o.x, o.y, o.z, 7, 0.5);
    if (Math.random() < 0.35) snd('neigh', 0.4);
  }
  T.sg = Math.max(0, T.sg - dt);
  T.s = clamp(T.s + ((In.hold ? 44 : -40) + (T.sg > 0 ? 34 + w * 34 : 0) * (1 - T.calm / 160)) * dt, 0, 100);
  T.zc = 54 + 13 * Math.sin(T.t * 0.75) + 7 * Math.sin(T.t * 1.9 + 1);
  T.in = Math.abs(T.s - T.zc) < T.zw;
  T.calm = clamp(T.calm + (T.in ? 8.8 - w * 2.6 : -3) * dt, 0, 100);
  T.over = T.s >= 99.5 ? T.over + dt : Math.max(0, T.over - dt * 2);
  T.slack = T.s < 2 ? T.slack + dt : 0;
  learn(e.d, 'str', dt * 0.012);
  const k = 1 - T.calm / 100,
    dx = o.x - e.x,
    dz = o.z - e.z,
    d = Math.hypot(dx, dz) || 1,
    a = Math.atan2(dx, dz),
    y = a + T.dir * lerp(1.9, 1.15, k),
    R = lerp(4.6, T.R, k) + (T.s < 30 ? 1 : 0);
  moveHorse(o, y, 1.4 + 7.2 * k + (T.sg > 0 ? 2 : 0), dt);
  {
    const X = o.x - e.x,
      Z = o.z - e.z,
      D = Math.hypot(X, Z) || 1;
    if (D > R) {
      const q = damp(D, R, 9, dt) / D;
      o.x = e.x + X * q;
      o.z = e.z + Z * q;
    }
  }
  relax(o, dt, { up: 0.8 * k, ears: k, pitch: T.sg > 0 ? 0.3 * k : 0, look: -T.dir * 0.35 });
  settle(o, dt);
  hoofs(o);
  o.near = true;
  moveHorse(e, a, 0, dt);
  relax(e, dt, { up: 0.4, ears: 0.2 });
  const p = G.p;
  p.x = e.x;
  p.y = e.y;
  p.z = e.z;
  p.v = 0;
  p.yaw = e.yaw;
  const h = T.s / 100;
  P.rh = P.rh || { w: 0 };
  P.lh = P.lh || { w: 0 };
  P.rh.p = [-0.1, 1.12, 0.46 - h * 0.2];
  P.lh.p = [0.02, 1.1, 0.34 - h * 0.2];
  P.rh.w = damp(P.rh.w, 1, 12, dt);
  P.lh.w = damp(P.lh.w, 1, 12, dt);
  P.an.ride = 1;
  P.an.lean = damp(P.an.lean, -0.05 - h * 0.22, 8, dt);
  P.an.roll = damp(P.an.roll, 0, 8, dt);
  P.an.look = damp(P.an.look, 0, 6, dt);
  if (T.over > 0.5) {
    o.ai = 'flee';
    o.aiT = 6;
    o.fy = a;
    o.aw = 1;
    snd('snap');
    cam.shake = 0.5;
    UI.toast('The rope snapped! Ease off when the marker climbs.');
    return endTug();
  }
  if (T.slack > 2.8) {
    o.ai = 'flee';
    o.aiT = 5;
    o.fy = a;
    o.aw = 1;
    snd('fail');
    UI.toast('It slipped the loop. Keep some tension on.');
    return endTug();
  }
  if (T.calm >= 100) roped(o);
}
function endTug() {
  W.mode = 'play';
  W.tug = null;
  In.hold = 0;
  W.pr.lh = null;
  UI.tug(false);
}
function roped(e) {
  endTug();
  const d = e.d;
  d.id = G.nid++;
  if (!d.name) d.name = freeName();
  d.trust = d.leg ? 6 : Math.round(16 - d.wild * 9);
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
  G.tamed++;
  G.led = d.id;
  e.ai = 'follow';
  ev('tame');
  ev('rope');
  noteBook(d, 3);
  UI.sel = d.id;
  snd('win');
  hearts(e.x, e.y + 2, e.z, 12);
  UI.banner(`You roped ${d.name}`, `${RARITY[d.rar]} ${d.coat.n.toLowerCase()} ${d.leg ? '' : d.bn}. Lead it to any stable to register.`);
  UI.dirty = 1;
  save();
}

/* ---------- the wagon ---------- */
const cartOn = (e) => W.cart && W.cart.hit && W.cart.hit === e;
function newCart() {
  const c = G.cart || (G.cart = { x: WAGONPARK[0], z: WAGONPARK[1], yaw: 0.5 });
  W.cart = {
    x: c.x,
    z: c.z,
    y: groundAt(c.x, c.z),
    yaw: c.yaw,
    pitch: -0.12,
    roll: 0,
    spin: 0,
    load: G.haul ? G.haul.c : 0,
    hop: 0,
    bob: 0,
    hit: null,
  };
}
const shaft = (e) => 1.78 + 0.92 * e.sc;
function placeCart(e) {
  const C = W.cart,
    L = shaft(e);
  C.yaw = e.yaw;
  C.x = e.x - Math.sin(e.yaw) * L;
  C.z = e.z - Math.cos(e.yaw) * L;
  C.y = groundAt(C.x, C.z, e.y + 1);
}
function hitch() {
  const e = W.ride,
    h = e && e.d;
  if (!e) return UI.toast('Ride a strong horse up to the shafts to hitch it');
  if (h.trust < 45) return UI.toast(`${h.name} needs 45 trust to pull the wagon`);
  if (statOf(h, 'str') < 35) return UI.toast(`${h.name} needs 35 Strength. Try a Cob, a Frostmane or a Charger.`);
  UI.fade(() => {
    e.harn = 1;
    e.v = 0;
    W.cart.hit = e;
    W.lasso = null;
    const C = W.cart,
      L = shaft(e);
    e.yaw = C.yaw;
    e.x = C.x + Math.sin(C.yaw) * L;
    e.z = C.z + Math.cos(C.yaw) * L;
    e.y = groundAt(e.x, e.z);
    e.fl0 = undefined;
    e.look = null;
    cam.yaw = e.yaw;
    snd('build');
    UI.dirty = 1;
    UI.tip('wagon', 'Take it steady. Bumps and hard turns damage the load, and wagons cannot swim or jump.');
  });
}
function unhitch() {
  const C = W.cart;
  if (!C || !C.hit) return;
  const e = C.hit;
  e.harn = 0;
  e.look = null;
  C.hit = null;
  W.pr.bench = null;
  e.x += Math.sin(e.yaw) * 1.2;
  e.z += Math.cos(e.yaw) * 1.2;
  e.fl0 = undefined;
  saveCart();
  snd('mount');
  UI.dirty = 1;
}
function saveCart() {
  const C = W.cart;
  if (C) G.cart = { x: C.x, z: C.z, yaw: C.yaw };
}
const cartMax = (e) => {
  const C = W.cart;
  return 10.4 - (C.load || 0) * 0.62 * (1.25 - clamp(statOf(e.d, 'str') / 100, 0, 1));
};
function cartStep(dt) {
  const C = W.cart;
  if (!C) return;
  const e = C.hit;
  if (e && !W.horses.includes(e)) {
    C.hit = null;
    W.pr.bench = null;
    return;
  }
  C.pitch0 = 0;
  if (!e) {
    C.y = damp(C.y, groundAt(C.x, C.z, C.y + 1), 8, dt);
    C.pitch = damp(C.pitch, -0.17 + Math.atan(slopeAt(C.x, C.z, Math.sin(C.yaw), Math.cos(C.yaw))), 5, dt);
    C.hop = 0;
    return;
  }
  const L = shaft(e),
    ox = C.x,
    oz = C.z;
  let dx = e.x - C.x,
    dz = e.z - C.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d > L + 6) return placeCart(e);
  let y = Math.atan2(dx, dz);
  const q = angDiff(e.yaw, y);
  if (Math.abs(q) > 0.85) y = e.yaw + Math.sign(q) * 0.85;
  C.x = e.x - Math.sin(y) * L;
  C.z = e.z - Math.cos(y) * L;
  push(C, 0.75);
  railing(C, 0.97);
  const ty = angDiff(C.yaw, y);
  C.yaw = y;
  const mv = (C.x - ox) * Math.sin(y) + (C.z - oz) * Math.cos(y);
  C.spin += mv / 0.62;
  const c = Math.cos(y),
    s = Math.sin(y),
    gl = groundAt(C.x + c * 0.9, C.z - s * 0.9, C.y + 1.2),
    gr = groundAt(C.x - c * 0.9, C.z + s * 0.9, C.y + 1.2),
    g = (gl + gr) / 2,
    vy = (g - (C.g0 ?? g)) / dt,
    acc = Math.abs(vy - (C.vy0 || 0));
  C.g0 = g;
  C.vy0 = damp(C.vy0 || 0, vy, 10, dt);
  C.y = damp(C.y, g, 18, dt);
  if (Math.abs(C.y - g) > 0.5) C.y = g;
  C.roll = damp(C.roll, clamp(Math.atan((gl - gr) / 1.8), -0.4, 0.4), 9, dt);
  C.pitch = damp(C.pitch, clamp(Math.atan2(e.y - C.y, L), -0.5, 0.5), 10, dt);
  const off = !onRoad(C.x, C.z) && bridgeAt(C.x, C.z) < -50,
    bump = (off ? 0.01 : 0.003) * e.v;
  C.hop = damp(C.hop, Math.min(0.09, acc * 0.004 + bump * 0.25), 8, dt);
  C.bob = Math.sin(W.t * 17) * bump * 0.1;
  if (e.v > 1) {
    C.cr = (C.cr || 0) + e.v * dt;
    if (C.cr > 5.2) {
      C.cr = 0;
      snd('creak', clamp(e.v / 9, 0.3, 1));
    }
    if (e.v > 3 && Math.random() < dt * 3) puff(C.x, C.y, C.z, 1, 0.3);
  }
  if (G.haul && C.load) {
    const hurt =
      Math.max(0, acc - 6) * 0.00025 +
      Math.max(0, Math.abs(ty) / dt - 1.1) * 0.0004 * e.v * dt * 60 * 0.2 +
      (off ? Math.max(0, e.v - 7) * 0.0016 * dt : 0);
    G.haul.cond = Math.max(0.4, G.haul.cond - hurt);
  }
}
/* work for the wagon: a few loads at each station, new ones every day */
function haulOffers(id) {
  const r = rng(G.days * 53 + id.charCodeAt(0) * 7 + id.length * 31 + 3),
    all = ['home', ...STATIONS.filter((s) => G.st.includes(s.id)).map((s) => s.id)].filter((x) => x !== id),
    out = [];
  if (!all.length) return out;
  for (let i = 0; i < 3; i++) {
    const to = all[Math.floor(r() * all.length)],
      c = 2 + Math.floor(r() * (i ? 5 : 2)),
      n = GOODS[Math.floor(r() * GOODS.length)],
      a = stp(id),
      b = stp(to),
      d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!out.some((o) => o.n === n))
      out.push({ to, c, n, d: Math.round(d), pay: Math.round((22 + d * 0.062) * (1 + c * 0.4)), need: 24 + c * 6 });
  }
  return out;
}
const cartHere = () => W.cart && Math.hypot(W.cart.x - G.p.x, W.cart.z - G.p.z) < 60,
  placeName = (id) => (id === 'home' ? 'Larkmeadow' : STATIONS.find((s) => s.id === id).name);
function takeHaul(id, i) {
  const o = haulOffers(id)[i];
  if (!o || G.haul || !cartHere()) return;
  G.haul = { ...o, from: id, cond: 1, i };
  G.hd = G.hd || {};
  G.hd[id + G.days + '_' + i] = 1;
  W.cart.load = o.c;
  snd('build');
  UI.toast(`Loaded ${o.n} for ${placeName(o.to)}`);
  UI.dirty = 1;
  save();
}
function haulCheck() {
  const H_ = G.haul;
  if (!H_ || !W.cart) return;
  const s = stp(H_.to);
  if (Math.hypot(G.p.x - s[0], G.p.z - s[1]) > (H_.to === 'home' ? 50 : 44) || !cartHere()) return;
  const pay = Math.round(H_.pay * (0.3 + 0.7 * H_.cond)),
    h = activeHorse();
  G.haul = null;
  W.cart.load = 0;
  give('bits', pay);
  if (h) {
    learn(h, 'str', 0.5 + H_.c * 0.12);
    addTrust(h, 3);
  }
  ev('haul');
  snd('win');
  UI.banner(
    `Delivered to ${placeName(H_.to)}`,
    `${H_.n[0].toUpperCase() + H_.n.slice(1)}, ${Math.round(H_.cond * 100)}% sound. ${pay} bits.`,
  );
  save();
}
const makeGear = (k) => {
  const g = GEAR[k];
  if (G.gear[k] || !canPay(g.cost) || G.b.workshop < g.need) return false;
  pay(g.cost);
  G.gear[k] = 1;
  if (k === 'wagon') {
    newCart();
  }
  snd('build');
  UI.banner(
    g.n,
    k === 'lasso'
      ? 'Mount up, then use the Lasso button near a wild horse.'
      : 'It is parked by the workshop. Ride up to the shafts to hitch.',
  );
  ev('gear:' + k);
  checkQuests();
  save();
  return true;
};

/* ---------- ropes, reins, bolts ---------- */
const sag = (a, b, d, n = 9) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - d * 4 * t * (1 - t), lerp(a[2], b[2], t)];
  });
const ROPE = [0.86, 0.74, 0.5],
  DARKL = [0.24, 0.16, 0.12];
function lifeTubes() {
  const T = [],
    P = W.pr,
    hand = (i) => (P.hand && !P.hide ? P.hand[i] : [G.p.x, G.p.y + 1, G.p.z]),
    noose = (e) => {
      const L = [];
      for (let i = 0; i <= 12; i++) L.push(HORSE.collar(e, i));
      T.push({ pts: L, r: 0.017, c: ROPE });
      return HORSE.collar(e, 8);
    };
  const ring = (c, r, w, tilt) => {
    const L = [],
      a = [Math.cos(w), 0, -Math.sin(w)],
      n = V3.norm([Math.sin(w) * tilt, 1, Math.cos(w) * tilt]),
      b = V3.cross(n, a);
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * TAU;
      L.push([0, 1, 2].map((k) => c[k] + (a[k] * Math.cos(t) + b[k] * Math.sin(t)) * r));
    }
    T.push({ pts: L, r: 0.015, c: ROPE });
    return L[0];
  };
  if (W.bolt) T.push({ pts: W.bolt.pts, r: W.bolt.r, c: [0.92, 0.96, 1], glow: 1 });
  const L = W.lasso;
  if (L) {
    const h = hand(1);
    if (L.st === 'whirl') {
      const c = [h[0], h[1] + 0.42, h[2]],
        q = ring(c, 0.72 + 0.06 * Math.sin(L.w * 0.5), L.w, 0.3);
      T.push({ pts: sag(h, q, -0.1, 6), r: 0.013, c: ROPE });
    } else if (L.tgt && L.tgt.bones) {
      const u = L.st === 'fly' ? clamp(L.t / L.T, 0, 1) : 1 - clamp(L.t / 0.7, 0, 1),
        n = HORSE.collar(L.tgt, 3),
        miss = L.ok ? 0 : 1.6,
        c = [
          lerp(h[0], n[0] + miss, u),
          lerp(h[1] + 0.5, n[1] - (L.st === 'back' ? 1.3 * u : 0), u) + Math.sin(u * Math.PI) * 1.4,
          lerp(h[2], n[2], u),
        ],
        q = ring(c, lerp(0.7, 0.5, u), L.w, 0.15);
      T.push({ pts: sag(h, q, 0.5 * u, 10), r: 0.014, c: ROPE });
    }
  }
  if (W.tug && W.tug.e.bones) {
    const t = noose(W.tug.e),
      h = hand(1);
    T.push({ pts: sag(h, t, lerp(1.0, 0.02, clamp(W.tug.s / 55, 0, 1)), 12), r: 0.016, c: ROPE });
    T.push({ pts: [h, hand(0)], r: 0.014, c: ROPE });
  }
  const led = ledEnt();
  if (led && led.bones && (led._d || 0) < 60) {
    const t = noose(led),
      h = W.ride && W.ride.bones ? HORSE.spot(W.ride, [0, 0.1, 1.07], 1) : hand(1),
      d = Math.hypot(h[0] - t[0], h[2] - t[2]);
    if (d < 15) T.push({ pts: sag(h, t, clamp(0.9 - d * 0.1, 0.05, 0.8), 11), r: 0.015, c: ROPE });
  }
  if (G && G.gear && G.gear.lasso && W.ride && W.ride.bones && !W.ride.harn && !L && !W.tug && W.ride.saddle) {
    const K = [],
      e = W.ride;
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU * 3;
      K.push(HORSE.spot(e, [0.205 + 0.006 * Math.sin(i * 1.7), 0.115 + Math.sin(a) * 0.055, 0.905 + Math.cos(a) * 0.072], 1));
    }
    T.push({ pts: K, r: 0.011, c: ROPE });
  }
  const C = W.cart;
  if (C && C.hit && C.hit.bones && C.bones) {
    const e = C.hit,
      B = C.bones.subarray(0, 16);
    for (const m of [1, -1]) {
      T.push({ pts: sag(HORSE.spot(e, [m * -0.2, -0.42, 0.72], 0), M4.pt(B, m * 0.5, 0.92, 1.04), 0.02, 4), r: 0.014, c: DARKL });
      const b = HORSE.bitOf(e, -m),
        r = HORSE.spot(e, [-m * 0.07, -0.045, 1.02], 1);
      T.push({ pts: [...sag(hand(m > 0 ? 0 : 1), r, 0.07, 7), ...sag(r, b, 0.03, 5).slice(1)], r: 0.009, c: DARKL });
    }
  }
  return T;
}

/* everything above, once a frame */
let bodyT = 0;
function lifeStep(dt, paused) {
  for (const q of W.later) q.t -= dt;
  const due = W.later.filter((q) => q.t <= 0);
  W.later = W.later.filter((q) => q.t > 0);
  due.forEach((q) => q.fn());
  wxStep(dt);
  const p = G.p,
    e = W.ride;
  bodyT += dt;
  if (bodyT > 0.25) {
    for (const h of W.horses) h.d0 = Math.hypot(h.x - p.x, h.z - p.z);
    bodyStep(bodyT);
    bodyT = 0;
    const old = W.t - 90,
      k = W.wx.rain > 0.3 || W.wx.snow > 0.3 ? 0.985 : 0.998;
    for (const q of W.prints) {
      if (q[7] < old) q[5] *= 0.96;
      q[5] *= k;
    }
    if (W.prints.length && W.prints[0][5] < 0.02 && W.prints.length < 300) W.prints.shift();
  }
  if (!paused) lassoStep(dt);
  cartStep(dt);
  W.pr.bench = cartOn(e) ? W.cart : null;
  W.pr.carry = G.bucket && !e && W.mode === 'play' && !W.busy ? 1 : 0;
  if (e) G.bucket = 0;
  if (e && e.hopT > 0) {
    e.hopT -= dt;
    e.x += -Math.cos(e.yaw) * -e.sdir * 3.4 * dt;
    e.z += Math.sin(e.yaw) * -e.sdir * 3.4 * dt;
  }
  if (
    e &&
    !paused &&
    e.v > 4.5 &&
    W.mode === 'play' &&
    !W.race &&
    W.wx.rain < 0.3 &&
    GROUND[tAt(e.x, e.z) * 4 + 3] > 80 &&
    !onRoad(e.x, e.z)
  ) {
    W.birdT -= dt;
    if (W.birdT < 0) {
      W.birdT = 26 + Math.random() * 40;
      const x = e.x + Math.sin(e.yaw) * 8 + R1() * 6,
        z = e.z + Math.cos(e.yaw) * 8 + R1() * 6;
      flushBirds(x, z);
      shy(e, x, z);
    }
  }
  for (const b of W.birds) {
    b.t += dt;
    b.ph += dt * 17 * (b.slow || 1);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vy = damp(b.vy, 1.4, 0.5, dt);
  }
  if (W.birds.length) W.birds = W.birds.filter((b) => b.t < 9);
  const led = ledEnt();
  if (G.led && !horseById(G.led)) G.led = null;
  if (led && led.ai !== 'follow' && led.ai !== 'train' && !led.do && W.mode === 'play' && led !== e) led.ai = 'follow';
}
function lifeItems(I, hd) {
  for (const b of W.birds)
    I.push({
      m: MESH[(b.m || (b.c ? 'finch' : 'bird')) + (Math.sin(b.ph) > 0 ? 'U' : 'D')],
      x: b.x,
      y: b.y,
      z: b.z,
      rot: Math.atan2(b.vx, b.vz),
      s: b.s || 1,
      t: b.c,
    });
  if (hd < 170) I.push({ m: MESH.pool, x: TROUGH[0], y: HOME_Y + 0.24 + 0.34 * clamp((G.trough || 0) / 100, 0, 1), z: TROUGH[1], rot: 0 });
  const C = W.care;
  if (C && C.P && C.hoof < 0) {
    const r = [-Math.cos(C.e.yaw) * C.s, Math.sin(C.e.yaw) * C.s];
    I.push({ m: MESH.brush, x: C.P[0], y: C.P[1], z: C.P[2], rot: Math.atan2(r[0], r[1]), s: 1.15 });
  }
  if (C && C.hoof >= 0 && C.e.bones && C.hz > 0.4) {
    const F = hoofOf(C.e.d)[C.hoof],
      n = Math.ceil(F / 0.26);
    if (!C.drop) {
      const j = (C.jab || 0) > W.t ? 0 : 0.1,
        q = hoofAt(C.e, C.hoof, -0.02);
      I.push({ m: MESH.hpick, x: q[0] + 0.03, y: q[1] + 0.12 + j, z: q[2] + 0.03, rot: C.e.yaw + 1, s: 1 });
      for (let i = 0; i < n; i++) {
        const a = i * 1.7,
          u = HORSE.spot(
            C.e,
            [(C.hoof % 2 ? -1 : 1) * 0.088 + Math.sin(a) * 0.02, HOOFF(C.hoof) + Math.cos(a) * 0.022, -0.004],
            28 + C.hoof,
          );
        I.push({ m: MESH.clod, x: u[0], y: u[1], z: u[2], rot: i, s: 1 });
      }
    }
  }
}
