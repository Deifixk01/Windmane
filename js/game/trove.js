'use strict';
/* trove.js — things to find: horseshoes, herd bells, windfeathers and bottles, and the trail of each legendary horse. */

let BELLS = [],
  PLUMES = [],
  BOTTLES = [];
/* per: how many for each step of the bonus; all: the pattern you learn when none are left */
const TROVE = {
  shoes: {
    n: 'Lucky horseshoes',
    L: () => SHOES,
    per: 4,
    d: 'On hilltops.',
    g: 'better grip when taming',
    all: 'blanket:lucky',
    i: 'shoe',
  },
  bells: {
    n: 'Herd bells',
    L: () => BELLS,
    per: 5,
    d: 'Among trees. You hear them before you see them.',
    g: 'wild horses hear you less',
    all: 'blanket:bells',
    i: 'bell',
  },
  plumes: {
    n: 'Windfeathers',
    L: () => PLUMES,
    per: 4,
    d: 'In open country. They blow away, so chase them at a gallop.',
    g: 'spurs come back sooner',
    all: 'saddle:feather',
    i: 'plume',
  },
  bottles: {
    n: 'Messages in bottles',
    L: () => BOTTLES,
    per: 0,
    d: 'Washed up along the shore. Each one tells you where something lies.',
    all: 'blanket:castaway',
    i: 'bottle',
  },
};
const quietOf = () => Math.floor(G.bells.length / 5),
  windOf = () => Math.floor(G.plumes.length / 4);
/* dice of their own, so everything that was already on the island stays where it was */
function placeTrove() {
  const r = rng(9137),
    far = (L, x, z, m) => L.every((o) => Math.hypot(o.x - x, o.z - z) > m),
    wild = (x, z) =>
      dry(x, z) && ROADD[tAt(x, z)] > 60 && Math.hypot(x, z) > 130 && !STATIONS.some((s) => Math.hypot(s.p[0] - x, s.p[1] - z) < 75),
    spot = (c, R) => {
      const a = r() * TAU,
        d = Math.sqrt(r()) * R;
      return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
    };
  for (let g = 0; BELLS.length < 20 && g < 9000; g++) {
    const [x, z] = spot(REGIONS[BELLS.length % 8].c, 370);
    if (!wild(x, z) || steepAt(x, z) > 0.45 || !far(BELLS, x, z, 150) || !far(SHOES, x, z, 45) || !far(CHESTS, x, z, 45)) continue;
    let tree = 0,
      tight = 0;
    nearProps(x, z, 8, SOLID, (t, k, X, Y, Z, s, d) => {
      if (d < 1.5 + PROPS[t].r * s) tight = 1;
      else if (PROPS[t].wood) tree = 1;
    });
    if (tree && !tight) BELLS.push({ id: BELLS.length, x, z, y: hAt(x, z), rot: r() * TAU });
  }
  const W8 = [1, 0, 6, 1, 5, 6, 2, 1, 0, 3, 7, 5, 1, 6, 4, 0, 5, 2, 7, 3];
  for (let g = 0; PLUMES.length < 20 && g < 12000; g++) {
    const R0 = W8[PLUMES.length],
      [x, z] = spot(REGIONS[R0].c, 400);
    if (
      !wild(x, z) ||
      steepAt(x, z) > 0.2 ||
      hAt(x, z) > 95 ||
      (R0 !== 4 && R0 !== 2 && GROUND[tAt(x, z) * 4 + 3] < 90) ||
      !far(PLUMES, x, z, 170) ||
      !far(CHESTS, x, z, 40)
    )
      continue;
    let tight = 0;
    nearProps(x, z, 13, STEER, (t, k, X, Y, Z, s, d) => {
      if (d < 11) tight = 1;
    });
    if (!tight) PLUMES.push({ id: PLUMES.length, x, z, y: hAt(x, z) });
  }
  for (let i = 0; i < 12; i++) {
    let best = null,
      bs = 9;
    for (let t = 0; t < 60; t++) {
      const a = ((i + 0.5 + (r() - 0.5) * 0.9) / 12) * TAU,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let R0 = 1440; R0 > 1080; R0 -= 3) {
        const x = c * R0,
          z = s * R0,
          h = hAt(x, z);
        if (h < 0.45) continue;
        const q = steepAt(x, z) + Math.max(0, hAt(x - c * 14, z - s * 14) - 9) * 0.1;
        if (h < 1.7 && q < bs && !STATIONS.some((p) => Math.hypot(p.p[0] - x, p.p[1] - z) < 110) && far(BOTTLES, x, z, 200)) {
          bs = q;
          best = { id: i, x, z, y: h, rot: r() * TAU };
        }
        break;
      }
    }
    if (best) BOTTLES.push({ ...best, id: BOTTLES.length });
  }
}

