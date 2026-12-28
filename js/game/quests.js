'use strict';
/* quests.js — who you can talk to, quests, work orders, and what the marker points at. The quests themselves are listed in data.js. */

/* everybody with a name. st: the place they belong to; hi: what they say when there is nothing else */
const FOLK = {
  maren: { n: 'Maren', st: 'home', hi: ['Go on. The hills are out there and I have tea.'] },
  gold: {
    n: 'Odo',
    st: 'gold',
    hi: ['Flat out there today. Good for galloping.', 'Water in the trough, hay in the net. What do you need?'],
  },
  mesa: { n: 'Isla', st: 'mesa', hi: ['Mind the kiln. What can I do for you?', 'It is always warm here. Nobody believes me in winter.'] },
  mist: { n: 'Fenn', st: 'mist', hi: ['Blue hands today. Yesterday, green.', 'The trees moved a little in the night. They do that.'] },
  frost: { n: 'Sunniva', st: 'frost', hi: ['Come under the canvas, it is nearly warm.', 'Good horse, that one. Good thick coat.'] },
  high: { n: 'Bram', st: 'high', hi: ['Mind the edge. The edge does not mind you.', 'Wind is up. Wind is always up.'] },
  lake: { n: 'Neve', st: 'lake', hi: ['The lake is warmer than it looks. Try it.', 'Swans on the far side this morning.'] },
  ember: { n: 'Tobias', st: 'ember', hi: ['Leaves again. Swept them twice.', 'Come in out of the red.'] },
  port: { n: 'Ines', st: 'port', job: 'Harbour master', hi: ['Mind the ropes. What do you need?', 'Tide is on the turn. So am I.'] },
  perla: {
    n: 'Perla',
    st: 'port',
    job: 'Fish market',
    hi: ['Fresh this morning. Smell that. Lovely.', 'The gulls have had two already. Counting them, I mean. Two gulls.'],
  },
  joss: {
    n: 'Joss',
    st: 'port',
    job: 'Boatyard',
    hi: ['Measure twice, cut once, drop it in the harbour.', 'A boat is only a horse that will not come when you whistle.'],
  },
  wilma: { n: 'Wilma', st: 'port', hi: ['It is still there. I keep checking.', 'Do you know, it goes all the way to the edge?'] },
};
const nameOf = (id) => (FOLK[id] || {}).n || '',
  personOf = (id) => W.people.find((n) => n.npc === id),
  placeName = (id) => (id === 'home' ? 'Larkmeadow' : (STATIONS.find((s) => s.id === id) || {}).name || '');
const listed = (L) => (L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]),
  cap1 = (s) => s[0].toUpperCase() + s.slice(1);

/* ---------- quests ---------- */
const QM = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
const mainNext = () => QUESTS.find((q) => !q.at && !G.qd.includes(q.id));
/* what somebody could ask of you next */
const openFor = (id) =>
  id === 'maren'
    ? ((q) => (q && !G.q[q.id] ? q : null))(mainNext())
    : QUESTS.find(
        (q) =>
          q.at === id &&
          !G.qd.includes(q.id) &&
          !G.q[q.id] &&
          (!q.need || G.gear[q.need]) &&
          (q.after || []).every((i) => G.qd.includes(i)),
      );
const mineFor = (id) =>
  Object.keys(G.q)
    .map((k) => QM[k])
    .filter((q) => q && (q.at || 'maren') === id);
/* A goal either looks at the game as it is (s, c), at what you carry (have), or counts something that happens (e, n) */
const goalN = (q, i) => {
  const g = q.g[i];
  if (g.have) return [Math.min(g.n, G.inv[g.have] || 0), g.n];
  if (g.c) return g.c(G);
  if (g.s) return [g.s(G) ? 1 : 0, 1];
  return [Math.min(g.n, (G.q[q.id] || [])[i] || 0), g.n];
};
const goalMet = (q, i) => {
    const [a, b] = goalN(q, i);
    return a >= b;
  },
  goalsDone = (q) => q.g.every((g, i) => goalMet(q, i));
