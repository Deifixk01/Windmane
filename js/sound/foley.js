'use strict';
/* foley.js — hoofbeats, a herd going by, and a brush on a coat. All of it is struck and scraped noise, worked out once when the sound starts, so nothing rings like a note. */

/* How loud horses' steps are: every horse and every ground, with their splashes, landings and the far-off herd. 1 is full, .5 is half, 0 is silent */
const HOOFVOL = 0.5;

/* What a hoof meets. knock: Hz, how long it rings, level; thump: Hz, delay, fade, level; body: Hz, fade, level; grit: Hz, fade, level; heel after toe: delay, level */
const GROUNDS = {
  road: [1030, 0.0072, 1.0, 120, 0.013, 0.017, 0.92, 270, 0.0125, 1.85, 3300, 0.0135, 0.6, 0.027, 0.26],
  turf: [650, 0.008, 0.62, 104, 0.013, 0.02, 0.95, 285, 0.0155, 1.7, 2700, 0.022, 0.32, 0.024, 0.22],
  snow: [470, 0.006, 0.14, 94, 0.012, 0.026, 0.6, 420, 0.034, 1.25, 2300, 0.042, 0.4, 0.036, 0.4],
  wood: [800, 0.0115, 1.1, 172, 0.004, 0.03, 0.5, 420, 0.017, 1.1, 2700, 0.011, 0.32, 0.058, 0.46],
  stone: [1130, 0.008, 1.0, 128, 0.008, 0.018, 0.55, 430, 0.013, 1.2, 3500, 0.012, 0.42, 0.024, 0.34],
};
const STEPS = 7,
  TAKES = 5;
/* the ground anywhere between deep snow (-1), turf (0) and a hard road (1) */
const groundMix = (x) => {
  const a = x < 0 ? GROUNDS.snow : GROUNDS.road,
    k = Math.abs(x),
    t = GROUNDS.turf;
  return t.map((v, i) => (i === 0 || i === 3 || i === 7 || i === 10 ? v * (a[i] / v) ** k : lerp(v, a[i], k)));
};
/* one hoof coming down */
function hoofWave(P, sr, r) {
  const n = Math.ceil(sr * 0.21),
    out = new Float32Array(n),
    w = () => r() * 2 - 1,
    v = (a) => 1 + (r() * 2 - 1) * a;
  const add = (c, lv, at) => {
    /* level is set by the loudest hundredth of a second */ const m = Math.ceil(sr * 0.01);
    let s = 0,
      b = 1e-9;
    for (let i = 0; i < n; i++) {
      s += c[i] * c[i] - (i >= m ? c[i - m] ** 2 : 0);
      if (s > b) b = s;
    }
    const g = lv / Math.sqrt(b / m),
      o = Math.round(at * sr);
    for (let i = 0; i + o < n; i++) out[i + o] += c[i] * g;
  };
  const reson = (f, ring, burst) => {
    const c = new Float32Array(n),
      q = Math.exp(-1 / (ring * sr)),
      a1 = 2 * q * Math.cos((TAU * f) / sr),
      a2 = -q * q,
      B = burst * sr;
    let y1 = 0,
      y2 = 0;
    for (let i = 0; i < n; i++) {
      const e = i < B ? w() * Math.sin((Math.PI * (i + 0.5)) / B) : 0,
        y = e + a1 * y1 + a2 * y2;
      y2 = y1;
      y1 = y;
      c[i] = y;
    }
    return c;
  };
  const breath = (f, wide, rise, fade, rough) => {
    const c = new Float32Array(n),
      k1 = 1 - Math.exp((-TAU * f * wide) / sr),
      k2 = 1 - Math.exp((-TAU * f) / wide / sr);
    let l = 0,
      l2 = 0,
      h = 0,
      g = 1;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      l += (w() - l) * k1;
      l2 += (l - l2) * k1;
      h += (l2 - h) * k2;
      if (rough && i % 24 === 0) g = 1 - rough + rough * 2.6 * r() ** 2;
      c[i] = (l2 - h) * (1 - Math.exp(-t / rise)) * Math.exp(-t / fade) * g;
    }
    return c;
  };
  const strike = (lv, at, low) => {
    const f = P[0] * v(0.07) * low;
    add(reson(f, P[1] * v(0.15), 0.0032), P[2] * lv * v(0.12), at);
    add(reson(f * (1.52 + r() * 0.2), P[1] * 0.7, 0.0024), P[2] * lv * 0.18, at);
    add(breath(P[7] * v(0.1), 1.9, 0.006, P[8] * v(0.12), 0), P[9] * lv * v(0.1), at + 0.0015);
  };
  strike(1, 0, 1);
  strike(P[14] * v(0.25), P[13] * v(0.16), 0.86);
  {
    const c = new Float32Array(n),
      f = P[3] * v(0.08);
    let ph = r() * 0.6;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      ph += (TAU * f * (0.8 + 0.28 * Math.exp(-t / 0.03))) / sr;
      c[i] = Math.sin(ph) * (1 - Math.exp(-t / P[4])) ** 2 * Math.exp(-t / P[5]);
    }
    add(c, P[6] * v(0.1), 0.003);
  }
  add(breath(P[10] * v(0.1), 2.3, 0.0016, P[11] * v(0.15), 0.7), P[12] * v(0.15), 0);
  /* the same loudness for every take, and no click at either end */
  let e = 0;
  const m = Math.ceil(sr * 0.06);
  for (let i = 0; i < m; i++) e += out[i] ** 2;
  e = 0.16 / Math.sqrt(e / m);
  for (let i = 0; i < n; i++) out[i] *= e * Math.min(1, i / (sr * 0.0004)) * Math.min(1, (n - i) / (sr * 0.03));
  return out;
}