/* ---------- words for where something is ---------- */
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
  dirOf = (dx, dz) => DIRS[(Math.round((Math.atan2(dx, -dz) / TAU) * 8) + 8) % 8];
/* "about 280 metres south-west of Redstone Station" */
function whereabouts(x, z, from) {
  const L = from ? [from] : ['home', ...STATIONS.map((s) => s.id)],
    id = L.reduce((a, b) => {
      const p = stp(a),
        q = stp(b);
      return Math.hypot(p[0] - x, p[1] - z) <= Math.hypot(q[0] - x, q[1] - z) ? a : b;
    }),
    p = stp(id),
    d = Math.hypot(p[0] - x, p[1] - z);
  return d < 60
    ? `right beside ${placeName(id)}`
    : `about ${Math.round(d / 10) * 10} metres ${dirOf(x - p[0], z - p[1])} of ${placeName(id)}`;
}

/* ---------- picking things up ---------- */
function found(set, o, x, y, z) {
  const T = TROVE[set],
    L = G[set],
    all = T.L().length;
  L.push(o.id);
  G.marks = G.marks.filter((m) => m[0] !== set || m[1] !== o.id);
  puff(x, y, z, 14, 0.3, [1, 0.85, 0.4]);
  snd('coin');
  const n = L.length,
    one = { shoes: 'Lucky horseshoe', bells: 'Herd bell', plumes: 'Windfeather', bottles: 'Message' }[set];
  if (set === 'shoes' && n % 4 === 0) G.grip++;
  if (n === all) learnRecipe(T.all);
  else if (T.per && n % T.per === 0)
    UI.banner(
      {
        shoes: `Grip improved to ${G.grip + 1}`,
        bells: `A quieter step, ${quietOf()} of ${all / T.per}`,
        plumes: `Wind at your back, ${windOf()} of ${all / T.per}`,
      }[set],
      {
        shoes: 'Four lucky horseshoes. You hold on longer when taming.',
        bells: 'Five herd bells. Wild horses let you come closer.',
        plumes: 'Four windfeathers. Every horse you ride gets its spurs back sooner.',
      }[set],
    );
  else UI.toast(`${one} ${n} of ${all}.${T.per ? ` Every ${['', '', '', '', 'four', 'five'][T.per]}: ${T.g}.` : ''}`);
  ev(set);
  save();
}
/* somebody tells you about something you have not found yet, and it goes on your map */
function tipOff() {
  const L = [];
  for (const s of ['shoes', 'bells', 'plumes']) for (const o of TROVE[s].L()) if (!G[s].includes(o.id)) L.push([s, o]);
  for (const c of CHESTS) if (!G.chests.includes(c.id)) L.push(['chests', c], ['chests', c]);
  const Q = L.filter(([s, o]) => !G.marks.some((m) => m[0] === s && m[1] === o.id))
    .map((q) => [Math.hypot(q[1].x - G.p.x, q[1].z - G.p.z), q])
    .filter((q) => q[0] > 90)
    .sort((a, b) => a[0] - b[0])
    .slice(0, 5);
  if (!Q.length) return null;
  const [s, o] = pick(Q)[1],
    w = whereabouts(o.x, o.z);
  G.marks.push([s, o.id]);
  return {
    shoes: `Something shone on the hilltop ${w}. A horseshoe, I think.`,
    bells: `I heard a bell ${w}, and no mare anywhere near it.`,
    plumes: `There is a gold feather drifting about ${w}. It got away from me. Twice.`,
    chests: `There is a ring of old stones ${w}, with a trunk in the middle. I did not like to open it.`,
  }[s];
}
const markAt = ([s, id]) => (s === 'chests' ? CHESTS : TROVE[s].L()).find((o) => o.id === id);
const LETTERS = [
  'To whoever finds this: the tea was cold, the view was not.',
  'I have thrown forty of these. You are the first to be polite about it.',
  'Dear island. I saw your lights from the boat. Then I did not. What happened to the lamp?',
  'If you are reading this on a horse, well done. If the horse is reading it, call me.',
  'We buried nothing. We only lost it, slowly, in a line.',
  'My brother says bottles never arrive. Please prove him wrong.',
  'Happy birthday to me. Sent from a very small rock.',
  'The gulls here know my name. That is how long it has been.',
  'Take care of the grey mare. She will know what this means.',
  'I drew you a map, and then the sea drew over it. So, in words:',
  'There were three of us. Two went home by boat. The third one likes it here.',
  'This was going to be a poem.',
];
function readBottle(o) {
  busy(
    'pull',
    () => {
      const t = tipOff();
      found('bottles', o, o.x, o.y + 0.4, o.z);
      give('bits', 18);
      UI.say('A message in a bottle', [
        LETTERS[o.id % LETTERS.length],
        t ? t + ' It is on your map now.' : 'Folded inside: a few old bits.',
      ]);
    },
    { at: [o.x, o.z, 0.7] },
  );
}
function troveCtx(add) {
  for (const o of BOTTLES)
    if (!G.bottles.includes(o.id)) {
      const d = Math.hypot(o.x - G.p.x, o.z - G.p.z);
      if (d < 2.6 && !W.ride) add(d * 0.4, 'Read', () => readBottle(o), o.x, o.y + 0.9, o.z);
    }
}