/* a goal can wait for others. In a quest with seq each one waits for the one before it */
const goalOpen = (q, i) => (q.g[i].after || (q.seq && i ? [i - 1] : [])).every((j) => goalMet(q, j));
const goalNow = (q) => q.g.findIndex((g, i) => goalOpen(q, i) && !goalMet(q, i));
/* what you had already done before you were asked. h: how to count it */
const before = (g) => (g.h ? clamp(Math.floor(g.h(G)) || 0, 0, g.n) : 0);
const LEDGER = new Set(['rope', 'haul', 'show', 'learned', 'train', 'groom', 'hoof', 'breed', 'favour', 'parcel', 'lift']);
function ev(name, n = 1) {
  if (!G) return;
  if (LEDGER.has(name)) G.cnt[name] = (G.cnt[name] || 0) + n;
  let ch = 0;
  for (const id in G.q) {
    const q = QM[id];
    if (!q) continue;
    q.g.forEach((g, i) => {
      if (g.e === name && G.q[id][i] < g.n && goalOpen(q, i)) {
        G.q[id][i] = Math.min(g.n, G.q[id][i] + n);
        ch = 1;
      }
    });
  }
  if (ch) checkQuests();
  UI.dirty = 1;
}
function checkQuests() {
  for (const id in G.q) {
    const q = QM[id];
    if (q && goalsDone(q) && !G.qr.includes(id)) {
      G.qr.push(id);
      snd('quest');
      UI.toast(`${q.n}: done. Return to ${q.by}.`);
    }
  }
  UI.dirty = 1;
}
function startQuest(q) {
  G.q[q.id] = q.g.map(before);
  G.track = q.id;
  snd('quest');
  const i = goalNow(q);
  UI.banner(
    q.n,
    goalsDone(q)
      ? 'You have already done this one.'
      : q.g
          .filter((g, k) => goalOpen(q, k) && !goalMet(q, k))
          .map((g) => g.t)
          .join('. ') + '.',
  );
  checkQuests();
  save();
  if (q.id === 's_gold') spawnPip();
  if (q.id === 'w_hay') layBales();
}
function finishQuest(q) {
  const k0 = (G.qx || {})[q.id],
    share = k0 && k0.cond !== undefined ? 0.4 + 0.6 * k0.cond : 1;
  for (const g of q.g) if (g.have) G.inv[g.have] = Math.max(0, (G.inv[g.have] || 0) - g.n);
  delete G.q[q.id];
  if (G.qx) delete G.qx[q.id];
  G.qd.push(q.id);
  G.qr = G.qr.filter((x) => x !== q.id);
  for (const [k, n] of Object.entries(q.r)) k === 'recipe' ? learnRecipe(n) : give(k, k === 'bits' ? Math.round(n * share) : n);
  if (G.track === q.id) {
    const T = tasks();
    G.track = T.length ? T[0].id : null;
  }
  snd('win');
  if (q.fin) q.fin();
  save();
}
/* Old saves, and things found out of order: put right whatever can be */
function mendQuests() {
  G.cnt = G.cnt || {};
  G.qx = G.qx || {};
  G.work = G.work || {};
  G.jobs = (G.jobs || []).filter((j) => FOLK[j.to]);
  if (G.job && FOLK[G.job.to]) G.jobs.push({ id: 'j' + G.nid++, from: 'home', to: G.job.to, n: G.job.n, pay: G.job.pay });
  G.job = null;
  for (const id in G.q) {
    const q = QM[id];
    if (!q) {
      delete G.q[id];
      continue;
    }
    G.q[id] = q.g.map((g, i) => Math.max(+G.q[id][i] || 0, before(g)));
  }
  G.qr = G.qr.filter((id) => G.q[id]);
  if (G.haul && G.haul.q && !G.q[G.haul.q]) G.haul = null;
  if (G.haul && !G.haul.stops && !stp(G.haul.to)) G.haul = null;
  if (!G.gear.wagon) G.haul = null;
  if (!taskOf(G.track)) {
    const T = tasks();
    G.track = T.length ? T[0].id : null;
  }
}

/* ---------- everything you have taken on, in one list ----------
   The tracker, the marker, the journal and the people all read from here.
   {id, title, lines: [{t, a, b, done}], to: where the marker points, place: the station it happens at, who: whom to see, hint: what to do there} */
/* for a medal, the time to beat */
const toBeat = (g) => {
  const c = g.e && g.e.startsWith('medal2:') && COURSES.find((c) => c.id === g.e.slice(7));
  return c ? `, under ${fmtT(c.silver)}` : '';
};
function taskOf(id) {
  if (!id) return null;
  if (id === 'fav') return favTask();
  if (id === 'haul') return G.haul && !G.haul.q ? haulTask() : null;
  if (id[0] === 'L' && id[1] === ':') {
    const k = id.slice(2);
    return LEGENDS[k] && G.rum.includes(k) && !G.leg.includes(k) ? legendTask(k) : null;
  }
  const j = G.jobs.find((j) => j.id === id);
  if (j)
    return {
      id,
      kind: 'job',
      title: cap1(j.n),
      lines: [{ t: `Take it to ${nameOf(j.to)} at ${placeName(FOLK[j.to].st)}` }],
      to: seePerson(j.to),
      place: FOLK[j.to].st,
      who: j.to,
      hint: `Hand ${j.n} to ${nameOf(j.to)}.`,
      pay: j.pay,
    };
  const q = QM[id];
  if (!q || !G.q[id]) return null;
  const by = q.at || 'maren';
  if (goalsDone(q))
    return {
      id,
      kind: 'quest',
      q,
      title: q.n,
      lines: [{ t: `Return to ${q.by}` + (q.at ? ` at ${placeName(FOLK[by].st)}` : '') }],
      done: 1,
      to: seePerson(by),
      place: FOLK[by].st,
      who: by,
      hint: `Tell ${q.by} it is done.`,
    };
  const lines = q.g
      .map((g, i) => ({ g, i }))
      .filter(({ i }) => goalOpen(q, i))
      .map(({ g, i }) => {
        const [a, b] = goalN(q, i);
        return { t: g.t + toBeat(g), a: Math.floor(a), b, done: a >= b };
      }),
    i = goalNow(q),
    g = q.g[i],
    late = lines.filter((l) => l.done).length > 1 && q.seq ? lines.filter((l) => !l.done) : lines,
    H_ = G.haul && G.haul.q === id ? G.haul : null;
  if (H_ && H_.k !== 'seat') late.push({ t: `Load ${Math.round(H_.cond * 100)}% sound` });
  if (H_ && W.cart && !W.cart.hit)
    return { id, kind: 'quest', q, title: q.n, lines: [...late, { t: 'Hitch up your wagon' }], to: cartSpot(), place: null };
  return {
    id,
    kind: 'quest',
    q,
    title: q.n,
    lines: late,
    to: spotOf(g, q),
    place: g.who ? FOLK[g.who].st : g.at && g.at.startsWith('st:') ? g.at.slice(3) : null,
    who: g.who,
    hint: g.who ? `${g.wagon ? 'Bring the wagon, and see' : 'See'} ${nameOf(g.who)}.` : g.t + '.',
  };
}
const tasks = () =>
  [...Object.keys(G.q), ...G.jobs.map((j) => j.id), ...(G.haul && !G.haul.q ? ['haul'] : []), ...(W.fav ? ['fav'] : [])]
    .map(taskOf)
    .filter(Boolean);
