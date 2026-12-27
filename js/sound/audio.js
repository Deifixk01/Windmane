'use strict';
/* audio.js — every sound is synthesised. Nothing plays until the first tap. */
const Snd = { on: true, ctx: null, vol: 1.1, stuck: false, next: null };
/* N: the moment on the audio clock that a sound is counted from, a hair ahead so its start is never cut off */
let N = 0;
const freshCtx = () => {
  const A = window.AudioContext || window.webkitAudioContext;
  try {
    return A ? new A() : null;
  } catch (e) {
    return null;
  }
};
/* everything a sound passes through on its way out */
function engine(c) {
  const out = c.createGain();
  out.gain.value = Snd.on ? Snd.vol : 0;
  const k = c.createDynamicsCompressor();
  k.threshold.value = -9;
  k.knee.value = 8;
  k.ratio.value = 7;
  k.attack.value = 0.003;
  k.release.value = 0.16;
  out.connect(k);
  k.connect(c.destination);
  const L = c.sampleRate * 2,
    nb = c.createBuffer(1, L, c.sampleRate),
    d = nb.getChannelData(0);
  for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
  const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate);
  for (let k = 0; k < 2; k++) {
    const q = ir.getChannelData(k);
    for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.8);
  }
  const rev = c.createConvolver();
  rev.buffer = ir;
  const rg = c.createGain();
  rg.gain.value = 0.32;
  rev.connect(rg);
  rg.connect(out);
  const w = c.createBufferSource();
  w.buffer = nb;
  w.loop = true;
  const wf = c.createBiquadFilter();
  wf.type = 'lowpass';
  wf.frequency.value = 300;
  const wg = c.createGain();
  wg.gain.value = 0.001;
  w.connect(wf);
  wf.connect(wg);
  wg.connect(out);
  w.start();
  Object.assign(Snd, { ctx: c, out, nb, rev, wf, wg, rg: null, sg: null, stuck: false });
  ear.t = ear.w = ear.ask = ear.off = arpT = played = 0;
  Snd.jing = 0;
  for (const k in lastAt) delete lastAt[k];
  foleyStart(c);
}
function audioStart() {
  if (Snd.ctx && Snd.ctx.state !== 'closed') return wake();
  const c = freshCtx();
  if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => 0);
  engine(c);
}
/* Phones stop sound for a call, a lock, the share sheet or another app, and do not always bring it back. So: ask for it again now and then, and whenever a finger lifts;
   if the clock stands still although the phone says it is playing, switch it off and on. Only if a real tap has asked and nothing came is a second engine started,
   and the first is kept until the second is heard to run. An iPhone refuses to start one at the end of a drag, so lifting a thumb from the stick must never do that */