/* ---------- bells that ring, feathers that run ---------- */
function troveStep(dt) {
  const p = G.p,
    R0 = W.ride ? 3 : 2.3,
    hit = (o, h = 4) => Math.hypot(o.x - p.x, o.z - p.z) < R0 && Math.abs(o.y - p.y) < h;
  for (const s of SHOES) if (!G.shoes.includes(s.id) && hit(s)) found('shoes', s, s.x, s.y + 0.8, s.z);
  let bell = null,
    bd = 58;
  for (const b of BELLS)
    if (!G.bells.includes(b.id)) {
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      if (d < bd) {
        bd = d;
        bell = b;
      }
    }
  if (bell) {
    if (hit(bell)) {
      snd('bell', 1);
      found('bells', bell, bell.x, bell.y + 1.6, bell.z);
    } else {
      W.bellT = (W.bellT ?? 1) - dt;
      if (W.bellT < 0) {
        W.bellT = 2.4 + Math.random() * 2.2;
        snd('bell', 0.75 * (1 - bd / 60) ** 1.5 + 0.04);
        bell.sw = W.t;
        UI.tip('bell', 'A bell, somewhere close. It gets louder as you get nearer.');
      }
    }
  }
  for (const o of PLUMES) if (!G.plumes.includes(o.id)) plumeStep(o, dt);
  trailStep(dt);
}
function plumeStep(o, dt) {
  const p = G.p,
    hx = o.x - p.x,
    hz = o.z - p.z;
  if (!o.st && hx * hx + hz * hz > 4e4) {
    o.on = 0;
    return;
  }
  if (!o.on) {
    o.on = 1;
    o.st = '';
    o.X = o.x;
    o.Z = o.z;
    o.Y = o.y + 1.5;
    o.T = 0;
  }
  const dx = o.X - p.x,
    dz = o.Z - p.z,
    d = Math.hypot(dx, dz),
    reach = W.ride ? 3.1 : 1.9;
  o.T += dt;
  if (W.mode !== 'play' || W.race) return;
  if (d < reach && Math.abs(o.Y - p.y - 1.2) < 3.2) {
    o.st = '';
    o.on = 0;
    snd('chime', 1);
    return found('plumes', o, o.X, o.Y, o.Z);
  }
  if (!o.st) {
    o.Y = damp(o.Y, groundAt(o.X, o.Z) + 1.5 + 0.22 * Math.sin(W.t * 1.3 + o.id), 3, dt);
    if (d < 13 && o.T > 2) {
      o.st = 'fly';
      o.T = 0;
      o.a = Math.atan2(dx, dz) + R1() * 0.7;
      snd('chime', 0.6);
      UI.tip('plume', W.ride ? 'It caught the wind! Spur, and ride it down.' : 'Too quick for feet. Come back on a horse and chase it.');
    }
    return;
  }
  /* it runs from you round trees, water and cliffs, tires after a while, and drifts home if you give up */
  const v = o.T < 1.3 ? 17 : o.T < 7 ? 12.9 : lerp(12.9, 4.2, sstep(7, 11.5, o.T));
  if ((o.k = (o.k || 0) - dt) < 0) {
    o.k = 0.16;
    let b = o.a,
      bs = 1e9;
    for (const q of [0, 0.35, -0.35, 0.7, -0.7, 1.15, -1.15, 1.8, -1.8]) {
      const a = o.a + q,
        X = o.X + Math.sin(a) * 12,
        Z = o.Z + Math.cos(a) * 12;
      let c =
        Math.abs(q) * 0.8 +
        Math.abs(angDiff(a, Math.atan2(dx, dz))) * 0.5 +
        steepAt(X, Z) * 3 +
        (hAt(X, Z) < 1.2 ? 9 : 0) +
        (Math.hypot(X, Z) > 1300 ? 9 : 0);
      nearProps(o.X + Math.sin(a) * 7, o.Z + Math.cos(a) * 7, 5, STEER, () => {
        c += 1.6;
      });
      if (c < bs) {
        bs = c;
        b = a;
      }
    }
    o.b = b;
  }
  o.a = dampAng(o.a, o.b + Math.sin(o.T * 1.9 + o.id) * 0.32, 3, dt);
  o.X += Math.sin(o.a) * v * dt;
  o.Z += Math.cos(o.a) * v * dt;
  o.Y = damp(
    o.Y,
    Math.max(groundAt(o.X, o.Z), groundAt(o.X + Math.sin(o.a) * 5, o.Z + Math.cos(o.a) * 5), 0.2) + 1.7 + 0.45 * Math.sin(o.T * 3.1),
    5,
    dt,
  );
  if (Math.random() < dt * 14) part(o.X, o.Y, o.Z, R1() * 0.6, -0.2, R1() * 0.6, 0.035, [1, 0.86, 0.42], 0.8, 0.9, 0.4);
  if (d > 75 || o.T > 17) {
    puff(o.X, o.Y, o.Z, 8, 0.2, [1, 0.88, 0.5]);
    o.st = '';
    o.on = 0;
    UI.toast('The feather is gone. It will drift back to where it was.');
  }
}
function troveItems(I) {
  const p = G.p,
    near_ = (o, m) => Math.hypot(o.x - p.x, o.z - p.z) < m;
  for (const s of SHOES)
    if (!G.shoes.includes(s.id) && near_(s, 260))
      I.push({ m: MESH.shoe, x: s.x, y: s.y + 0.35 + Math.sin(W.t * 2 + s.id) * 0.12, z: s.z, rot: W.t * 1.6, s: 1.15 });
  for (const b of BELLS)
    if (near_(b, 170)) {
      I.push({ m: MESH.bellpost, x: b.x, y: b.y, z: b.z, rot: b.rot, sh: 1 });
      if (!G.bells.includes(b.id)) {
        const w = 0.1 + 0.3 * Math.max(0, 1 - (W.t - (b.sw ?? -9)) / 2.2),
          a = Math.sin(W.t * 4.2 + b.id) * w,
          c = Math.cos(b.rot),
          s = Math.sin(b.rot);
        I.push({
          m: MESH.bell,
          x: b.x + c * 0.52,
          y: b.y + 1.86,
          z: b.z - s * 0.52,
          rot: b.rot,
          tip: [s, c, Math.sin(a), Math.cos(a)],
          pv: [0, 0, 0, 1],
          mv: [0, 0, 0],
        });
      }
    }
  for (const o of PLUMES)
    if (!G.plumes.includes(o.id) && o.on) {
      const f = o.st === 'fly',
        a = f ? 0.35 + 0.3 * Math.sin(W.t * 6) : 0.25 * Math.sin(W.t * 1.1 + o.id),
        y = f ? o.a : W.t * 0.5 + o.id;
      I.push({
        m: MESH.plume,
        x: o.X,
        y: o.Y,
        z: o.Z,
        rot: y,
        tip: [Math.sin(y), Math.cos(y), Math.sin(a), Math.cos(a)],
        pv: [0, 0, 0, 1],
        mv: [0, 0, 0],
        sh: 1,
      });
    }
  for (const b of BOTTLES)
    if (!G.bottles.includes(b.id) && near_(b, 140)) I.push({ m: MESH.bottle, x: b.x, y: b.y + 0.02, z: b.z, rot: b.rot, sh: 1 });
}
function buildTrove() {
  const mk = (f) => {
      const g = new Geo();
      f(g);
      return g.build();
    },
    gold = [0.98, 0.78, 0.3],
    dk = [0.72, 0.5, 0.18];
  MESH.bellpost = mk((g) => {
    g.cyl([0, -0.5, 0], [0.03, 2.28, 0], 0.085, 0.07, 8, C.timberL);
    g.cyl([0, 2.12, 0], [0.66, 2.24, 0], 0.055, 0.042, 7, C.timberL);
    g.cyl([0.02, 1.55, 0], [0.42, 2.17, 0], 0.036, 0.036, 6, C.timber);
    g.blob([0.03, 2.32, 0], 0.085, 1, C.timber);
    for (const y of [2.02, 2.08]) g.cyl([0.03, y - 0.02, 0], [0.03, y + 0.02, 0], 0.092, 0.092, 8, [0.86, 0.74, 0.5], 0, false);
    g.quad2([0.05, 2.0, 0.03], [0.12, 1.98, 0.05], [0.16, 1.52, 0.1], [0.07, 1.5, 0.06], C.red, MAT.CLOTH);
    g.quad2([0.02, 2.0, 0.05], [-0.03, 1.99, 0.06], [-0.08, 1.62, 0.12], [0.0, 1.6, 0.1], C.must, MAT.CLOTH);
  });
  MESH.bell = mk((g) => {
    g.cyl([0, 0.3, 0], [0, 0.02, 0], 0.022, 0.03, 6, [0.45, 0.28, 0.18]);
    const P = [
      [0.075, 0],
      [0.12, -0.05],
      [0.14, -0.14],
      [0.15, -0.25],
      [0.19, -0.33],
      [0.205, -0.36],
    ];
    for (let i = 0; i < P.length - 1; i++)
      g.cyl([0, P[i][1], 0], [0, P[i + 1][1], 0], P[i][0], P[i + 1][0], 12, i === 1 ? dk : gold, MAT.GLOW, i === 0);
    g.cyl([0, -0.2, 0], [0, -0.4, 0], 0.016, 0.016, 5, dk);
    g.blob([0, -0.42, 0], 0.045, 1, dk);
  });
  MESH.plume = mk((g) => {
    const n = 9,
      q = (t) => [Math.sin(t * 1.7) * 0.16, lerp(-0.52, 0.55, t), 0],
      w = (t) => 0.17 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.92) ** 0.7;
    for (let i = 0; i < n; i++) {
      const a = q(i / n),
        b = q((i + 1) / n),
        t0 = Math.max(0, (i / n - 0.16) / 0.84),
        t1 = Math.max(0, ((i + 1) / n - 0.16) / 0.84),
        c = mix3([1, 0.94, 0.66], [1, 0.7, 0.2], i / n);
      g.cyl(a, b, 0.016 - (0.01 * i) / n, 0.016 - (0.01 * (i + 1)) / n, 5, [1, 0.96, 0.8], MAT.GLOW, false);
      if (t1 > 0)
        for (const s of [1, -1])
          g.quad2(
            [a[0], a[1], a[2]],
            [a[0] + s * w(t0), a[1] - 0.1, 0.03],
            [b[0] + s * w(t1), b[1] - 0.1 + (i === n - 1 ? 0.08 : 0), 0.03],
            [b[0], b[1], b[2]],
            c,
            MAT.GLOW,
          );
    }
  });
  MESH.bottle = mk((g) => {
    g.push(M4.chain(M4.t(0, 0.06, 0), M4.rz(1.12)));
    g.cyl([0, -0.16, 0], [0, 0.18, 0], 0.095, 0.098, 10, [0.36, 0.66, 0.56]);
    g.cyl([0, 0.18, 0], [0, 0.27, 0], 0.098, 0.04, 10, [0.42, 0.72, 0.62], 0, false);
    g.cyl([0, 0.27, 0], [0, 0.37, 0], 0.038, 0.036, 8, [0.42, 0.72, 0.62]);
    g.cyl([0, 0.36, 0], [0, 0.43, 0], 0.032, 0.036, 7, [0.72, 0.52, 0.34]);
    g.cyl([0, -0.1, 0.02], [0, 0.15, 0.02], 0.05, 0.05, 8, [0.98, 0.94, 0.8], MAT.GLOW);
    g.pop();
    g.blob([-0.1, -0.02, 0.02], [0.26, 0.07, 0.19], 1, [0.9, 0.82, 0.62], 0, { bump: 0.4 });
  });
}
const troveHTML = () =>
  `<h3 class="hh">Things to find</h3>${Object.entries(TROVE)
    .map(([k, T]) => {
      const n = G[k].length,
        m = T.L().length,
        lv = { shoes: G.grip, bells: quietOf(), plumes: windOf() }[k];
      return `<div class="line">${ic(T.i, 30)}<span>${T.n}<small>${n === m ? 'All of them!' : T.d}${T.per ? ` Every ${T.per}: ${T.g}${lv ? `, ${lv} so far` : ''}.` : ''}</small></span><b>${n}/${m}</b></div>`;
    })
    .join(
      '',
    )}<div class="line">${ic('recipe', 30)}<span>Saddlers’ trunks<small>Inside rings of standing stones. Each holds a pattern.</small></span><b>${G.chests.length}/${CHESTS.length}</b></div>`;