const followed = () => taskOf(G.track) || ((G.track = null), null);
function follow(id) {
  G.track = id;
  UI.dirty = 1;
}

/* ---------- where the marker points ---------- */
const spotAt = (x, z, l, h = 2.4) => ({ x, z, y: Math.max(0, hAt(x, z)) + h, l });
function seePerson(id) {
  const n = personOf(id),
    s = stp(FOLK[id].st),
    p = n ? [n.x, n.z] : s;
  return { ...spotAt(p[0], p[1], nameOf(id)), y: n ? n.y + 2.4 : hAt(...p) + 2.4 };
}
const cartSpot = () => (W.cart ? spotAt(W.cart.x, W.cart.z, 'Your wagon', 2.6) : null);
const placeSpot = (id) => {
  const s = stp(id);
  return spotAt(s[0], s[1], placeName(id), 7);
};
const nearestOf = (L, f) => {
  let b = null,
    bd = 1e9;
  for (const o of L) {
    const [x, z] = f(o),
      d = Math.hypot(x - G.p.x, z - G.p.z);
    if (d < bd) {
      bd = d;
      b = o;
    }
  }
  return b;
};
function spotOf(g, q) {
  if (g.wagon && W.cart && !W.cart.hit && !cartHere()) return cartSpot();
  if (g.who) return seePerson(g.who);
  const at = g.at;
  if (!at) return null;
  const P = spotAt;
  if (BUILD[at]) {
    const f = at === 'field' && G.b.field ? BUILD.field.pos : frontOf(at);
    return P(f[0], f[1], BUILD[at].n);
  }
  if (at.startsWith('st:')) return placeSpot(at.slice(3));
  if (at.startsWith('course:')) {
    const c = COURSES.find((c) => c.id === at.slice(7));
    return P(...c.gates[0], c.name, 4);
  }
  if (at.startsWith('chest:')) {
    const c = CHESTS[+at.slice(6)];
    return P(c.x, c.z, 'Island trunk');
  }
  switch (at) {
    case 'horse': {
      const e = entOf(G.active);
      return e && e !== W.ride ? P(e.x, e.z, e.d.name) : null;
    }
    case 'herd': {
      const e = nearestOf(
          W.horses.filter((e) => e.wild && !e.d.foal),
          (e) => [e.x, e.z],
        ),
        h = nearestOf(HERDS, (h) => h.p);
      return e ? P(e.x, e.z, 'Wild herd') : P(...h.p, 'Wild herd');
    }
    case 'apple':
      if (W.t > (W.apT || 0)) {
        W.apT = W.t + 1;
        let b = 1e9;
        W.ap = null;
        nearProps(G.p.x, G.p.z, 190, [PT.FRUIT], (t, k, x, y, z, s, d) => {
          if (d < b) {
            b = d;
            W.ap = [x, z];
          }
        });
      }
      return W.ap ? P(...W.ap, 'Apple tree', 3.5) : null;
    case 'pip': {
      const e = W.horses.find((e) => e.pip);
      return e && e.ai === 'follow' ? placeSpot('gold') : e ? P(e.x, e.z, 'Pip') : P(...PIP, 'Pip');
    }
    case 'station': {
      const s = nearestOf(
        STATIONS.filter((s) => G.st.includes(s.id)),
        (s) => s.p,
      );
      return s ? placeSpot(s.id) : null;
    }
    case 'legend': {
      const k = nearestOf(
        G.rum.filter((k) => !G.leg.includes(k)),
        (k) => LEGEND_SPOTS[k],
      );
      if (k) return P(...LEGEND_SPOTS[k], LEGENDS[k].n, 3);
      /* nothing heard yet: whoever has a story to tell */ const q = nearestOf(
        QUESTS.filter((q) => q.rumour && !G.leg.includes(q.rumour)),
        (q) => stp(q.at),
      );
      return q ? seePerson(q.at) : null;
    }
    case 'newplace': {
      const s = nearestOf(
        STATIONS.filter((s) => !G.st.includes(s.id)),
        (s) => s.p,
      );
      return s ? { ...placeSpot(s.id), l: 'Somewhere new' } : null;
    }
    case 'trunk': {
      const c = nearestOf(
        CHESTS.filter(
          (c) =>
            !G.chests.includes(c.id) &&
            (G.marks.some((m) => m[0] === 'chests' && m[1] === c.id) || Math.hypot(c.x - G.p.x, c.z - G.p.z) < 220),
        ),
        (c) => [c.x, c.z],
      );
      return c ? P(c.x, c.z, 'Standing stones') : null;
    }
    case 'bluebells':
      if (W.t > (W.blT || 0)) {
        W.blT = W.t + 1;
        let b = 1e9;
        W.bl = null;
        nearProps(G.p.x, G.p.z, 170, [PT.FLOWER], (t, k, x, y, z, s, d) => {
          if (PROPS[t].sub[k] === 0 && d < b) {
            b = d;
            W.bl = [x, z];
          }
        });
      }
      return W.bl ? P(...W.bl, 'Bluebells', 1.4) : null;
    case 'bale': {
      const b = nearestOf(
        (G.bales || []).filter((b) => !b[2]),
        (b) => b,
      );
      return b ? P(b[0], b[1], 'Hay bale') : null;
    }
    case 'stop': {
      const H_ = G.haul;
      if (!H_ || !H_.stops || !H_.stops.length) return null;
      return placeSpot(nearestOf(H_.stops, stp));
    }
    case 'plume':
    case 'bell':
    case 'bottle': {
      const k = at + 's',
        o = nearestOf(
          TROVE[k].L().filter((o) => !G[k].includes(o.id)),
          (o) => [o.x, o.z],
        );
      return o ? P(o.x, o.z, { plume: 'Windfeather', bell: 'Herd bell', bottle: 'Bottle' }[at]) : null;
    }
    case 'lamp':
      return P(LIGHT.x, LIGHT.z + 3.4, 'Lighthouse', 3);
  }
  return null;
}
/* the orange marker */
function questTarget() {
  if (W.race) {
    const r = W.race,
      n = r.c.gates.length,
      g = r.c.gates[r.i % n],
      last = r.c.line || r.i === n;
    return { x: g[0], z: g[1], y: hAt(...g) + 4.6, l: last ? 'Finish' : '', gate: last ? 'F' : String(r.i) };
  }
  const t = followed();
  if (t) return t.to;
  const n = mainNext();
  return n && !G.q[n.id] ? seePerson('maren') : null;
}