const ear = { t: 0, w: 0, ask: 0, r: 0, off: 0, n: 0 };
const ready = () => !!Snd.ctx && Snd.on && !Snd.stuck && Snd.ctx.state === 'running';
const again = () => {
  const c = Snd.ctx;
  return (Snd.stuck && c.state === 'running' ? c.suspend().then(() => c.resume()) : c.resume()).catch(() => 0);
};
function wake(tap) {
  const c = Snd.ctx,
    n = performance.now();
  if (!c || document.hidden) return;
  if (!Snd.stuck && c.state === 'running') {
    ear.ask = 0;
    return;
  }
  if (tap) {
    if (c.state === 'closed') {
      Snd.ctx = null;
      return audioStart();
    }
    if (ear.ask && n - ear.ask > 600) renew();
    else if (!ear.ask) ear.ask = n;
  }
  again();
}
function renew() {
  if (Snd.next) return;
  const c = (Snd.next = freshCtx());
  if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => 0);
  const t = performance.now(),
    drop = (q) => {
      try {
        q.close().catch(() => 0);
      } catch (e) {}
    };
  const look = () => {
    const o = Snd.ctx;
    if (o.state === 'running' && !Snd.stuck) {
      Snd.next = null;
      return drop(c);
    }
    if (c.state === 'running' && c.currentTime > 0.02) {
      Snd.next = null;
      engine(c);
      setTimeout(() => drop(o), 3000);
      return;
    }
    if (performance.now() - t > 2500) {
      Snd.next = null;
      return drop(c);
    }
    setTimeout(look, 90);
  };
  look();
}
/* called for every picture that is drawn */
function hear(dt) {
  const c = Snd.ctx;
  if (!c || document.hidden) return;
  foleyTick();
  dt = Math.min(dt, 0.25);
  const bad = Snd.stuck || c.state !== 'running';
  if (!bad) ear.off = ear.n = 0;
  else if (Snd.on && W.mode !== 'title' && (ear.off += dt) > 4) {
    /* said three times at most */ ear.off = ear.n++ < 2 ? -9 : -1e9;
    UI.toast('Tap the screen once to bring the sound back.');
  }
  if (c.state !== 'running') {
    ear.w = 0;
    ear.r += dt;
    if (ear.r > 2) {
      ear.r = 0;
      again();
    }
    return;
  }
  if (c.currentTime !== ear.t) {
    ear.t = c.currentTime;
    ear.w = 0;
    Snd.stuck = false;
    return;
  }
  ear.w += dt;
  if (ear.w > 0.9 && (!Snd.stuck || ear.w > 4)) {
    ear.w = 1;
    Snd.stuck = true;
    again();
  }
}
{
  let at = null;
  const on = (n, f) => addEventListener(n, f, { capture: true, passive: true }),
    one = (e) => e.touches.length === 1 && e.touches[0];
  on('touchstart', (e) => {
    const t = one(e);
    at = t ? [t.clientX, t.clientY] : null;
  });
  on('touchmove', (e) => {
    const t = one(e);
    if (at && (!t || Math.hypot(t.clientX - at[0], t.clientY - at[1]) > 8)) at = null;
  });
  on('touchend', () => {
    wake(!!at);
    at = null;
  });
  on('pointerup', () => wake());
  on('click', (e) => wake(e.isTrusted));
  on('keydown', () => wake(true));
}
document.addEventListener('visibilitychange', () => {
  const c = Snd.ctx;
  if (!c) return;
  if (document.hidden) c.suspend().catch(() => 0);
  else wake();
});
for (const n of ['pageshow', 'focus']) addEventListener(n, () => wake());
/* loudness of the sound being played, for the ones that do not set their own */
let LV = 1;
function tone(f0, f1, t, v, type = 'sine', at = 0, wet = 0) {
  v *= LV;
  if (v < 0.0008) return;
  const c = Snd.ctx,
    o = c.createOscillator(),
    g = c.createGain(),
    s = N + at;
  o.type = type;
  o.frequency.setValueAtTime(f0, s);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + t);
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(v, s + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0004, s + t);
  o.connect(g);
  g.connect(Snd.out);
  if (wet) g.connect(Snd.rev);
  o.start(s);
  o.stop(s + t + 0.02);
}
function hiss(f, q, t, v, type = 'bandpass', at = 0) {
  v *= LV;
  if (v < 0.0008) return;
  const c = Snd.ctx,
    b = c.createBufferSource(),
    i = c.createBiquadFilter(),
    g = c.createGain(),
    s = N + at;
  b.buffer = Snd.nb;
  i.type = type;
  i.frequency.value = f;
  i.Q.value = q;
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(v, s + Math.min(0.005, t * 0.15));
  g.gain.exponentialRampToValueAtTime(0.0004, s + t);
  b.connect(i);
  i.connect(g);
  g.connect(Snd.out);
  b.start(s, Math.random());
  b.stop(s + t + 0.02);
}
/* air through a falling crown: noise that swells and rises, then stops short */
function rush(at, len, v) {
  v *= LV;
  const c = Snd.ctx,
    b = c.createBufferSource(),
    i = c.createBiquadFilter(),
    g = c.createGain(),
    s = N + at;
  b.buffer = Snd.nb;
  b.loop = true;
  i.type = 'lowpass';
  i.Q.value = 0.8;
  i.frequency.setValueAtTime(190, s);
  i.frequency.exponentialRampToValueAtTime(720, s + len);
  g.gain.setValueAtTime(0.0004, s);
  g.gain.exponentialRampToValueAtTime(v, s + len * 0.92);
  g.gain.linearRampToValueAtTime(0, s + len + 0.07);
  b.connect(i);
  i.connect(g);
  g.connect(Snd.out);
  b.start(s, Math.random());
  b.stop(s + len + 0.1);
}
function piano(f, v, at = 0, len = 2.6) {
  for (const [m, a, l] of [
    [1, 1, 1],
    [2.003, 0.34, 0.7],
    [3.01, 0.13, 0.45],
    [4.02, 0.05, 0.3],
  ])
    tone(f * m, f * m, len * l, v * a, 'sine', at, 1);
}
const NOTE = (n) => 220 * Math.pow(2, n / 12);
/* the shortest time before the same sound may start again, so it can never pile up on itself */
const GAP = {
    munch: 0.55,
    rub: 0.3,
    snort: 0.5,
    shake: 0.6,
    neigh: 0.35,
    refuse: 0.3,
    quack: 5,
    croak: 3,
    marmot: 4,
    plop: 0.3,
    flap: 0.4,
  },
  lastAt = {},
  OWNLV = /^(hoof|step|splash|neigh|thunder|creak|munch|rub|scrape|quack|croak|marmot|plop)$/;