/* ---------- playing it ---------- */
/* W: the finished waves by ground; L: the same as buffers for the sound engine that is running now */
const Fol = { W: {}, L: {}, todo: null, last: {}, beat: 0, herd: null, brush: null, r: rng(2024) };
function foleyStart(c) {
  const sr = c.sampleRate;
  if (Fol.sr !== sr) {
    Fol.sr = sr;
    Fol.W = {};
    Fol.todo = [];
    for (let k = 0; k < TAKES; k++) {
      for (const i of [3, 6, 0, 5, 4, 2, 1]) Fol.todo.push(['g' + i, () => hoofWave(groundMix(i / 3 - 1), sr, Fol.r)]);
      for (const n of ['wood', 'stone']) Fol.todo.push([n, () => hoofWave(GROUNDS[n], sr, Fol.r)]);
      if (!k) Fol.todo.push(['brush', () => brushWave(sr, Fol.r)]);
      if (k === 2) Fol.todo.push(['herd', () => herdWave(sr, Fol.r)]);
    }
  }
  Fol.L = {};
  for (const k in Fol.W) for (const w of Fol.W[k]) keep(c, k, w);
  Fol.herd = Fol.brush = null;
  Fol.beat = 0;
}
function keep(c, k, w) {
  const b = c.createBuffer(1, w.length, c.sampleRate);
  b.getChannelData(0).set(w);
  (Fol.L[k] = Fol.L[k] || []).push(b);
}
/* one wave at a time, so nothing stutters while they are made */
function foleyTick(now) {
  if (!Fol.todo || !Fol.todo.length || !Snd.ctx || (!now && (Fol.n = (Fol.n || 0) + 1) % 2)) return;
  const [k, f] = Fol.todo.shift(),
    w = f();
  (Fol.W[k] = Fol.W[k] || []).push(w);
  keep(Snd.ctx, k, w);
}
function take(k) {
  let L = Fol.L[k];
  while (!L && Fol.todo && Fol.todo.length) {
    foleyTick(1);
    L = Fol.L[k];
  }
  if (!L) return null;
  let i = Math.floor(Math.random() * L.length);
  if (i === Fol.last[k]) i = (i + 1) % L.length;
  Fol.last[k] = i;
  return L[i];
}
/* bristles through hair: a soft hush with a little grain in it, over the hollow sound of a big warm body. It loops */
function brushWave(sr, r) {
  const n = Math.ceil(sr * 1.7),
    o = new Float32Array(n),
    m = Math.ceil(sr * 0.12),
    T = n + m,
    a = new Float32Array(T),
    K = (f) => 1 - Math.exp((-TAU * f) / sr),
    k1 = K(3300),
    k2 = K(1100),
    k3 = K(620),
    k4 = K(230);
  let l = 0,
    l2 = 0,
    h = 0,
    p = 0,
    p2 = 0,
    q = 0,
    g = 1,
    gt = 1;
  for (let i = 0; i < T; i++) {
    const w = r() * 2 - 1;
    l += (w - l) * k1;
    l2 += (l - l2) * k1;
    h += (l2 - h) * k2;
    p += (w - p) * k3;
    p2 += (p - p2) * k3;
    q += (p2 - q) * k4;
    if (i % 210 === 0) gt = 0.62 + 0.76 * r();
    g += (gt - g) * 0.012;
    a[i] = (l2 - h) * g + (p2 - q) * 1.0;
  }
  let e = 0;
  for (let i = 0; i < n; i++) {
    const t = i < m ? i / m : 1;
    o[i] = a[i] * Math.sqrt(t) + (i < m ? a[n + i] * Math.sqrt(1 - t) : 0);
    e += o[i] ** 2;
  }
  e = 0.16 / Math.sqrt(e / n);
  for (let i = 0; i < n; i++) o[i] *= e;
  return o;
}
/* many horses on turf, heard from a little way off: one soft roll, not a crowd of separate knocks. It loops */
function herdWave(sr, r) {
  const n = Math.ceil(sr * 3.2),
    o = new Float32Array(n),
    L = Fol.W.g3,
    K = 1 - Math.exp((-TAU * 850) / sr);
  for (let h = 0; h < 5; h++) {
    const T = 3.2 / (7 + (h % 3)),
      t0 = r() * T,
      lv = 0.55 + r() * 0.45;
    for (let t = t0; t < 3.2 + t0 - 0.001; t += T)
      for (const [d, g] of [
        [0, 0.7],
        [0.13, 1],
        [0.21, 0.8],
        [0.31, 0.9],
      ]) {
        const w = L[Math.floor(r() * L.length)],
          a = Math.floor((t + d * T * 2 + (r() - 0.5) * 0.014) * sr),
          v = lv * g * (0.7 + r() * 0.5);
        for (let i = 0; i < w.length; i++) o[(a + i) % n] += w[i] * v;
      }
  }
  let l = 0,
    l2 = 0,
    e = 0;
  for (let q = 0; q < 2; q++)
    for (let i = 0; i < n; i++) {
      l += (o[i] - l) * K;
      l2 += (l - l2) * K;
      if (q) {
        o[i] = l2;
        e += l2 * l2;
      }
    }
  e = 0.16 / Math.sqrt(e / n);
  for (let i = 0; i < n; i++) o[i] *= e;
  return o;
}
/* how loudly something at x, z reaches the player, and from which side */
function heard(x, z, close = 6, far = 55) {
  const dx = x - G.p.x,
    dz = z - G.p.z,
    d = Math.hypot(dx, dz);
  if (d > far) return { g: 0, pan: 0, d };
  return {
    g: (1 - sstep(far * 0.5, far, d)) / (1 + (d / close) ** 2),
    pan: clamp((-Math.cos(cam.yaw) * dx + Math.sin(cam.yaw) * dz) / Math.max(d, 1), -1, 1) * 0.75 * sstep(1, 6, d),
    d,
  };
}
/* x: the ground, from -1 snow to 1 road. o: kind ('wood' or 'stone'), far (0 beside you, 1 far off), pan, low (a heavy horse sounds deeper) */
function hoofSound(v, x, o = {}) {
  const b = take(o.kind || 'g' + clamp(Math.round((x + 1) * 3), 0, 6));
  if (!b) return;
  const c = Snd.ctx,
    s = c.createBufferSource(),
    g = c.createGain();
  s.buffer = b;
  s.playbackRate.value = (0.94 + Math.random() * 0.12) * (o.low || 1);
  g.gain.value = v * HOOFVOL * (0.33 + Math.random() * 0.06) * (1 - 0.3 * Math.max(0, -x));
  let q = s;
  if (o.far > 0.02) {
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lerp(6500, 700, Math.sqrt(o.far));
    f.Q.value = 0.5;
    q.connect(f);
    q = f;
  }
  q.connect(g);
  q = g;
  if (o.pan && c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = o.pan;
    q.connect(p);
    q = p;
  }
  q.connect(Snd.out);
  if (o.kind === 'wood') {
    const r = c.createGain();
    r.gain.value = 0.16;
    g.connect(r);
    r.connect(Snd.rev);
  }
  s.start(N);
  Fol.beat = N;
}
const looped = (k, f) => {
  const L = Fol.L[k];
  if (!L) return null;
  const c = Snd.ctx,
    s = c.createBufferSource(),
    i = c.createBiquadFilter(),
    g = c.createGain();
  s.buffer = L[0];
  s.loop = true;
  i.type = 'lowpass';
  i.frequency.value = f;
  i.Q.value = 0.4;
  g.gain.value = 0;
  s.connect(i);
  i.connect(g);
  g.connect(Snd.out);
  s.start(c.currentTime, Math.random());
  return { s, i, g, v: 0 };
};
/* Several horses running close together would knock over one another. So only the nearest one is heard hoof by hoof, and quietly beside your own; all the others together make one low roll */
function herdStep(dt) {
  let solo = null,
    best = 0,
    sum = 0,
    sp = 0,
    w = 0;
  const R = W.ride,
    on = ready() && W.mode !== 'title' && W.mode !== 'train' && !UI.isOpen;
  if (on)
    for (const e of W.folk.length ? W.horses.concat(folkHorses()) : W.horses) {
      if (e === R || e.v < 0.8 || e.air || e.ai === 'roped') continue;
      const h = heard(e.x, e.z);
      if (!h.g) continue;
      const l = h.g * clamp(0.2 + e.v * 0.07, 0, 1) * (e === W.solo ? 1.5 : 1);
      if (l > best) {
        best = l;
        solo = e;
      }
      if (e.v > 5) {
        sum += l;
        sp += l * e.v;
        w += l;
      }
    }
  W.solo = solo;
  const rest = Math.max(0, sum - (solo && solo.v > 5 ? best : 0));
  let H = Fol.herd;
  if (!on && !H) return;
  if (rest > 0.02 && !H && on) H = Fol.herd = looped('herd', 1300);
  if (!H) return;
  const v = damp(H.v, on ? Math.min(0.24, rest * 0.42) * (R && R.v > 5 ? 0.6 : 1) : 0, v0(H, rest), dt);
  H.v = v < 0.0006 && !rest ? 0 : v;
  if (ready()) {
    H.g.gain.value = H.v * HOOFVOL;
    if (w) H.s.playbackRate.value = clamp(0.8 + (sp / w) * 0.02, 0.85, 1.15);
  }
}
const v0 = (H, rest) => (rest > H.v ? 4 : 1.8);
/* the brush, for as long as it moves: v is how fast, in screen widths a second, and grit how dirty the coat is under it */
function bristles(v, grit, dt) {
  let B = Fol.brush;
  if (!B) {
    if (v < 0.02 || !ready()) return;
    B = Fol.brush = looped('brush', 4200);
    if (!B) return;
  }
  const t = v < 0.02 ? 0 : 0.15 * clamp(v / 1.7, 0, 1) ** 1.3;
  B.v = damp(B.v, t, t > B.v ? 34 : 24, dt);
  if (B.v < 0.0006 && !t) B.v = 0;
  if (!ready()) return;
  B.g.gain.value = B.v;
  B.i.frequency.value = lerp(2300, 4300, clamp(v / 2.4, 0, 1)) + grit * 1300;
  B.s.playbackRate.value = clamp(0.86 + v * 0.1, 0.86, 1.16);
}