const whereAmI = () => (placeHere() === 'port' ? 'Ternhaven' : W.region.name);
/* ---------- arriving ----------
   Whatever can be done here becomes the thing you follow, and the place says so */
let hereNowAt = null;
function placeHere() {
  const p = G.p;
  if (Math.hypot(p.x, p.z) < 60) return 'home';
  const s = STATIONS.find((s) => near(p, s.p, s.R || 42));
  return s ? s.id : null;
}
function arriveStep() {
  const id = placeHere();
  if (id === hereNowAt) return;
  hereNowAt = id;
  if (!id || W.race) return;
  const L = tasks().filter((t) => t.place === id);
  if (!L.length) return;
  const t = L.find((t) => t.id === G.track) || L[0];
  follow(t.id);
  if (!(t.q && !t.q.at && t.done && id === 'home') || t.id !== G.track) UI.banner(t.title, t.hint);
}

/* ---------- talking ---------- */
/* a goal that is met by talking to this person */
function talkGoal(id) {
  for (const k in G.q) {
    const q = QM[k];
    if (!q) continue;
    for (let i = 0; i < q.g.length; i++) if (q.g[i].who === id && goalOpen(q, i) && !goalMet(q, i)) return { q, g: q.g[i], i };
  }
  return null;
}
const jobsFor = (id) => G.jobs.filter((j) => j.to === id);
/* what shows over somebody's head, and what the button says */
function wants(id) {
  if (jobsFor(id).length || mineFor(id).some(goalsDone)) return '?';
  const t = talkGoal(id);
  if (t) return '?';
  return openFor(id) ? '!' : '';
}
const talkLabel = (id) => (jobsFor(id).length ? 'Hand over' : 'Talk');
function handGoal({ q, g, i }, id) {
  const who = nameOf(id),
    back = () => {
      if (goalsDone(q) && (q.at || 'maren') === id) talk(personOf(id));
    };
  if (g.wagon && !G.gear.wagon) return UI.say(who, ['You will want a wagon for this. Your workshop can build one.'], null, menuFor(id));
  if (g.wagon && !(W.cart && W.cart.hit && cartHere()))
    return UI.say(who, [g.no || 'Bring the wagon round, with a horse in front of it, and we will get going.'], null, menuFor(id));
  if (g.take) {
    const left = g.n - G.q[q.id][i],
      n = Math.min(left, G.inv[g.take] || 0),
      nm = ITEMS[g.take].n.toLowerCase();
    if (!n) return UI.say(who, [`Still ${left} ${nm} to go. No rush. Well, some rush.`], null, menuFor(id));
    return UI.say(who, [`${n} ${nm}? That will do nicely.`], null, [
      [
        `Hand over ${n}`,
        () => {
          G.inv[g.take] -= n;
          snd('build');
          ev(g.e, n);
          save();
          const k = talkGoal(id);
          if (k && !(G.inv[k.g.take] > 0)) return;
          back();
          if (!goalsDone(q) && k) handGoal(k, id);
        },
      ],
      ['Not yet', () => 0],
    ]);
  }
  if (g.load) {
    const str = statOf(W.cart.hit.d, 'str');
    if (G.haul) return UI.say(who, ['Your wagon is full. Unload that first and come back to me.'], null, menuFor(id));
    if (str < (g.load.need || 0))
      return UI.say(
        who,
        [`${W.cart.hit.d.name} is a fine horse, but this wants ${g.load.need} Strength in front of it.`],
        null,
        menuFor(id),
      );
  }
  UI.say(who, g.line || ['Thank you.'], () => {
    if (g.load) loadUp({ ...g.load, q: q.id });
    ev(g.e);
    if (g.load) follow(q.id);
    snd('quest');
    save();
    back();
  });
}
function talk(n) {
  const id = n.npc,
    who = nameOf(id),
    face = Math.atan2(G.p.x - n.x, G.p.z - n.z);
  if (!n.sit) n.yaw = face;
  if (!W.ride) G.p.yaw = Math.atan2(n.x - G.p.x, n.z - G.p.z);
  if (id === 'wilma') return UI.say(who, [pick(FOLK.wilma.hi)]);
  /* parcels come first, then anything finished, then what others have sent you here for, then something new */
  const j = jobsFor(id)[0];
  if (j)
    return UI.say(who, [j.say || 'Thank you. Truly.'], () => {
      G.jobs = G.jobs.filter((x) => x !== j);
      give('bits', j.pay);
      const h = activeHorse();
      if (h) addTrust(h, 3);
      ev('parcel');
      snd('coin');
      if (G.track === j.id) {
        const T = tasks();
        G.track = T.length ? T[0].id : null;
      }
      save();
      if (jobsFor(id).length || wants(id) === '?') talk(n);
    });
  const d = mineFor(id).find(goalsDone);
  if (d)
    return UI.say(who, [d.end], () => {
      finishQuest(d);
      const x = openFor(id);
      if (x) offer(x, id);
    });
  const t = talkGoal(id);
  if (t) return handGoal(t, id);
  const o = openFor(id);
  if (o) return offer(o, id);
  if (id === 'maren') {
    const q = mainNext(),
      M = [
        ['Horses', () => UI.open('horses')],
        ['Goodbye', () => 0],
      ];
    if (!q) return UI.say(who, FOLK.maren.hi, null, M);
    return UI.say(
      who,
      [
        {
          m1: 'The red ones, west of the yard. He likes them cold.',
          m5: 'Slow feet. Come up behind them, and offer an apple if they lift their heads.',
          m14: 'Ask at the stations. Each one has a story it only half believes.',
        }[q.id] || `Still working on "${q.n}"? No hurry. Good things take a season.`,
      ],
      null,
      M,
    );
  }
  UI.say(who, [pick(FOLK[id].hi)], null, menuFor(id));
}
function offer(q, id) {
  UI.say(nameOf(id), q.say, null, [
    ['Take it on', () => startQuest(q)],
    id === 'maren' ? ['Not now', () => 0] : ['Something else', () => UI.say(nameOf(id), [pick(FOLK[id].hi)], null, menuFor(id))],
  ]);
}
function menuFor(id) {
  const st = FOLK[id].st,
    keeper = id === st,
    L = [];
  if (id === 'maren')
    return [
      ['Horses', () => UI.open('horses')],
      ['Goodbye', () => 0],
    ];
  if (keeper || id === 'perla') L.push(['Trade', () => UI.open('trade', st)]);
  if (keeper) {
    L.push(['Stable', () => UI.open('horses')], ['Work orders', () => UI.open('work', st)]);
  }
  const r = (QUESTS.find((q) => q.at === id && q.rumour) || {}).rumour;
  if (r && !G.leg.includes(r))
    L.push([
      'Rumours',
      () =>
        UI.say(nameOf(id), rumourOf(r), () => {
          hearOf(r);
        }),
    ]);
  L.push(['Goodbye', () => 0]);
  return L;
}