/* the running music waits this long for these little tunes to finish */
const JING = { trust: 1.9, win: 2.4, quest: 1.6, fail: 1.4 };
/* a sound that fails must never stop the game */
function snd(k, v = 1, x = 1) {
  if (!ready()) return;
  N = Snd.ctx.currentTime + 0.006;
  if (GAP[k]) {
    if (N - (lastAt[k] ?? -9) < GAP[k]) return;
    lastAt[k] = N;
  }
  if (JING[k]) Snd.jing = N + JING[k];
  LV = OWNLV.test(k) ? 1 : v;
  try {
    voice(k, v, x);
  } catch (e) {
    Snd.err = e;
  }
  LV = 1;
}
function voice(k, v, x) {
  switch (k) {
    /* see foley.js. It is a single voice, so ground that is half road and half turf sounds in between, not like two feet at once */
    case 'hoof':
      if (typeof x === 'object') hoofSound(v, x.x, x);
      else hoofSound(v, x);
      break;
    case 'step': {
      const r = 0.9 + Math.random() * 0.2;
      hiss(760 * r, 0.9, 0.06, 0.085 * v);
      hiss(2300 * r, 0.8, 0.04, 0.018 * v, 'bandpass', 0.012);
      break;
    }
    case 'splash':
      hiss(1500, 0.6, 0.22, 0.12 * v);
      break;
    case 'land':
      tone(90, 36, 0.18, 0.3);
      hiss(400, 0.7, 0.16, 0.16);
      break;
    case 'jump':
      hiss(900, 0.7, 0.14, 0.07);
      break;
    case 'mount':
      hiss(1200, 1, 0.09, 0.09);
      tone(170, 90, 0.1, 0.08);
      break;
    case 'spur':
      tone(300, 520, 0.12, 0.07, 'triangle');
      hiss(2200, 1, 0.12, 0.06);
      break;
    case 'refuse':
      tone(210, 150, 0.2, 0.07, 'triangle');
      break;
    case 'neigh': {
      const c = Snd.ctx,
        o = c.createOscillator(),
        l = c.createOscillator(),
        lg = c.createGain(),
        f = c.createBiquadFilter(),
        g = c.createGain(),
        s = N;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(620, s);
      o.frequency.linearRampToValueAtTime(980, s + 0.14);
      o.frequency.exponentialRampToValueAtTime(310, s + 0.95);
      l.frequency.value = 15;
      lg.gain.value = 75;
      l.connect(lg);
      lg.connect(o.frequency);
      f.type = 'bandpass';
      f.frequency.value = 1150;
      f.Q.value = 1.6;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.085 * v, s + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0005, s + 1);
      o.connect(f);
      f.connect(g);
      g.connect(Snd.out);
      g.connect(Snd.rev);
      o.start(s);
      l.start(s);
      o.stop(s + 1);
      l.stop(s + 1);
      break;
    }
    case 'whistle':
      tone(1300, 2100, 0.16, 0.09, 'sine', 0, 1);
      tone(2100, 1500, 0.3, 0.09, 'sine', 0.17, 1);
      break;
    case 'munch':
      /* a crisp bite, then three soft chews */ hiss(3300, 0.9, 0.045, 0.15 * v);
      hiss(1250, 1.3, 0.09, 0.16 * v, 'bandpass', 0.012);
      tone(190, 90, 0.06, 0.07 * v);
      [0.46, 0.9, 1.34].forEach((t, i) => {
        const q = v * (0.6 - 0.14 * i),
          r = 0.92 + Math.random() * 0.16;
        hiss(1500 * r, 1.4, 0.09, 0.085 * q, 'bandpass', t);
        hiss(620 * r, 1.1, 0.11, 0.075 * q, 'bandpass', t + 0.05);
      });
      break;
    case 'rub':
      /* a heavy body turning over in grass */ hiss(250, 0.6, 0.36, 0.11 * v, 'lowpass');
      hiss(1900, 0.5, 0.28, 0.02 * v, 'bandpass', 0.05);
      break;
    case 'pick':
      hiss(2600, 1, 0.06, 0.1);
      tone(520, 780, 0.09, 0.06, 'triangle', 0.03);
      break;
    case 'chop':
      tone(210, 78, 0.1, 0.22, 'triangle');
      hiss(1050, 1.1, 0.06, 0.2);
      hiss(420, 0.8, 0.09, 0.12);
      break;
    case 'clink':
      tone(2150, 1900, 0.16, 0.05, 'triangle', 0, 1);
      tone(3480, 3300, 0.1, 0.025, 'sine', 0, 1);
      hiss(2600, 1.2, 0.05, 0.13);
      tone(150, 70, 0.07, 0.12);
      break;
    case 'swish':
      hiss(3200, 0.8, 0.13, 0.09);
      hiss(1700, 1.2, 0.08, 0.07, 'bandpass', 0.05);
      break;
    case 'crack':
      hiss(700, 0.8, 0.2, 0.24);
      tone(150, 60, 0.16, 0.16);
      break;
    case 'dig':
      hiss(450, 0.8, 0.16, 0.16);
      break;
    /* a tree going over: the last fibres, creaks that come faster and faster, and the rush of the crown. x: seconds until it lands */
    case 'timber': {
      hiss(560, 0.9, 0.11, 0.26);
      tone(165, 62, 0.15, 0.15);
      let t = 0.16;
      for (let i = 0; i < 11 && t < x * 0.86; i++) {
        const q = 0.85 + Math.random() * 0.3;
        hiss((560 - i * 22) * q, 3.2, 0.05, 0.07 + 0.014 * i, 'bandpass', t);
        if (i % 3 === 1) tone(128 * q, 92, 0.16, 0.03, 'triangle', t);
        t += 0.23 * (1 - i * 0.066) * q;
      }
      rush(x * 0.42, x * 0.6, 0.085);
      break;
    }
    /* and landing: weight first, then branches, then leaves settling */
    case 'crash':
      tone(80, 31, 0.42, 0.34);
      tone(172, 58, 0.2, 0.26, 'triangle');
      hiss(560, 0.9, 0.26, 0.62, 'lowpass');
      hiss(210, 0.7, 0.42, 0.28, 'lowpass');
      [0.035, 0.1, 0.18, 0.28].forEach((t, i) => {
        hiss((560 - i * 60) * (0.9 + Math.random() * 0.2), 2.6, 0.08, 0.26 - i * 0.05, 'bandpass', t);
      });
      hiss(1000, 0.6, 0.8, 0.07, 'lowpass', 0.06);
      tone(72, 38, 0.18, 0.13, 'sine', 0.21);
      hiss(420, 0.9, 0.14, 0.18, 'lowpass', 0.21);
      break;
    /* things to find, and the harbour */
    case 'bell':
      for (const [m, a, l] of [
        [1, 0.06, 1.9],
        [2.01, 0.034, 1.3],
        [2.98, 0.022, 0.8],
        [4.17, 0.01, 0.45],
        [0.5, 0.014, 1.6],
      ])
        tone(932 * m, 929 * m, l, a, 'sine', 0, 1);
      hiss(3400, 2, 0.02, 0.035);
      break;
    case 'chime':
      [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, f * 1.004, 0.5, 0.026, 'sine', i * 0.055, 1));
      break;
    case 'gull':
      for (let i = 0; i < 2 + Math.random() * 3; i++) {
        const q = 0.92 + Math.random() * 0.16,
          at = i * 0.34;
        tone(1080 * q, 1580 * q, 0.09, 0.02, 'triangle', at, 1);
        tone(1580 * q, 890 * q, 0.23, 0.026, 'triangle', at + 0.08, 1);
        hiss(1500 * q, 5, 0.2, 0.03, 'bandpass', at + 0.07);
      }
      break;
    case 'crackle':
      for (let i = 0; i < 3; i++)
        hiss(1500 + Math.random() * 1600, 1.6, 0.014 + Math.random() * 0.012, 0.1, 'bandpass', Math.random() * 0.3);
      break;
    case 'coin':
      tone(1180, 1180, 0.12, 0.05, 'triangle');
      tone(1570, 1570, 0.3, 0.05, 'triangle', 0.08);
      break;
    case 'build':
      for (const t of [0, 0.17, 0.34]) {
        tone(230, 110, 0.08, 0.15, 'triangle', t);
        hiss(1300, 1, 0.05, 0.13, 'bandpass', t);
      }
      break;
    case 'soothe':
      tone(392, 440, 0.22, 0.045, 'sine', 0, 1);
      break;
    case 'trust':
      [3, 7, 10, 15].forEach((n, i) => piano(NOTE(n), 0.06, i * 0.11, 1.6));
      break;
    case 'win':
      [3, 7, 10, 12, 15, 19].forEach((n, i) => piano(NOTE(n), 0.06, i * 0.085, 2));
      break;
    case 'quest':
      [10, 15].forEach((n, i) => piano(NOTE(n), 0.06, i * 0.14, 1.6));
      break;
    case 'fail':
      [7, 4, 0].forEach((n, i) => piano(NOTE(n - 5), 0.05, i * 0.15, 1.2));
      break;
    /* the small animals, all of them soft */
    case 'quack':
      for (let i = 0; i < 2 + Math.random() * 2; i++) {
        const c = Snd.ctx,
          o = c.createOscillator(),
          f = c.createBiquadFilter(),
          g = c.createGain(),
          s = N + i * 0.17,
          q = 1 - i * 0.08;
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(330 * q, s);
        o.frequency.exponentialRampToValueAtTime(235 * q, s + 0.12);
        f.type = 'bandpass';
        f.frequency.value = 1050;
        f.Q.value = 1.5;
        g.gain.setValueAtTime(0, s);
        g.gain.linearRampToValueAtTime(0.11 * v, s + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0004, s + 0.13);
        o.connect(f);
        f.connect(g);
        g.connect(Snd.out);
        o.start(s);
        o.stop(s + 0.15);
      }
      break;
    case 'croak':
      for (let i = 0; i < 6; i++) hiss(520 + i * 22, 2.6, 0.024, 0.17 * v, 'bandpass', i * 0.03);
      tone(230, 270, 0.18, 0.022 * v, 'triangle');
      break;
    case 'marmot':
      tone(2350, 2150, 0.1, 0.022 * v, 'sine', 0, 1);
      break;
    case 'plop':
      tone(430, 130, 0.08, 0.07 * v);
      hiss(850, 0.7, 0.12, 0.09 * v);
      break;
    case 'thunder': {
      const c = Snd.ctx,
        b = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain(),
        s = N;
      b.buffer = Snd.nb;
      b.loop = true;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(420, s);
      f.frequency.exponentialRampToValueAtTime(70, s + 3);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.55 * v, s + 0.05);
      g.gain.exponentialRampToValueAtTime(0.12 * v, s + 0.7);
      g.gain.linearRampToValueAtTime(0.22 * v, s + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0005, s + 3.4);
      b.connect(f);
      f.connect(g);
      g.connect(Snd.out);
      b.start(s, Math.random());
      b.stop(s + 3.5);
      break;
    }
    case 'scrape': /* packed mud out of a hoof */ {
      const r = 0.9 + Math.random() * 0.2;
      hiss(1250 * r, 0.9, 0.13, 0.17 * v);
      hiss(560 * r, 1, 0.1, 0.21 * v, 'bandpass', 0.015);
      hiss(2700 * r, 0.8, 0.07, 0.035 * v, 'bandpass', 0.03);
      break;
    }
    case 'rope':
      hiss(520, 1.6, 0.22, 0.07);
      break;
    case 'throw':
      hiss(900, 1.2, 0.3, 0.11);
      tone(300, 620, 0.22, 0.03);
      break;
    case 'snap':
      hiss(2000, 0.8, 0.08, 0.25);
      tone(420, 90, 0.2, 0.12, 'triangle');
      break;
    case 'clap':
      for (let i = 0; i < 9; i++) hiss(1500 + Math.random() * 900, 1.3, 0.04, 0.07, 'bandpass', i * 0.085 + Math.random() * 0.04);
      break;
    case 'creak':
      tone(190, 240, 0.16, 0.016 * v, 'sawtooth');
      tone(120, 60, 0.08, 0.07 * v);
      hiss(500, 0.8, 0.06, 0.06 * v);
      break;
    case 'latch':
      hiss(1500, 1.4, 0.03, 0.11);
      hiss(620, 1.2, 0.05, 0.13, 'bandpass', 0.035);
      break;
    case 'rails':
      [0, 0.1, 0.17, 0.31, 0.37].forEach((t, i) => {
        const q = 0.85 + Math.random() * 0.4,
          k = 1 - i * 0.16;
        hiss(860 * q, 1.8, 0.06, 0.24 * k, 'bandpass', t);
        hiss(340 * q, 1.1, 0.09, 0.2 * k, 'bandpass', t);
      });
      break;
    case 'set':
      tone(150, 58, 0.1, 0.16);
      hiss(720, 1, 0.06, 0.17);
      hiss(1700, 1, 0.04, 0.06, 'bandpass', 0.015);
      break;
    case 'lay':
      hiss(1800, 0.6, 0.16, 0.1);
      hiss(760, 0.8, 0.13, 0.12, 'bandpass', 0.02);
      break;
    case 'lift':
      hiss(900, 0.8, 0.1, 0.11);
      hiss(420, 0.9, 0.09, 0.1, 'bandpass', 0.04);
      break;
    case 'shake':
      for (let i = 0; i < 7; i++) hiss(900 + i * 90, 1, 0.07, 0.09, 'bandpass', i * 0.11);
      break;
    case 'snort':
      hiss(520, 0.8, 0.28, 0.19);
      hiss(1100, 1.1, 0.16, 0.11, 'bandpass', 0.04);
      hiss(430, 0.9, 0.18, 0.09, 'bandpass', 0.26);
      break;
    case 'camera':
      hiss(3200, 2, 0.03, 0.16);
      hiss(1800, 2, 0.04, 0.12, 'bandpass', 0.07);
      break;
    case 'pour':
      hiss(900, 0.8, 0.6, 0.09);
      for (let i = 0; i < 5; i++) tone(500 + Math.random() * 500, 900, 0.07, 0.02, 'sine', i * 0.1);
      break;
    case 'flap':
      for (let i = 0; i < 8; i++) hiss(760, 1, 0.05, 0.06, 'bandpass', i * 0.07);
      tone(2600, 3100, 0.09, 0.02, 'sine', 0.1, 1);
      break;
    case 'beep':
      tone(620, 620, 0.13, 0.08, 'triangle');
      break;
    case 'go':
      tone(930, 930, 0.4, 0.09, 'triangle', 0, 1);
      break;
    case 'gate':
      tone(880, 1320, 0.16, 0.07, 'triangle', 0, 1);
      break;
  }
}
/* Sparse piano on foot; a light running figure when you gallop. */
const SCALES = {
  home: [0, 2, 4, 7, 9],
  gold: [0, 2, 4, 7, 11],
  mesa: [0, 1, 5, 7, 8],
  mist: [0, 3, 5, 7, 10],
  frost: [0, 2, 3, 7, 10],
  high: [0, 2, 5, 7, 9],
  lake: [0, 2, 4, 6, 9],
  ember: [0, 2, 4, 5, 9],
};
let nextNote = 3,
  arpT = 0,
  arpI = 0,
  gale = 0,
  played = 0;