/* ---------- the legendary horses ----------
   when: the hours or the weather it needs; how: what works; sign: what you notice when you are near; c: the colour of its glimmer */
const TRAIL = {
  giant: {
    tale: 'They say a giant grazes on the far south shore, past where the road stops.',
    when: 'Any hour, any weather.',
    how: 'As big as a hay barn and strong with it. Find a few lucky horseshoes first, or he will shake you off.',
    sign: 'Prints as wide as a dinner plate.',
    c: [1, 0.72, 0.3],
  },
  ember: {
    tale: 'Something has been scorching the grass out in the terraces.',
    when: 'Any hour, any weather.',
    how: 'Hot and quick. Leave your horse a way off, sneak up from behind, and have two apples ready.',
    sign: 'The ground is scorched here, in the shape of hooves.',
    c: [1, 0.48, 0.14],
  },
  frost: {
    tale: 'Old Boreas still walks the north ridges. My grandmother saw him. So did hers.',
    when: 'Any hour, any weather.',
    how: 'Snow slows most horses. Ride a Frostmane, or put a Frostweave blanket on yours, and you can keep up with him.',
    sign: 'The oldest prints in the snow, and still sharp.',
    c: [0.62, 0.86, 1],
  },
  storm: {
    tale: 'When the wind turns, look to the cliffs. That is not lightning.',
    when: 'Any hour, any weather.',
    how: 'Nothing on the island is faster. Do not chase. Wait on foot, sneak, and let the horse graze towards you.',
    sign: 'Prints along the very edge of the cliff.',
    c: [0.72, 0.86, 1],
  },
  moon: {
    tale: 'Some nights there is a horse on the lake shore with stars in its coat.',
    when: 'Only at night, from 8 pm to 5 am.',
    how: 'It starts at hooves, so walk the last stretch. Fog and rain hide your steps.',
    sign: 'Prints in the sand, and they glitter. Whoever made them only comes out at night.',
    c: [0.7, 0.8, 1],
  },
  mist: {
    tale: 'When the fog comes down on these trees, count the horses. Then count again.',
    when: 'Only in fog. A cloudy day on the island is a foggy one in Mistwood.',
    how: 'Gentle, for a legend. Sneak through the trees, and offer an apple when the ears come up.',
    sign: 'Pale hairs on the bark. Whoever left them only walks here in fog.',
    c: [0.86, 0.96, 0.92],
  },
  rain: {
    tale: 'There is a horse by Silverlake that only comes for the end of a shower. My sister swears it.',
    when: 'Only just after rain, while the ground is wet.',
    how: 'Be there before the rain stops. The rainbow points the way, and it does not stay long.',
    sign: 'Prints full of rainwater, with colours in them. Whoever made them only comes when the rain has just stopped.',
    c: [1, 0.8, 0.92],
  },
};
/* is it out there now? */
function legendOut(k) {
  const X = W.wx,
    night = W.hour > 20 || W.hour < 5;
  if (k === 'moon')
    return night
      ? [1, 'Out there now']
      : [0, `Comes out at 8 pm, in about ${Math.max(1, Math.round(20 - W.hour))} hour${Math.round(20 - W.hour) > 1 ? 's' : ''}`];
  if (k === 'mist') return localWx(G.wx.k, 'mist', X.si) === 'fog' ? [1, 'There is fog in Mistwood now'] : [0, 'No fog in Mistwood yet'];
  if (k === 'rain')
    return X.bowT > 0 || (X.wet > 0.25 && X.rain < 0.25)
      ? [1, 'The rain has just stopped. Go now']
      : X.rain > 0.25
        ? [0, 'Raining. Be there when it stops']
        : [0, 'Waiting for a shower'];
  return [1, 'Out there now'];
}
const legendWhere = (k) => {
  const [x, z] = LEGEND_SPOTS[k];
  return cap1(whereabouts(x, z, LEGENDS[k].reg));
};
const rumourOf = (k) => [TRAIL[k].tale, `${legendWhere(k)}. ${TRAIL[k].when}`, TRAIL[k].how];
function hearOf(k) {
  if (!G.rum.includes(k)) G.rum.push(k);
  follow('L:' + k);
  snd('quest');
  UI.banner(LEGENDS[k].n, 'On your map now, and in your Quests.');
  UI.mapDirty = 1;
  save();
}
function legendTask(k) {
  const [x, z] = LEGEND_SPOTS[k];
  return {
    id: 'L:' + k,
    kind: 'legend',
    title: LEGENDS[k].n,
    lines: [{ t: legendWhere(k) }, { t: legendOut(k)[1] }],
    to: { x, z, y: hAt(x, z) + 3, l: LEGENDS[k].n },
    place: null,
  };
}
function legendsHTML() {
  return `<h3 class="hh">Legendary horses</h3>${Object.entries(LEGENDS)
    .map(([k, l]) => {
      if (G.leg.includes(k)) return `<div class="line"><span>${l.n}<small>${l.d}</small></span><small>Tamed</small></div>`;
      const by = Object.keys(FOLK).find((id) => QUESTS.find((q) => q.at === id && q.rumour === k));
      if (!G.rum.includes(k))
        return `<div class="line"><span>Unheard of<small>Ask ${nameOf(by)} at ${placeName(FOLK[by].st)} for rumours.</small></span></div>`;
      const [out, t] = legendOut(k),
        on = G.track === 'L:' + k;
      return `<article class="q ${on ? 'hi' : ''}"><h3>${l.n}</h3><p><b>Where</b> ${legendWhere(k)}.</p><p><b>When</b> ${TRAIL[k].when}</p><p><b>How</b> ${TRAIL[k].how}</p><p class="${out ? 'now' : 'note'}">${t}.</p><div class="row">${on ? btn('Following', 'track:', { c: 'ghost sm', off: 1 }) : btn('Follow', 'track:L:' + k, { c: 'sm' })}</div></article>`;
    })
    .join('')}`;
}
/* near its own ground a legend leaves signs, and when it is about, a glimmer that you can see from far off */
let trT = 0;
const signed = {};
function trailStep(dt) {
  if ((trT -= dt) > 0) return;
  trT = 0.22;
  const p = G.p;
  for (const k in LEGENDS) {
    if (G.leg.includes(k)) continue;
    const [x, z] = LEGEND_SPOTS[k],
      d = Math.hypot(x - p.x, z - p.z);
    if (d > 300) {
      signed[k] = 0;
      continue;
    }
    const e = W.horses.find((q) => q.herd === 'L' + k),
      T = TRAIL[k];
    if (d < 85 && !signed[k] && W.mode === 'play' && !UI.isOpen && !UI.talking) {
      signed[k] = 1;
      const new_ = !G.rum.includes(k);
      if (new_) {
        G.rum.push(k);
        UI.banner('Strange tracks', T.sign);
        save();
      } else if (!e) UI.toast(T.sign + ' ' + legendOut(k)[1] + '.');
    }
    if (e && e !== W.ride)
      for (let i = 0; i < 2; i++)
        part(
          e.x + R1() * 2.2,
          e.y + 0.4 + Math.random() * 2.2,
          e.z + R1() * 2.2,
          R1() * 0.3,
          0.5 + Math.random() * 0.8,
          R1() * 0.3,
          0.06 + Math.random() * 0.07,
          T.c,
          1.6 + Math.random(),
          0.95,
          -0.1,
        );
    else if (!e && d < 120) part(x + R1() * 9, hAt(x, z) + 0.15, z + R1() * 9, 0, 0.25, 0, 0.05, T.c, 1.6, 0.8);
  }
}