/* ---------- work orders ----------
   Every place has a few, and they stay the same until the next morning. Parcels go in the saddlebags, three at a time; loads need the wagon */
const PARCELS = [
  ['the medicine', 'Just in time. Thank you. Truly.'],
  ['the sealed letters', 'Three bills and a love letter. Not bad.'],
  ['the wheel of cheese', 'You did not roll it here, did you? No. Good.'],
  ['the spare horseshoes', 'Four left feet. He has done it again.'],
  ['the very quiet hen', 'She was quiet all the way? That worries me.'],
  ['the lamp oil', 'And not a drop spilled. You ride well.'],
  ['the birthday cake', 'It is only a little leaning. So am I.'],
  ['the fiddle strings', 'There will be music tonight, then.'],
  ['the seed samples', 'Everything in here could be a field one day.'],
  ['the lost umbrella', 'I wondered where the rain was coming from.'],
  ['the clock spring', 'So that is what time it is.'],
  ['the jar of buttons', 'Forty-one. There were forty-two. I will find you, button.'],
];
const dayNo = () => Math.floor((G.days * 24 + W.hour - 5) / 24),
  roadPay = (a, b) => {
    const p = stp(a),
      q = stp(b);
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  };
function ordersAt(id) {
  const d = dayNo(),
    A = G.work[id];
  if (A && A.d === d) return A;
  const r = Math.random,
    others = ['home', ...STATIONS.map((s) => s.id)].filter((x) => x !== id),
    mix = (L) =>
      L.map((v) => [r(), v])
        .sort((a, b) => a[0] - b[0])
        .map((v) => v[1]),
    known = mix(others.filter((x) => x === 'home' || G.st.includes(x))),
    P = mix(PARCELS.map((p, i) => i)),
    Q = mix(GOODS.map((g, i) => i));
  /* one parcel in three may send you somewhere new */
  const to = [...known.slice(0, 2), ...mix(others.filter((x) => !known.slice(0, 2).includes(x)))].slice(0, 3),
    dest = id === 'home' ? 'home' : id;
  return (G.work[id] = {
    d,
    p: to.map((t, i) => ({ to: t, i: P[i], pay: Math.round(18 + roadPay(dest, t) * 0.055 + r() * 8) })),
    w: known.slice(0, 3).map((t, i) => {
      const c = 2 + Math.floor(r() * (i ? 5 : 2)),
        D = roadPay(dest, t);
      return { to: t, g: Q[i], c, d: Math.round(D), pay: Math.round((26 + D * 0.07) * (1 + c * 0.4)), need: 24 + c * 6 };
    }),
  });
}
const BAGS = 3,
  personAt = (st) => (st === 'home' ? 'maren' : st);