/* timed by the audio clock, because on a slow phone the game's own clock runs behind */
function music(dt, st) {
  if (!ready()) return;
  N = Snd.ctx.currentTime + 0.02;
  const d = played ? clamp(N - played, 0, 0.5) : dt;
  played = N;
  LV = 1;
  try {
    score(d, st);
  } catch (e) {
    Snd.err = e;
  }
}
let key = 'home';
function score(dt, st) {
  if (st.reg !== key && (st.v > 10.5 ? arpI % 16 === 0 : nextNote - dt < 0)) key = st.reg;
  const s = SCALES[key] || SCALES.home,
    k = (o, i) => NOTE(3 + s[((i % 5) + 5) % 5] + 12 * (o + Math.floor(i / 5)));
  /* a breeze that comes and goes, and the rush of air when riding */ gale += dt;
  Snd.wg.gain.value = damp(
    Snd.wg.gain.value,
    (0.018 + st.v * 0.0038) * (1 + 0.32 * Math.sin(gale * 0.37) + 0.2 * Math.sin(gale * 0.91 + 1)) +
      (st.high ? 0.02 : 0) +
      Math.max(0, (st.gust || 1) - 1) * 0.016,
    2,
    dt,
  );
  if (!Snd.rg && st.rain > 0.02) {
    const c = Snd.ctx,
      b = c.createBufferSource(),
      f = c.createBiquadFilter(),
      l = c.createBiquadFilter();
    Snd.rg = c.createGain();
    Snd.rg.gain.value = 0;
    b.buffer = Snd.nb;
    b.loop = true;
    f.type = 'highpass';
    f.frequency.value = 1100;
    l.type = 'lowpass';
    l.frequency.value = 5200;
    b.connect(f);
    f.connect(l);
    l.connect(Snd.rg);
    Snd.rg.connect(Snd.out);
    b.start();
  }
  if (Snd.rg) Snd.rg.gain.value = damp(Snd.rg.gain.value, (st.rain || 0) * 0.03, 1.5, dt);
  if (!Snd.sg && st.sea > 0.02) {
    const c = Snd.ctx,
      b = c.createBufferSource(),
      f = c.createBiquadFilter();
    Snd.sg = c.createGain();
    Snd.sg.gain.value = 0;
    b.buffer = Snd.nb;
    b.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 760;
    b.connect(f);
    f.connect(Snd.sg);
    Snd.sg.connect(Snd.out);
    b.start();
  }
  if (Snd.sg) {
    /* waves: a slow swell, and a shorter one across it */ const w = 0.5 + 0.34 * Math.sin(gale * 0.92) + 0.16 * Math.sin(gale * 1.57 + 2);
    Snd.sg.gain.value = damp(Snd.sg.gain.value, (st.sea || 0) * 0.05 * (0.35 + w * w), 3, dt);
  }
  Snd.wf.frequency.value = damp(Snd.wf.frequency.value, 620 + st.v * 26, 2, dt);
  nextNote -= dt;
  if (N < (Snd.jing || 0)) nextNote = Math.max(nextNote, 1.5);
  if (nextNote < 0) {
    const b = Math.floor(Math.random() * 5),
      n = 2 + Math.floor(Math.random() * 4);
    let t = 0;
    for (let i = 0; i < n; i++) {
      piano(k(0, b + [0, 2, 4, 1, 5][i]), 0.042 + Math.random() * 0.014, t, 3.4);
      t += 0.24 + Math.random() * 0.3;
    }
    if (Math.random() < 0.6) {
      piano(k(-2, b), 0.042, 0.05, 4.5);
      piano(k(-1, b), 0.024, 0.05, 3.6);
    }
    nextNote = st.v > 10 ? 5 : 8 + Math.random() * 9;
  }
  /* written a little ahead on the audio clock, so the beat stays even when the picture does not */
  if (st.v > 10.5 && N > (Snd.jing || 0)) {
    if (arpT < N || arpT > N + 1) arpT = N + 0.04;
    while (arpT < N + 0.15) {
      const at = arpT - N,
        P = [0, 2, 4, 7, 4, 2, 5, 2],
        q = [0, 0, 3, 1][(arpI >> 4) % 4];
      piano(k(0, P[arpI % 8] + q), arpI % 8 ? 0.022 : 0.036, at, 0.9);
      if (arpI % 8 === 0) piano(k(-1, q), 0.036, at, 1.6);
      arpI++;
      arpT += 0.21;
    }
  } else arpT = 0;
  if (!st.night && !(st.rain > 0.2) && st.reg !== 'frost' && st.reg !== 'mesa' && Math.random() < dt * 0.13) {
    const f = 2300 + Math.random() * 1700;
    for (let i = 0; i < 2 + Math.random() * 3; i++) tone(f, f * (1.12 + Math.random() * 0.2), 0.07, 0.012, 'sine', i * 0.12, 1);
  }
  if (st.night && Math.random() < dt * 0.8) for (let i = 0; i < 3; i++) tone(4300, 4250, 0.035, 0.005, 'triangle', i * 0.06);
}
function setSound(on) {
  Snd.on = on;
  if (Snd.out) {
    Snd.out.gain.cancelScheduledValues(0);
    Snd.out.gain.setTargetAtTime(on ? Snd.vol : 0, Snd.ctx.currentTime, 0.03);
  }
}