function takeParcel(id, i) {
  const o = ordersAt(id).p[i];
  if (!o || o.got || G.jobs.length >= BAGS) return;
  o.got = 1;
  const [n, say] = PARCELS[o.i],
    j = { id: 'j' + G.nid++, from: id, to: personAt(o.to), n, say, pay: o.pay };
  G.jobs.push(j);
  follow(j.id);
  snd('quest');
  UI.banner(cap1(n), `For ${nameOf(j.to)} at ${placeName(o.to)}.`);
  save();
}
const cartHere = () => !!W.cart && Math.hypot(W.cart.x - G.p.x, W.cart.z - G.p.z) < 60;
/* o: {k: what it looks like, n: name, c: how much, to or stops, need, pay, frail, melt, q: for which quest} */
function loadUp(o) {
  G.haul = { cond: 1, ...o, stops: o.stops && o.stops.slice(), c0: o.c };
  if (W.cart) {
    W.cart.load = o.c;
    W.cart.kind = o.k;
  }
  snd('build');
  UI.dirty = 1;
}
function takeHaul(id, i) {
  const o = ordersAt(id).w[i];
  if (!o || o.got || G.haul || !cartHere()) return;
  const g = GOODS[o.g];
  o.got = 1;
  loadUp({ k: g.k, n: g.n, frail: g.frail, c: o.c, to: o.to, pay: o.pay, need: o.need, from: id });
  follow('haul');
  UI.banner(cap1(g.n), `For ${placeName(o.to)}. Drive smoothly and it all arrives.`);
  save();
}
function dropLoad() {
  const H_ = G.haul;
  if (!H_) return;
  if (H_.q && QM[H_.q]) {
    const q = QM[H_.q],
      i = q.g.findIndex((g) => g.load);
    if (i >= 0 && G.q[q.id]) G.q[q.id] = G.q[q.id].map((v, k) => (k >= i ? 0 : v));
    if (q.id === 'w_hay') {
      G.q.w_hay = q.g.map(() => 0);
      layBales();
    }
  }
  G.haul = null;
  if (W.cart) W.cart.load = 0;
  if (G.track === 'haul') G.track = null;
  UI.dirty = 1;
  save();
}
function haulTask() {
  const H_ = G.haul,
    on = W.cart && W.cart.hit;
  return {
    id: 'haul',
    kind: 'haul',
    title: cap1(H_.n),
    lines: [
      { t: `Drive to ${placeName(H_.to)}` },
      ...(H_.k === 'seat' ? [] : [{ t: `${Math.round(H_.cond * 100)}% sound` }]),
      ...(on ? [] : [{ t: 'Hitch up your wagon' }]),
    ],
    to: on ? placeSpot(H_.to) : cartSpot(),
    place: H_.to,
    hint: 'Drive in and it will be unloaded.',
    pay: H_.pay,
  };
}
/* melting, and unloading when the wagon rolls in */
function haulStep(dt) {
  const H_ = G.haul;
  if (!H_ || !H_.melt || !W.cart) return;
  const r = W.region ? W.region.id : 'home';
  if (r === 'frost') return;
  const sun = W.hour > 9 && W.hour < 17 ? 1.3 : 0.75,
    k = [1, 1.35, 0.9, 0.25][W.wx.si] * (r === 'mesa' ? 2 : 1);
  H_.cond = Math.max(0.15, H_.cond - 0.00095 * sun * k * dt);
  if (Math.random() < dt * 5 && e_(W.cart))
    part(W.cart.x + R1() * 0.9, W.cart.y + 0.85, W.cart.z + R1() * 0.9, 0, -0.2, 0, 0.03, [0.8, 0.94, 1], 0.5, 0.9, 7);
}
const e_ = (C) => Math.hypot(C.x - G.p.x, C.z - G.p.z) < 40;
function haulCheck() {
  const H_ = G.haul;
  if (!H_ || !W.cart || !cartHere()) return;
  const L = H_.stops || (H_.to ? [H_.to] : []),
    id = L.find((t) => {
      const s = stp(t);
      return Math.hypot(W.cart.x - s[0], W.cart.z - s[1]) < (t === 'home' ? 50 : (STATIONS.find((q) => q.id === t) || {}).R || 44);
    });
  if (!id) return;
  const h = activeHorse(),
    sound = Math.round(H_.cond * 100),
    who = nameOf(personAt(id));
  if (H_.stops) {
    /* a round: a share at each stop */ H_.stops = H_.stops.filter((x) => x !== id);
    const n = Math.round(H_.c0 / 3);
    H_.c = Math.max(0, H_.c - n);
    W.cart.load = H_.c;
    snd('build');
    snd('coin');
    G.qx[H_.q] = { cond: H_.cond };
    if (!H_.stops.length) G.haul = null;
    UI.banner(
      placeName(id),
      `${who} rolls off ${n} ${H_.n}. ${H_.stops.length ? `Next: ${listed(H_.stops.map(placeName))}.` : 'That was the last of them.'}`,
    );
    ev('drop:' + id);
    if (!H_.stops.length) ev('haul');
    save();
    return;
  }
  G.haul = null;
  W.cart.load = 0;
  if (h) {
    learn(h, 'str', 0.5 + H_.c * 0.12);
    addTrust(h, 3);
  }
  ev('haul');
  snd('win');
  if (H_.lift) {
    give('bits', H_.pay);
    ev('lift');
    if (H_.say) UI.speak(W.pr, H_.n, H_.say);
    UI.banner(placeName(id), `${H_.n} climbs down. ${H_.pay} bits.`);
  } else if (H_.q) {
    G.qx[H_.q] = { cond: H_.cond };
    UI.banner(placeName(id), H_.k === 'seat' ? `${H_.n} is here.` : `${cap1(H_.n)}, ${sound}% sound.`);
    ev('haul:' + H_.q);
    if (H_.k === 'seat') townFolk();
  } else {
    const pay = Math.round(H_.pay * (0.3 + 0.7 * H_.cond));
    give('bits', pay);
    UI.banner(`Delivered to ${placeName(id)}`, `${cap1(H_.n)}, ${sound}% sound. ${pay} bits.`);
    if (G.track === 'haul') {
      const T = tasks();
      G.track = T.length ? T[0].id : null;
    }
  }
  save();
}

/* ---------- Pip, and the hay ---------- */
const PIP = [-60, 930];
/* back: she has been found, and waits at the station until Odo has been told */
function spawnPip(back) {
  if (W.horses.some((e) => e.pip)) return;
  const r = rng(31),
    d = newHorse('runner', r, { name: 'Pip' });
  d.coat = makeCoat('palomino', 1, r);
  const s = stp('gold'),
    e = back ? spawn(d, s[0] + 7, s[1] + 5, { pip: true, ai: 'stand', aiT: 9e9 }) : spawn(d, ...PIP, { pip: true, rad: 10 });
  e.d.id = -5;
}
function layBales() {
  const r = rng(77),
    s = stp('gold'),
    L = [];
  for (let k = 0; k < 400 && L.length < 6; k++) {
    const a = r() * TAU,
      d = 70 + r() * 110,
      x = s[0] + Math.sin(a) * d,
      z = s[1] + Math.abs(Math.cos(a)) * d;
    if (!dry(x, z) || steepAt(x, z) > 0.25 || ROADD[tAt(x, z)] < 30 || L.some((b) => Math.hypot(b[0] - x, b[1] - z) < 26)) continue;
    let ok = 1;
    nearProps(x, z, 5, SOLID, () => {
      ok = 0;
    });
    if (ok) L.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, 0]);
  }
  G.bales = L;
}
const baleNear = () => {
  const C = W.cart;
  if (!C || !C.hit || !G.q.w_hay || goalMet(QM.w_hay, 0)) return null;
  return (G.bales || []).find((b) => !b[2] && Math.hypot(b[0] - C.x, b[1] - C.z) < 6.5) || null;
};
function heave(b) {
  if (G.haul && G.haul.q !== 'w_hay') return UI.toast('Unload the wagon first');
  const e = W.cart.hit;
  if (e.v > 2) return UI.toast('Pull up beside it first');
  if (!G.haul) loadUp({ k: 'hay', n: 'hay', c: 0, q: 'w_hay' });
  b[2] = 1;
  G.haul.c = G.haul.c0 = (G.bales || []).filter((q) => q[2]).length;
  W.cart.load = G.haul.c;
  snd('rub');
  snd('land', 0.5);
  leaves(b[0], hAt(b[0], b[1]) + 1, b[1], C.hay, 9);
  ev('bale');
  if (goalMet(QM.w_hay, 0)) {
    G.haul.to = 'gold';
    UI.toast('That is all of it. Back to Odo.');
  }
  save();
}

/* ---------- the journal ---------- */
const rewardHTML = (r) =>
  `<div class="costs">${Object.entries(r)
    .map(([k, v]) =>
      k === 'recipe' ? `<span class="cost">${ic('recipe', 20)}Pattern</span>` : `<span class="cost">${ic(k, 20)}${v}</span>`,
    )
    .join('')}</div>`;
function taskHTML(t) {
  const on = G.track === t.id,
    d = t.to ? Math.round(Math.hypot(t.to.x - G.p.x, t.to.z - G.p.z)) : 0;
  return `<article class="q ${on ? 'hi' : ''}"><h3>${esc(t.title)}</h3>${t.lines.map((l) => `<p class="${l.done ? 'done' : ''}">${esc(l.t)}${l.b > 1 ? `, ${l.a} of ${l.b}` : ''}</p>`).join('')}${t.q ? `<p class="note">${esc(t.q.by)}, ${esc(placeName(FOLK[t.q.at || 'maren'].st))}${t.to ? `. ${esc(t.to.l)}, ${d} m` : ''}</p>${rewardHTML(t.q.r)}` : `<p class="note">${t.to ? `${esc(t.to.l)}, ${d} m` : ''}</p><div class="costs"><span class="cost">${ic('bits', 20)}${t.pay}</span></div>`}
  <div class="row">${on ? btn('Following', 'track:', { c: 'ghost sm', off: 1 }) : btn('Follow', 'track:' + t.id, { c: 'sm' })}${t.kind === 'job' ? btn(UI.sure === 'j' + t.id ? 'Yes, give it back' : 'Give up', 'giveup:' + t.id, { c: UI.sure === 'j' + t.id ? 'red sm' : 'ghost sm' }) : t.kind === 'haul' ? btn(UI.sure === 'load' ? 'Yes, unload it' : 'Give up', 'dropload', { c: UI.sure === 'load' ? 'red sm' : 'ghost sm' }) : ''}</div></article>`;
}
function journal() {
  const T = tasks(),
    Q = T.filter((t) => t.kind === 'quest'),
    O = T.filter((t) => t.kind !== 'quest'),
    n = mainNext(),
    N = Object.keys(FOLK).filter((id) => id !== 'wilma' && (id === 'maren' || G.st.includes(FOLK[id].st)) && openFor(id));
  return `<h2>Quests</h2>${Q.map(taskHTML).join('') || `<p class="note">${n ? 'Maren has something for you.' : 'Nothing on the go. Ask around at the stations.'}</p>`}
    ${O.length ? `<h3 class="hh">Work orders</h3>${O.map(taskHTML).join('')}` : ''}${N.length ? `<h3 class="hh">Somebody is asking for you</h3>${N.map((id) => `<div class="line"><span>${nameOf(id)}<small>${placeName(FOLK[id].st)}</small></span><small>${esc(openFor(id).n)}</small></div>`).join('')}` : ''}${legendsHTML()}${troveHTML()}
    <h3 class="hh">Races</h3>${COURSES.map((c) => {
      const r = G.race[c.id];
      const m = r ? r.m : 0;
      return `<div class="line"><span>${c.name}</span><small>${r ? ['No medal yet', 'Bronze', 'Silver', 'Gold'][m] + ', best ' + fmtT(r.t) : 'Not run yet'}${
        m < 3
          ? '<br>' +
            [
              ['Bronze', c.bronze],
              ['Silver', c.silver],
              ['Gold', c.gold],
            ]
              .slice(m)
              .map((q) => `<span class="nw">${q[0]} ${fmtT(q[1])}</span>`)
              .join(' ')
          : ''
      }</small></div>`;
    }).join('')}
    <h3 class="hh">Island record</h3><div class="rec"><div><b>${G.qd.length}/${QUESTS.length}</b>quests done</div><div><b>${G.tamed}</b>horses tamed</div><div><b>${(G.dist / 1000).toFixed(1)}</b>km ridden</div><div><b>${(G.cnt.parcel || 0) + (G.cnt.haul || 0)}</b>orders delivered</div><div><b>${G.cnt.favour || 0}</b>favours for travellers</div><div><b>${G.reg.length}/8</b>regions seen</div></div>`;
}
function workPage(id = 'home') {
  UI.hid = id;
  const A = ordersAt(id),
    H_ = G.haul,
    e = W.cart && W.cart.hit,
    str = e ? Math.round(statOf(e.d, 'str')) : 0,
    here = cartHere(),
    mine = tasks().filter((t) => t.kind === 'job' || t.kind === 'haul'),
    full = G.jobs.length >= BAGS;
  return `<h2>Work orders</h2><p class="note">${esc(placeName(id))}. New ones every morning, and these stay put until then.</p>${mine.length ? `<h3 class="hh">You are carrying</h3>${mine.map(taskHTML).join('')}` : ''}<h3 class="hh">For your saddlebags</h3><p class="note">${G.jobs.length} of ${BAGS} pockets full. Hand each parcel to the person it is for.</p>${A.p.map((o, i) => `<article class="q"><h3>${esc(cap1(PARCELS[o.i][0]))}</h3><p>For ${nameOf(personAt(o.to))} at ${esc(placeName(o.to))}, ${Math.round(roadPay(id, o.to))} m</p><div class="costs"><span class="cost">${ic('bits', 20)}${o.pay}</span></div>${btn(o.got ? 'Taken' : full ? 'Saddlebags are full' : 'Take it', 'parcel:' + i, { off: o.got || full })}</article>`).join('')}
  <h3 class="hh">For the wagon</h3>${!G.gear.wagon ? '<p class="note">These need a wagon. A level 2 workshop can build one.</p>' : `<p class="note">${!here ? 'Bring your wagon here to load it.' : !e ? 'Hitch a horse to the wagon to take a load.' : `${esc(e.d.name)} pulls with ${str} Strength.`} Smooth driving keeps the load sound, and sound loads pay in full.</p>`}${
    A.w
      .map((o, i) => {
        const g = GOODS[o.g],
          weak = str < o.need;
        return `<article class="q"><h3>${esc(cap1(g.n))}</h3><p>${o.c} ${{ barrel: 'barrels', sack: 'sacks', hay: 'bales', log: 'bundles', bell: 'ropes round it' }[g.k] || 'crates'}, to ${esc(placeName(o.to))}, ${o.d} m. Needs ${o.need} Strength.${g.frail ? ' Breaks easily.' : ''}</p><div class="costs"><span class="cost">${ic('bits', 20)}${o.pay}</span></div>${btn(o.got ? 'Taken' : H_ ? 'Wagon is full' : e && weak ? 'Not strong enough' : 'Load up', 'load:' + i, { off: o.got || H_ || !e || !here || weak })}</article>`;
      })
      .join('') || '<p class="note">Find a station first, so there is somewhere to deliver to.</p>'
  }`;
}
