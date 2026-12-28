'use strict';
/* ui.js — HUD, menus, map, dialogue, input. */
const $ = (id) => document.getElementById(id),
  esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sv = (b, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${b}</svg>`;
const flowerI = (c) =>
  `<g fill="${c}"><circle cx="12" cy="6.4" r="3.4"/><circle cx="17.2" cy="10.2" r="3.4"/><circle cx="15.2" cy="16.2" r="3.4"/><circle cx="8.8" cy="16.2" r="3.4"/><circle cx="6.8" cy="10.2" r="3.4"/></g><circle cx="12" cy="11.6" r="2.8" fill="#ffe9a8"/>`;
const ICON = {
  apple:
    '<path d="M12 7c-2-1.600-7-1.400-7 4.500C5 16.500 8.500 21 12 20c3.500 1 7-3.500 7-8.500C19 5.600 14 5.400 12 7z" fill="#e2452f"/><path d="M12 7c0-2 .6-3.200 1.600-4" stroke="#6b4530" stroke-width="1.600" fill="none"/><path d="M13 5.200c2.200-1.900 4.300-1.600 5-1.200-.6 1.700-2.700 2.700-5 1.200z" fill="#6fae49"/>',
  carrot:
    '<path d="M6 19.500C4.600 18 9 9.500 12.500 8.500c2-.5 3.700 1.200 3.200 3.200C14.700 15 7.300 20.700 6 19.500z" fill="#f08a2c"/><path d="M14 9c0-3 1-5 2.200-5.500C17 5 16.500 7 15 9.500M15 9.500c2.500-1.600 4.700-1.800 5.600-1-1 1.500-3 2.200-5.600 2" fill="#6fae49"/>',
  sunroot:
    '<path d="M6 19.500C4.600 18 9 9.500 12.500 8.500c2-.5 3.700 1.200 3.200 3.200C14.700 15 7.300 20.700 6 19.500z" fill="#ffd04a"/><path d="M14 9c0-3 1-5 2.200-5.500C17 5 16.500 7 15 9.500M15 9.500c2.500-1.600 4.700-1.800 5.600-1-1 1.500-3 2.200-5.600 2" fill="#a5cf5b"/><path d="M4 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#fff3bd"/>',
  seed: '<g fill="#c99a5a"><ellipse cx="8" cy="14" rx="2.600" ry="4" transform="rotate(-20 8 14)"/><ellipse cx="15.500" cy="15.500" rx="2.600" ry="4" transform="rotate(25 15.500 15.500)"/><ellipse cx="12.500" cy="7.500" rx="2.500" ry="3.800"/></g>',
  wood: '<rect x="3" y="12.500" width="16" height="6.500" rx="3.200" fill="#8a5a3a"/><circle cx="18" cy="15.700" r="3.200" fill="#e0b880"/><rect x="5" y="5.500" width="14" height="6.500" rx="3.200" fill="#a06a45"/><circle cx="18" cy="8.700" r="3.200" fill="#ecc892"/>',
  stone: '<path d="M4 16l3-7 6-3 6 4 1.500 6-4 3.500H7z" fill="#a9aba8"/><path d="M7 9l6-3 6 4-6 2z" fill="#cfd0cb"/>',
  iron: '<path d="M4 16l3-7 6-3 6 4 1.500 6-4 3.500H7z" fill="#7a8290"/><path d="M9 11l2-1 1.500 2-2 1zM14 14l2.500-1 .8 2-2.300.8zM8.500 16l2-.5.5 1.500-2 .3z" fill="#f0b46a"/>',
  fibre:
    '<path d="M8 21c1-6 1-10-2-16M12 21c0-7 .5-11 0-18M16 21c-1-6-1-10 2-16" stroke="#cdbb77" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M6.500 14.500h11" stroke="#8a6a45" stroke-width="2.400"/>',
  leather:
    '<path d="M5 5c3 1 11 1 14 0-1 3-.5 5 1 7-2 1.500-2.500 4-2 7-3-1-9-1-12 0 .5-3 0-5.500-2-7 1.500-2 2-4 1-7z" fill="#b06a3c"/><path d="M8.500 8.500c2 .5 5 .5 7 0" stroke="#e0a878" stroke-width="1.300" fill="none"/>',
  bluebell: flowerI('#7b93f2'),
  marigold: flowerI('#f5b22e'),
  poppy: flowerI('#e2503c'),
  frostbloom: flowerI('#dfeafa'),
  bits: '<circle cx="12" cy="12" r="8.500" fill="#e8b23c"/><circle cx="12" cy="12" r="6" fill="#ffd970"/><path d="M9 15V9.800a3 3 0 0 1 6 0V15" stroke="#b07a1c" stroke-width="2" fill="none"/>',
  posy: '<circle cx="8" cy="8.500" r="4.600" fill="#7b93f2"/><circle cx="16.500" cy="9.500" r="4.600" fill="#f5b22e"/><circle cx="11.500" cy="16" r="4.600" fill="#e2503c"/><g fill="#ffe9a8"><circle cx="8" cy="8.500" r="1.500"/><circle cx="16.500" cy="9.500" r="1.500"/><circle cx="11.500" cy="16" r="1.500"/></g>',
  lasso:
    '<ellipse cx="13" cy="8" rx="7.500" ry="4.200" stroke="currentColor" stroke-width="2.200" fill="none"/><path d="M6 9.500c-1.500 4 3 4.500 5 6.500 1.300 1.300 0 3.500-3 5" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/><circle cx="6.200" cy="9.300" r="1.700" fill="currentColor"/>',
  brush:
    '<path d="M4 9.500c0-3 16-3 16 0V13H4z" fill="currentColor"/><path d="M5.500 14.500v5M9 14.500v6M12.500 14.500v5M16 14.500v6M18.700 14.500v5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  trick:
    '<path d="M12 2.500l2.700 6 6.500.7-4.900 4.400 1.400 6.500L12 16.700 6.300 20.100l1.400-6.500L2.800 9.200l6.500-.7z" fill="currentColor"/>',
  camera:
    '<path d="M3 8.500A1.500 1.500 0 0 1 4.500 7H7l1.500-2.500h7L17 7h2.500A1.500 1.500 0 0 1 21 8.500v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 17.500z" fill="none" stroke="currentColor" stroke-width="2.100"/><circle cx="12" cy="13" r="3.600" fill="none" stroke="currentColor" stroke-width="2.100"/>',
  wagon:
    '<path d="M2.500 8h13l1.500 5H4z" fill="currentColor"/><circle cx="9.500" cy="16" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.500 12v8M5.500 16h8M17 12l5-2.500" stroke="currentColor" stroke-width="1.700" stroke-linecap="round"/>',
  leave:
    '<path d="M10 4H5v16h5M9 12h11M16 7.500l4.500 4.500-4.500 4.500" stroke="currentColor" stroke-width="2.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  shoe: '<path d="M7 20V11a5 5 0 0 1 10 0v9" stroke="#ffd257" stroke-width="4" fill="none"/>',
  bell: '<path d="M12 3.500c4 0 5.500 3.200 5.800 7 .3 3.600 1 4.700 2.200 6.500H4c1.200-1.800 1.900-2.900 2.200-6.500.3-3.800 1.800-7 5.800-7z" fill="#ffd257"/><circle cx="12" cy="19" r="2.300" fill="#c98b2c"/>',
  plume:
    '<path d="M5 20.500C7 12 11 5.500 19.500 3c.6 7.500-4 13-11.500 14z" fill="#ffd257"/><path d="M4 21.500C8 15 12 10 17 6" stroke="#c98b2c" stroke-width="1.600" fill="none"/>',
  bottle:
    '<path d="M10 2.500h4v5c2.300 1 3 2.600 3 5V20a1.500 1.500 0 0 1-1.500 1.500h-7A1.500 1.500 0 0 1 7 20v-7.500c0-2.400.7-4 3-5z" fill="#6fb59a"/><path d="M9.300 13h5.400v6H9.300z" fill="#fff3d6"/><path d="M10 2.500h4v2.400h-4z" fill="#b98a5a"/>',
  recipe:
    '<path d="M6 4h11v14a2.500 2.500 0 0 0 2.500 2.500H8.500A2.500 2.500 0 0 1 6 18z" fill="#f3e2b8"/><path d="M8.500 8h6M8.500 11h6M8.500 14h4" stroke="#a8804e" stroke-width="1.400"/>',
  hand: '<path d="M8 21c-2-2-4.500-5.500-5-7.500 1.300-.9 2.600 0 4 1.700V6.200a1.400 1.400 0 0 1 2.800 0V4.400a1.400 1.400 0 0 1 2.800 0v1.300a1.400 1.400 0 0 1 2.800 0v1.900a1.400 1.400 0 0 1 2.800 0V15c0 3.500-1.500 5-2.500 6z" fill="currentColor"/>',
  spur: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12.500h15.500a2.700 2.700 0 1 1-2.700 2.700M3 17h8a2.500 2.500 0 1 1-2.500 2.500" stroke="currentColor" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  jump: '<path d="M4 18c3-10 11-12 15-5" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M20.500 7v7h-7z" fill="currentColor"/>',
  sneak:
    '<path d="M3 13c4-5.500 14-5.500 18 0-4 5.500-14 5.500-18 0z" stroke="currentColor" stroke-width="2.200" fill="none"/><circle cx="12" cy="13" r="2.600" fill="currentColor"/><path d="M5 5l14 3" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  down: '<path d="M12 4v12M6.500 11l5.500 5.500 5.500-5.500M5 20.500h14" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  fence:
    '<path d="M5 20.500V7.500l2-3 2 3v13zM15 20.500V7.500l2-3 2 3v13z" fill="currentColor"/><path d="M2 11h20M2 16h20" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
  turn: '<path d="M19 12.500a7 7 0 1 1-2.200-5.100" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M20.500 3v6.200h-6.200z" fill="currentColor"/>',
  undo: '<path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H15a5 5 0 0 1 0 10h-4" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  check:
    '<path d="M5 12.500l5 5 9.500-11" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  lift: '<path d="M12 14V4M7.500 8L12 3.500 16.500 8M4 15v5h16v-5" stroke="currentColor" stroke-width="2.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  whistle:
    '<circle cx="9" cy="14" r="5.500" fill="currentColor"/><path d="M9 8.500h12v4.500h-7z" fill="currentColor"/><path d="M8 5.500l-1-2.500M12 5.500l1-2.500" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  menu: '<path d="M4 6.500h16M4 12h16M4 17.500h16" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
  x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>',
};
const ic = (k, s) => sv(ICON[k] || '', s);
/* the race marker: a flag for the finish, and which way to turn */
const FLAG =
    '<path d="M6 21.500V3" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M7 3.500h13l-3.200 4.700L20 13H7z" fill="currentColor"/>',
  TURN =
    '<path d="M4.500 4l7.500 8-7.500 8M12.500 4l7.500 8-7.500 8" fill="none" stroke="currentColor" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/>';
const btn = (label, act, o = {}) => `<button class="b ${o.c || ''}" data-do="${esc(act)}" ${o.off ? 'disabled' : ''}>${label}</button>`;
const costHTML = (c) =>
  Object.entries(c || {})
    .map(([k, n]) => {
      const have = k === 'bits' ? G.bits : G.inv[k] || 0;
      return `<span class="cost ${have < n ? 'short' : ''}">${ic(k, 20)}${have < n ? have + '/' : ''}${n}</span>`;
    })
    .join('');
const pips = (n, m) => `<span class="pips">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const mins = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s > 90 ? Math.ceil(s / 60) + ' min' : s + ' s';
};

const thumbs = new Map();
function horsePic(h, w = 280, hh = 200, o = {}) {
  const k = [
    h.id,
    h.coat.seed,
    h.kind,
    h.saddle,
    h.blanket,
    h.mane,
    h.tail,
    h.rib,
    h.dyeS,
    h.dyeB && h.dyeB.join(''),
    h.foal ? 1 : 0,
    w,
    o.k || '',
  ].join();
  if (!thumbs.has(k)) {
    if (thumbs.size > 90) thumbs.clear();
    thumbs.set(k, portrait(h, w, hh, o).toDataURL());
  }
  return thumbs.get(k);
}
function buildPic(id, t) {
  const k = 'b' + id + t;
  if (!thumbs.has(k)) {
    const r = { ring: 13, orchard: 10, field: 9, stable: [0, 7, 9, 11, 13][t], cottage: [0, 6, 8, 9][t], board: 3 }[id] || 6.4,
      m =
        id === 'orchard'
          ? (() => {
              const g = new Geo();
              BMESH.orchard(t)(g);
              return g.build();
            })()
          : bMesh(id, t);
    thumbs.set(k, propShot(m, 220, 150, r, id === 'field' || id === 'ring' ? 0.4 : r * 0.26).toDataURL());
  }
  return thumbs.get(k);
}
function tackPic(t, k) {
  const key = 't' + t + k;
  if (!thumbs.has(key)) {
    const h = {
      id: -1,
      coat: { a: '#c9a06a', b: '#c9a06a', m: '#3a2b22', p: '#3a2b22', pa: 0.6, pat: 0 },
      kind: 'mustang',
      size: 1.02,
      saddle: t === 'saddle' ? k : '',
      blanket: t === 'blanket' ? k : '',
    };
    thumbs.set(key, portrait(h, 220, 150, { a: 1.32, d: 3.0, fov: 0.47, y: 1.95, at: [0, 1.24, -0.1] }).toDataURL());
  }
  return thumbs.get(key);
}

const UI = {
  isOpen: false,
  talking: null,
  dirty: 1,
  tab: 'horses',
  sel: null,
  mapDirty: 1,
  toast(t) {
    const d = document.createElement('div');
    d.textContent = t;
    $('toasts').append(d);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => d.classList.add('out'), 3200);
    setTimeout(() => d.remove(), 3700);
  },
  /* nothing to read in the middle of a race: it is said the next time instead */
  tip(id, t) {
    if (W.race || G.tips.includes(id)) return;
    G.tips.push(id);
    this.toast(t);
  },
  gain(k, n) {
    const L = $('gains'),
      old = [...L.children].find((e) => e.dataset.k === k && !e.classList.contains('out'));
    if (old) {
      old.dataset.n = +old.dataset.n + n;
      old.lastChild.textContent = '+' + old.dataset.n;
      clearTimeout(old.t1);
      clearTimeout(old.t2);
      old.t1 = setTimeout(() => old.classList.add('out'), 2200);
      old.t2 = setTimeout(() => old.remove(), 2700);
      return;
    }
    const d = document.createElement('div');
    d.dataset.k = k;
    d.dataset.n = n;
    d.innerHTML = ic(k, 26) + `<b>+${n}</b>`;
    d.title = k === 'bits' ? 'Bits' : ITEMS[k].n;
    L.append(d);
    d.t1 = setTimeout(() => d.classList.add('out'), 2200);
    d.t2 = setTimeout(() => d.remove(), 2700);
  },
  queue: [],
  banner(a, b) {
    this.queue.push([a, b]);
    if (!this.bT) this.nextBanner();
  },
  nextBanner() {
    if (this.isOpen || W.tame || W.train || W.tug || W.care || W.ph || W.plan) {
      this.bT = setTimeout(() => this.nextBanner(), 400);
      return;
    }
    const q = this.queue.shift(),
      e = $('banner');
    if (!q) {
      this.bT = 0;
      return;
    }
    e.innerHTML = `<b>${esc(q[0])}</b><span>${esc(q[1] || '')}</span>`;
    e.classList.add('show');
    void e.offsetWidth;
    e.classList.add('on');
    this.bT = setTimeout(
      () => {
        e.classList.remove('on');
        this.bT = setTimeout(() => {
          e.classList.remove('show');
          this.nextBanner();
        }, 350);
      },
      3300 + (q[1] || '').length * 18,
    );
  },
  region(r, first) {
    if (first) this.banner(r.name, r.note);
    else {
      const e = $('region');
      e.textContent = r.name;
      e.classList.add('on');
      clearTimeout(this.rT);
      this.rT = setTimeout(() => e.classList.remove('on'), 2600);
    }
  },
  flash(t) {
    const e = $('flash');
    e.textContent = t;
    e.classList.remove('on');
    void e.offsetWidth;
    e.classList.add('on');
  },
  fade(fn) {
    const e = $('fade');
    e.classList.add('on');
    setTimeout(() => {
      fn();
      setTimeout(() => e.classList.remove('on'), 260);
    }, 420);
  },

  /* dialogue */
  say(name, lines, after, choices) {
    this.close();
    In.mx = In.my = 0;
    this.talking = { name, lines, i: 0, after, choices };
    $('talk').hidden = false;
    $('hud').classList.add('quiet');
    this.drawTalk();
  },
  drawTalk() {
    const t = this.talking,
      last = t.i >= t.lines.length - 1;
    $('talk').innerHTML =
      `<b>${esc(t.name)}</b><p>${esc(t.lines[t.i])}</p>` +
      (last && t.choices
        ? `<div class="row">${t.choices.map((c, i) => btn(esc(c[0]), 'choice:' + i, { c: i ? 'ghost' : '' })).join('')}</div>`
        : `<small>${last ? 'Tap to close' : 'Tap to go on'}</small>`);
  },
  next() {
    const t = this.talking;
    if (!t) return;
    if (t.i < t.lines.length - 1) {
      t.i++;
      snd('step');
      return this.drawTalk();
    }
    if (t.choices) return;
    this.hush();
    if (t.after) t.after();
  },
  hush() {
    this.talking = null;
    $('talk').hidden = true;
    $('hud').classList.remove('quiet');
  },

  /* photo mode, care and the rope */
  shout(t) {
    const e = $('phCard').hidden ? null : $('phNew');
    if (e) e.textContent = t;
    else this.toast(t);
  },
  photoUI() {
    const q = W.ph,
      h = trickHorse(),
      L = [
        ['look', 'Look here'],
        ['wave', 'Wave'],
        ...['rear', 'bow', 'lie', 'dance'].filter((n) => h && knows(h.d, n) && !(TRICKS[n].foot && W.ride)).map((n) => [n, TRICKS[n].n]),
      ];
    $('phPose').innerHTML =
      L.map(([k, n]) => `<button data-do="ppose:${k}" class="${q.pose === k ? 'on' : ''}">${n}</button>`).join('') +
      `<button data-do="pcard" class="${q.card ? 'on' : ''}">Postcard frame</button>`;
    $('phFilt').innerHTML = Object.keys(FILT)
      .map((k) => `<button data-do="pfilt:${k}" class="${q.f === k ? 'on' : ''}">${FILT[k][0]}</button>`)
      .join('');
    $('phHour').value = W.hour;
    $('phH').value = q.h;
    $('c').style.filter = q.f === 'plain' ? '' : cssF(q.f);
  },
  care(on) {
    $('care').hidden = !on;
    $('hud').classList.toggle('caring', on);
    this.dirty = 1;
    if (on) {
      $('caName').textContent = W.care.e.d.name;
      this.careText();
    }
    this.mute(on);
  },
  careText(t) {
    const C = W.care;
    if (!C) return;
    $('caText').textContent = t || (C.hoof >= 0 ? 'Tap to pick out each hoof.' : 'Drag across the coat to brush it.');
    $('caHoof').textContent = C.hoof >= 0 ? 'Brush' : 'Hooves';
    this.careBar();
  },
  careBar() {
    const h = W.care.e.d;
    $('caBar').style.width = Math.round(cleanOf(h) * 100) + '%';
    $('caPct').textContent = Math.round(cleanOf(h) * 100) + '%';
    $('caPips').innerHTML = hoofOf(h)
      .map((v) => `<i class="${v < 0.12 ? 'on' : ''}"></i>`)
      .join('');
  },
  tug(on) {
    $('tame').hidden = !on;
    $('tame').classList.toggle('rope', on);
    $('hud').classList.toggle('taming', on);
    $('tHint').textContent = on
      ? 'Hold to pull, let go to give. Keep the marker in the bright part'
      : 'Steer to stay in the bright zone, and soothe';
    if (on) $('tZone').style.width = W.tug.zw * 2 + '%';
    else $('tZone').style.left = '50%';
    this.dirty = 1;
    this.mute(on);
  },
  tricks(on) {
    const P = $('tricks'),
      h = trickHorse();
    this.trOpen = on = !!(on && h && W.mode === 'play');
    P.hidden = !on;
    $('bTrick').classList.toggle('on', on);
    if (!on) return;
    P.innerHTML =
      `<b>${esc(h.d.name)}</b>` +
      Object.entries(TRICKS)
        .map(([k, t]) =>
          knows(h.d, k)
            ? `<button data-do="trick:${k}" ${t.foot && W.ride ? 'disabled' : ''}>${t.n}</button>`
            : `<button data-do="teach:${k}" class="new" ${h.d.trust < t.t ? 'disabled' : ''}>${h.d.trust < t.t ? `${t.n}, ${t.t} trust` : `Teach ${t.n.toLowerCase()}`}</button>`,
        )
        .join('');
  },

  /* laying out your land */
  planUI() {
    const q = W.plan;
    if (!q) return;
    $('plTabs').innerHTML = SHELF.map(([k, n]) => `<button data-do="plg:${k}" class="${k === q.g ? 'on' : ''}">${n}</button>`).join('');
    this.planRow(true);
    this.planTick();
    const on = $('plTabs').querySelector('.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  },
  planRow(see) {
    const q = W.plan,
      R_ = $('plRow'),
      x = R_.scrollLeft;
    R_.innerHTML = Object.keys(PIECE)
      .filter((k) => PIECE[k].g === q.g)
      .map((k) => {
        const v = choices(k) ? q.v[k] || 0 : 0;
        return `<button class="pc ${k === q.k && !q.del ? 'on' : ''}" data-do="plk:${k}"><img src="${piecePic(k, v)}" alt="" width="88" height="59"><b>${PIECE[k].n}</b><span>${((
          c,
        ) => {
          const F = Object.keys(c).filter((m) => DYES.includes(m)),
            few = F.length > 1;
          return (
            Object.entries(c)
              .filter(([m]) => !few || !F.includes(m))
              .map(([m, n]) => `<i class="${(G.inv[m] || 0) < n ? 'short' : ''}">${ic(m, 16)}${n}</i>`)
              .join('') +
            (few
              ? `<i class="${F.some((m) => (G.inv[m] || 0) < c[m]) ? 'short' : ''}">${ic('posy', 16)}${F.reduce((a, m) => a + c[m], 0)}</i>`
              : '')
          );
        })(costOf(k, v))}</span></button>`;
      })
      .join('');
    R_.scrollLeft = x;
    const on = see && R_.querySelector('.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  },
  planDirty() {
    if (!W.plan) return;
    planThink();
    this.planRow();
    this.planTick();
  },
  planNo() {
    const e = $('plInfo');
    e.classList.remove('no');
    void e.offsetWidth;
    e.classList.add('no');
  },
  planTick() {
    const q = W.plan;
    if (!q) return;
    const p = PIECE[q.k],
      C_ = !q.del && choices(q.k),
      run = p.run && !q.del,
      n = q.list.length,
      set = (e, h) => {
        if (e._s !== h) e.innerHTML = e._s = h;
      },
      go = q.del ? 'Take up' : run && !q.a ? 'Start' : run && n > 1 ? `Place ${n}` : 'Place';
    const B = $('plGo');
    set(B, `<b>${go}</b>`);
    B.classList.toggle('off', !q.ok);
    B.classList.toggle('del', !!q.del);
    $('plDel').classList.toggle('on', !!q.del);
    $('plUndo').disabled = !q.undo.length;
    $('plTurn').hidden = q.del ? !q.hit : run && !q.a;
    set($('plTurn'), run ? `<span>${ic('check', 26)}</span><small>End line</small>` : `<span>${ic('turn', 26)}</span><small>Turn</small>`);
    $('plTint').hidden = !C_;
    if (C_) {
      const v = planV(q),
        c =
          p.g === 'bed'
            ? { bluebell: '#7b93f2', marigold: '#f5b22e', poppy: '#e2503c', frostbloom: '#eef3fa' }[POSY[v][1][0]]
            : p.g === 'jump'
              ? '#' +
                PAINT[v][1]
                  .map((t) =>
                    Math.round(t * 255)
                      .toString(16)
                      .padStart(2, '0'),
                  )
                  .join('')
              : v
                ? '#f58f88'
                : '#ffdf90';
      set(
        $('plTint'),
        `<span><u style="background:${(p.g === 'bed' && !v) || (q.k === 'string' && v) ? 'conic-gradient(#7b93f2 0 33%,#f5b22e 0 66%,#e2503c 0)' : c}"></u></span><small>${C_[v]}</small>`,
      );
    }
    const cost = Object.entries(q.del ? (q.hit ? costOf(q.hit.k, q.hit.v) : {}) : q.cost)
      .filter(([, m]) => m)
      .map(([k, m]) => (q.del || m < 0 ? `<i>${ic(k, 18)}+${Math.abs(m)}</i>` : `<i>${ic(k, 18)}${m}<em>of ${G.inv[k] || 0}</em></i>`))
      .join('');
    set(
      $('plInfo'),
      q.del
        ? `<b>${q.hit ? PIECE[q.hit.k].n : 'Edit'}</b><span class="${q.hit && q.say ? 'why' : ''}">${!q.hit ? 'Pick a piece you have placed' : q.say ? esc(q.say) : 'Take up: ' + cost}</span>`
        : `<b>${p.n}</b><span class="${q.why ? 'why' : ''}">${q.why ? esc(q.why) : (q.note ? esc(q.note) + '. ' : '') + cost}</span>`,
    );
  },

  /* taming, training, racing overlays */
  mute(on) {
    $('notes').classList.toggle('off', on);
    if (on) $('toasts').textContent = '';
  },
  tame(on) {
    $('tame').hidden = !on;
    $('hud').classList.toggle('taming', on);
    this.dirty = 1;
    if (on) {
      $('tZone').style.width = W.tame.zone * 100 + '%';
    }
    this.mute(on);
  },
  pulse(ok) {
    const e = $('tame');
    e.classList.remove('ok', 'no');
    void e.offsetWidth;
    e.classList.add(ok ? 'ok' : 'no');
  },
  train(on) {
    $('train').hidden = !on;
    $('hud').classList.toggle('training', on);
    if (on) {
      const T = W.train;
      $('trName').textContent = T.trick ? `Teaching ${T.h.name}: ${TRICKS[T.trick].n.toLowerCase()}` : `${DRILLS[T.k].n} with ${T.h.name}`;
      $('trDots').innerHTML = '<i></i>'.repeat(T.n);
      $('train').style.setProperty('--c', DRILLS[T.k].c);
    }
    this.mute(on);
    this.dirty = 1;
  },
  trainHit(s) {
    const d = $('trDots').children[W.train.i - 1];
    if (d) d.className = ['miss', 'good', 'great'][s];
    $('trWord').textContent = ['Missed', 'Good', 'Perfect'][s];
  },
  race(on) {
    $('race').hidden = !on;
    $('hud').classList.toggle('racing', on);
    this.dirty = 1;
  },

  /* what stands on the screen just now: buttons, cards, the clock. Looked up a few times a second */
  solid() {
    const n = this.n || 0;
    if (this.box && this.boxN === n >> 2) return this.box;
    this.boxN = n >> 2;
    const L = [];
    for (const e of document.querySelectorAll('#btns>button,#hcard,#quest,#race,#mini,#clock,#mrow>button'))
      if (!e.hidden) {
        const r = e.getBoundingClientRect();
        if (r.width > 4) L.push([r.left - 6, r.top - 4, r.right + 6, r.bottom + 12]);
      }
    this.note = [];
    for (const e of document.querySelectorAll('#banner.on>*,#toasts>div:not(.out)')) {
      const r = e.getBoundingClientRect();
      if (r.width > 4) this.note.push([r.left - 4, r.top - 2, r.right + 4, r.bottom + 10]);
    }
    return (this.box = L);
  },
  /* the nearest free place for a marker and its label (m: half its width). It glides there, so it never jumps */
  clearSpot(e, X, Y, m, tall = 44, race = false) {
    const B = race
        ? this.solid().concat(this.note)
        : tall === 44
          ? this.solid()
          : this.solid().concat(
              this.note,
              ['mQuest', 'mMark']
                .filter((i) => !$(i).hidden && $(i)._at)
                .map((i) => {
                  const [x, y, q] = $(i)._at;
                  return [x - q + 14, y - 48, x + q - 14, y + 8];
                }),
            ),
      w2 = m - 16,
      hit = (x, y) => B.some((b) => x + w2 > b[0] && x - w2 < b[2] && y > b[1] && y - tall < b[3]);
    let dx = 0,
      dy = 0;
    if (hit(X, Y)) {
      let bd = 1e9;
      for (let a = 0; a <= 260; a += 13)
        for (const [sx, sy] of [
          [0, -1],
          [0, 1],
          [-1, 0],
          [1, 0],
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ]) {
          const x = X + sx * a,
            y = Y + sy * a;
          if (a * (sx && sy ? 1.3 : 1) < bd && x - m > SCR.l && x + m < SCR.w - SCR.r && y > 50 && y < SCR.h - 20 && !hit(x, y)) {
            bd = a * (sx && sy ? 1.3 : 1);
            dx = sx * a;
            dy = sy * a;
          }
        }
    }
    const q = e._o || (e._o = [dx, dy]);
    q[0] += (dx - q[0]) * 0.22;
    q[1] += (dy - q[1]) * 0.22;
    return [X + q[0], Y + q[1]];
  },
  /* a line over somebody's head. o: the person */
  says: [null, null],
  speak(o, name, text, secs) {
    const S = this.says,
      i =
        S.findIndex((q) => q && q.o === o) >= 0
          ? S.findIndex((q) => q && q.o === o)
          : !S[0] || S[0].till < W.t
            ? 0
            : !S[1] || S[1].till < W.t
              ? 1
              : S[0].till < S[1].till
                ? 0
                : 1;
    S[i] = { o, till: W.t + (secs || 2.4 + text.length * 0.055) };
    $('mSay' + i).firstElementChild.innerHTML = (name ? `<b>${esc(name)}</b>` : '') + esc(text);
  },

  /* what the markers point at, and what they say. In a race that is the next gate, by its number, and the one after it */
  aim() {
    const p = G.p,
      r = W.race,
      n = r && r.c.gates.length,
      q = r && !r.c.line && r.i < n ? r.c.gates[(r.i + 1) % n] : null;
    this.qt = r && r.cd > 0 ? null : questTarget();
    if (this.qt && this.qt.l === 'Wild herd' && Math.hypot(this.qt.x - p.x, this.qt.z - p.z) < 38) this.qt = null;
    this.mk = r
      ? q && !(r.cd > 0) && { x: q[0], z: q[1], y: hAt(...q) + 4.2, l: '', gate: r.i + 1 === n ? 'F' : String(r.i + 1), then: 1 }
      : G.mark
        ? { x: G.mark[0], z: G.mark[1], y: hAt(...G.mark) + 2, l: 'Your marker' }
        : null;
    for (const [t, id] of [
      [this.qt, 'mQuest'],
      [this.mk, 'mMark'],
    ])
      if (t) {
        const m = $(id),
          d = Math.round(Math.hypot(t.x - p.x, t.z - p.z)),
          s = t.then ? '' : `${t.l}${d > 14 ? ' ' + d + ' m' : ''}`.trim(),
          e = m.querySelector('span'),
          k = t.gate || '';
        t.wide = s.length;
        if (e.textContent !== s) e.textContent = s;
        if (m._g !== k) {
          m._g = k;
          m.classList.toggle('go', !!k);
          m.classList.toggle('then', !!t.then);
          m.querySelector('i').innerHTML = k ? `<b>${k === 'F' ? sv(FLAG, 24) : k}</b>${sv(TURN, 40)}` : '';
        }
      }
  },
  /* per-frame bits: anything pinned to the world */
  frame() {
    if (W.mode === 'title' || !W.VP) return;
    const w = SCR.w,
      h = SCR.h,
      V = W.VP;
    const pin = (e, t, clampIt) => {
      if (!t) {
        if (!e.hidden) e.hidden = true;
        return;
      }
      const cw = V[3] * t.x + V[7] * t.y + V[11] * t.z + V[15];
      let x = (V[0] * t.x + V[4] * t.y + V[8] * t.z + V[12]) / Math.abs(cw),
        y = (V[1] * t.x + V[5] * t.y + V[9] * t.z + V[13]) / Math.abs(cw);
      const off = cw < 0 || Math.abs(x) > 0.92 || Math.abs(y) > 0.86;
      if (off && !clampIt) {
        e.hidden = true;
        return;
      }
      if (off) {
        if (cw < 0) y = -Math.abs(y) - 0.3;
        const k = Math.max(Math.abs(x) / 0.84, Math.abs(y) / (y < 0 ? 0.38 : 0.5), 1);
        x /= k;
        y /= k;
        if (w > h && Math.abs(x) > 0.45) y = Math.min(y, -0.02);
      }
      e.hidden = false;
      e.classList.toggle('edge', off);
      let X = (x * 0.5 + 0.5) * w,
        Y = (0.5 - y * 0.5) * h;
      if (t.gate && clampIt) {
        /* a gate: over it while you can see it; else at the side of the screen where it lies, and it keeps to that side while the gate is right behind you */ const big =
            off ? 76 : 78,
          m = Math.max(off ? 44 : 38, (t.wide || 0) * 4.9 + 8);
        if (off) {
          const a = angDiff(cam.yaw, Math.atan2(t.x - G.p.x, t.z - G.p.z)),
            L = Math.abs(a) > 2.7 && e._side ? e._side : a > 0 ? -1 : 1;
          e._side = L;
          e.classList.toggle('l', L < 0);
          X = L < 0 ? SCR.l + m : w - SCR.r - m;
          Y = h * (w > h ? 0.47 : 0.45);
        } else e._side = 0;
        X = clamp(X, SCR.l + m, w - SCR.r - m);
        Y = clamp(Y, SCR.t + big, h * 0.7);
        [X, Y] = this.clearSpot(e, X, Y, m, big, true);
        e._at = [X, Y, m];
      } else if (t.then) {
        /* the one after: only where there is room for it */ const q = $('mQuest')._at || [-99, -99];
        if (
          Math.hypot(X - q[0], Y - q[1] + 26) < 46 ||
          this.solid()
            .concat(this.note)
            .some((b) => X + 14 > b[0] && X - 14 < b[2] && Y > b[1] && Y - 30 < b[3])
        )
          e.hidden = true;
      } else if (clampIt) {
        const m = Math.max(74, (t.l || '').length * 4.2 + 26);
        X = clamp(X, SCR.l + m, w - SCR.r - m);
        [X, Y] = this.clearSpot(e, X, Y, m);
        e._at = [X, Y, m];
      } else if (t.say) {
        const p = e.firstElementChild,
          m = p.offsetWidth / 2 + 10;
        X = clamp(X, SCR.l + m, w - SCR.r - m);
        [X, Y] = this.clearSpot(e, X, Y, m + 10, p.offsetHeight + 8);
      }
      e.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
    };
    const quiet = this.isOpen || this.talking || W.mode !== 'play';
    pin($('mQuest'), quiet ? null : this.qt, true);
    pin($('mMark'), quiet ? null : this.mk, !W.race);
    pin($('mCtx'), quiet || !W.ctx ? null : W.ctx, false);
    (this.tags || [0, 0, 0, 0, 0]).forEach((t, i) => pin($('mTag' + i), quiet ? null : t, false));
    this.says.forEach((q, i) => {
      const on = q && W.t < q.till && !this.isOpen && !this.talking && !W.race && Math.hypot(q.o.x - G.p.x, q.o.z - G.p.z) < 34,
        o = q && q.o;
      pin(
        $('mSay' + i),
        on ? { x: o.x, y: o.on ? o.on.y + 2.75 * o.on.sc : o.bench ? o.y + 2.7 : o.y + (o.sit ? 1.6 : 2.0), z: o.z, say: 1 } : null,
        false,
      );
    });
    if (W.tame) {
      const T = W.tame;
      $('tDot').style.left = 50 + T.x * 50 + '%';
      $('tCalm').style.width = T.calm + '%';
      $('tGrip').style.width = (T.grip / T.max) * 100 + '%';
      $('tame').classList.toggle('in', T.in);
    }
    if (W.tug) {
      const T = W.tug;
      $('tDot').style.left = T.s + '%';
      $('tZone').style.left = T.zc + '%';
      $('tCalm').style.width = T.calm + '%';
      $('tame').classList.toggle('in', T.in);
      $('tame').classList.toggle('hot', T.s > 88);
    }
    {
      const L = W.lasso,
        o = L && L.st === 'whirl' && L.tgt && !quiet ? L.tgt : null,
        e = $('reti');
      pin(e, o ? { x: o.x + Math.sin(o.yaw) * 0.5 * o.sc, y: o.y + 1.45 * o.sc, z: o.z + Math.cos(o.yaw) * 0.5 * o.sc } : null, false);
      if (o) {
        const f = Math.hypot(o.x - G.p.x, o.z - G.p.z) < 23,
          i = e.firstElementChild;
        i.style.scale = (2.1 - 1.4 * Math.min(1, L.r / 0.92)).toFixed(3);
        i.className = !f ? 'far' : L.r > 0.62 && L.r < 0.97 ? 'good' : '';
      }
    }
    if (W.train) {
      const T = W.train;
      $('trDot').style.left = T.x * 100 + '%';
      const b = $('trBand');
      b.style.left = (T.b - T.w) * 100 + '%';
      b.style.width = T.w * 200 + '%';
      if (T.lead > 0) $('trWord').textContent = 'Ready';
    }
    if (W.race) $('raceT').textContent = fmtT(W.race.t);
  },
  /* ten times a second */
  tick() {
    if (W.plan) return this.planTick();
    const p = G.p,
      e = W.ride,
      c = W.ctx,
      h = activeHorse();
    this.n = (this.n || 0) + 1;
    const A = $('bAct'),
      stray = e && (e.stray > 0 || e.win > 0),
      lab =
        W.mode === 'tug'
          ? 'Pull'
          : W.lasso
            ? W.lasso.tgt
              ? 'Throw'
              : 'Coil'
            : W.mode === 'tame'
              ? 'Soothe'
              : W.mode === 'train'
                ? 'Tap'
                : stray
                  ? 'Soothe'
                  : c
                    ? c.label
                    : e
                      ? 'Pat'
                      : '';
    if (A.dataset.l !== lab) {
      A.dataset.l = lab;
      A.innerHTML = lab ? `<b>${esc(lab)}</b>` : ic('hand', 30);
      A.classList.toggle('idle', !lab || lab === 'Pat');
      $('mCtx').textContent = c ? c.label : '';
    }
    A.classList.toggle('hot', !!(stray || W.mode === 'tame' || W.mode === 'tug' || (W.lasso && W.lasso.tgt) || (c && c.hot)));
    if (this.n % 5 === 0) {
      const y = $('bYard'),
        mine = !e && !W.race && W.mode === 'play' && onLand(p.x, p.z, 8);
      if (y.hidden === mine) y.hidden = !mine;
      const th = W.mode === 'play' && trickHorse(),
        tb = $('bTrick'),
        on = !!th && !th.harn;
      if (tb.hidden === on) tb.hidden = !on;
      if (this.trOpen && (!on || W.race || this.isOpen || this.talking)) this.tricks(false);
      const cr = !e && careHorse(),
        wl = e ? 'Lasso' : cr ? 'Care' : 'Whistle',
        w = $('bWhis'),
        sh = e && (!G.gear.lasso || cartOn(e));
      if (w._l !== wl) {
        w._l = wl;
        w.setAttribute('aria-label', wl);
        w.querySelector('span').innerHTML = ic({ Lasso: 'lasso', Care: 'brush', Whistle: 'whistle' }[wl], 24);
        w.querySelector('small').textContent = wl;
      }
      if (w.hidden !== !!sh) w.hidden = !!sh;
      w.classList.toggle('on', !!W.lasso);
      if ((G.haul || (G.track && G.track[1] === ':')) && this.n % 10 === 0) this.dirty = 1;
      lookAround();
    }
    if (this.n % 2 === 0) {
      this.aim();
      const T = [];
      if (!W.race) {
        for (const o of W.horses)
          if (o.wild && o !== e) {
            const d = Math.hypot(o.x - p.x, o.z - p.z);
            if (d < 34 && !W.lasso) T.push({ d, x: o.x, y: o.y + 2.55 * o.sc, z: o.z, o });
          }
        for (const n of W.people)
          if (n.npc && near(p, [n.x, n.z], 60)) {
            const q = wants(n.npc),
              d = Math.hypot(n.x - p.x, n.z - p.z);
            if (q || d < 13)
              T.push({ d: q ? 0 : d, x: n.x, y: n.y + (n.sit ? 1.75 : 2.15), z: n.z, npc: q, nm: d < 13 ? nameOf(n.npc) : '' });
          }
        folkTags(T);
      }
      T.sort((a, b) => a.d - b.d);
      this.tags = [0, 1, 2, 3, 4].map((i) => T[i]);
      this.tags.forEach((t, i) => {
        const m = $('mTag' + i);
        if (!t) return;
        let s;
        if (t.npc !== undefined) s = (t.npc ? `<b class="npc">${t.npc}</b>` : '') + (t.nm ? `<span>${esc(t.nm)}</span>` : '');
        else {
          const o = t.o,
            d = o.d,
            tot = Object.keys(STATS).reduce((a, k) => a + d.s[k], 0) / 4;
          s = d.foal
            ? `<span>${esc(d.bn)} foal<br><small>${esc(d.coat.n)}</small></span>`
            : `<span class="${o.ai === 'flee' ? 'fl' : ''}">${esc(d.leg ? d.name : d.bn)}${d.rar ? ` <em class="r${d.rar}">${RARITY[d.rar]}</em>` : ''}<br><small>${esc(d.coat.n)}, ${stars(tot)} stars</small><i style="width:${Math.round(o.aw * 100)}%"></i></span>`;
        }
        if (m._s !== s) m.innerHTML = m._s = s;
      });
      this.mini();
    }
    if (h && (this.dirty || this.n % 3 === 0)) {
      const en = entOf(h.id),
        sp = en ? (en.sp ?? spursOf(h)) : 0,
        mx = spursOf(h),
        s = `<b>${esc(h.name)}</b><span class="bar"><i style="width:${h.trust}%"></i></span><small>${h.reg ? trustName(h.trust) + ', ' + Math.floor(h.trust) : 'Not registered yet'}</small>`;
      const H_ = $('hcard');
      if (H_._s !== s) H_.innerHTML = H_._s = s;
      const on = !!e;
      $('bSpur').classList.toggle('low', on && sp < 1);
      const r = on
        ? Array.from({ length: mx }, (_, i) => {
            const a = -210 + i * (240 / Math.max(1, mx - 1)),
              x = 50 + Math.cos((a * Math.PI) / 180) * 45,
              y = 50 + Math.sin((a * Math.PI) / 180) * 45;
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5.2" class="${i < sp ? 'on' : ''}"/>`;
          }).join('')
        : `<circle cx="50" cy="50" r="45" class="st" pathLength="100" stroke-dasharray="${G.p.st} 100"/>`;
      const R_ = $('spurRing');
      if (R_._s !== r) R_.innerHTML = R_._s = r;
    }
    $('hcard').hidden = !h;
    if (W.race && W.race.c.line) {
      const g = W.race.c.rival,
        m = Math.round(Math.abs(g.gap || 0));
      $('raceG').textContent = m < 2 ? 'Neck and neck' : g.gap > 0 ? `${g.name} is ${m} m ahead` : `You are ${m} m ahead`;
      $('raceM').textContent = 'First to the flags';
    } else if (W.race)
      $('raceG').textContent = W.race.i < W.race.c.gates.length ? `Gate ${W.race.i} of ${W.race.c.gates.length}` : 'To the finish';
    if (W.race && !W.race.c.line) {
      const r = W.race,
        m =
          r.t < r.c.gold
            ? ['Gold', r.c.gold]
            : r.t < r.c.silver
              ? ['Silver', r.c.silver]
              : r.t < r.c.bronze
                ? ['Bronze', r.c.bronze]
                : null;
      $('raceM').textContent = m ? `${m[0]} until ${fmtT(m[1])}` : 'Past bronze';
    }
    if (this.dirty) {
      this.dirty = 0;
      this.hud();
    }
    if (this.isOpen && this.n % 10 === 0 && ['errands', 'foals', 'home'].includes(this.tab)) this.refreshTimers();
  },
  hud() {
    const e = W.ride,
      t = followed(),
      n = mainNext(),
      more = tasks().length - (t && t.kind !== 'legend' ? 1 : 0),
      plus = more > 0 ? `<em>+${more}</em>` : '';
    let s = '';
    if (t) {
      const L = t.lines.filter((l) => !l.done).concat(t.lines.filter((l) => l.done));
      s =
        `<b>${esc(t.title)}${plus}</b>` +
        L.map((l) => `<span class="${l.done ? 'done' : ''}">${esc(l.t)}${l.b > 1 ? ` ${l.a}/${l.b}` : ''}</span>`).join('');
    } else if (n && !G.q[n.id]) s = `<b>${esc(n.n)}${plus}</b><span>Talk to Maren</span>`;
    else if (more > 0) s = `<b>Quests${plus}</b><span>Tap to choose one</span>`;
    const Q = $('quest');
    Q.hidden = !s;
    if (Q._s !== s) Q.innerHTML = Q._s = s;
    const B_ = (id, i, l) => {
      const b = $(id);
      if (b._i !== i + l) {
        b._i = i + l;
        b.querySelector('span').innerHTML = ic(i, 26);
        b.setAttribute('aria-label', l);
        b.title = l;
        b.querySelector('small').textContent = l;
      }
    };
    B_('bSpur', 'spur', e ? 'Spur' : 'Sprint');
    const hx = e && cartOn(e);
    B_('bSneak', e ? 'down' : 'sneak', hx ? 'Unhitch' : e ? 'Dismount' : 'Sneak');
    $('bJump').hidden = !!hx;
    $('bSneak').classList.toggle('on', !e && G.p.sneak);
    $('bSpur').classList.toggle('on', !e && In.sprint);
    $('bFeed').querySelector('em').textContent = (G.inv.apple || 0) + (G.inv.carrot || 0) || '';
  },
  /* maps */
  makeMap() {
    const c = (this.map = document.createElement('canvas'));
    c.width = c.height = WN;
    const x = c.getContext('2d'),
      im = x.createImageData(WN, WN);
    for (let o = 0; o < WN * WN; o++) {
      const nx = NORM[o * 4] / 127.5 - 1,
        nz = NORM[o * 4 + 1] / 127.5 - 1,
        l = clamp(0.98 - 0.62 * nx - 0.5 * nz, 0.5, 1.3),
        h = H[o],
        q = o * 4;
      if (h < 0) {
        const t = clamp(-h / 9, 0, 1);
        im.data[q] = lerp(126, 52, t);
        im.data[q + 1] = lerp(196, 122, t);
        im.data[q + 2] = lerp(196, 146, t);
      } else for (let k = 0; k < 3; k++) im.data[q + k] = Math.min(255, (GROUND[q + k] * 0.86 + 26) * l);
      im.data[q + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    this.rg = new Uint8Array(128 * 128);
    for (let j = 0; j < 128; j++)
      for (let i = 0; i < 128; i++) this.rg[j * 128 + i] = REGIONS.indexOf(regionAt((i + 0.5) * 24 - HALF, (j + 0.5) * 24 - HALF));
  },
  mini() {
    const c = $('mini').firstElementChild,
      x = c.getContext('2d'),
      S = c.width,
      p = G.p,
      sc = S / 300,
      k = WN / WS;
    x.save();
    x.fillStyle = '#347a92';
    x.fillRect(0, 0, S, S);
    x.translate(S / 2, S / 2);
    x.scale(sc / k, sc / k);
    x.drawImage(this.map, -(p.x + HALF) * k, -(p.z + HALF) * k);
    x.restore();
    if (Y.L.length && Math.hypot(p.x, p.z) < LAND + 160) {
      x.lineCap = 'round';
      for (const lay of [1, 0])
        for (const q of Y.L) {
          const e = PIECE[q.k];
          if (!!e.lay !== !!lay || (!e.run && e.g !== 'gate' && e.g !== 'jump') || q.k === 'string') continue;
          const l = e.run ? q.l / 2 : e.w,
            c = Math.cos(q.r) * l,
            s = Math.sin(q.r) * l;
          x.strokeStyle = e.lay
            ? { brick: '#c9714f', walk: '#c49a68' }[q.k] || '#d9d0bd'
            : { board: '#fffaf0', picket: '#fffaf0', pair: '#fffaf0', hedge: '#3f7a35', drywall: '#8d8c86' }[q.k] ||
              (e.g === 'jump' ? '#e2583c' : '#7a5134');
          x.lineWidth = e.lay ? Math.max(2, e.w * 2 * sc) : 2.4;
          x.beginPath();
          x.moveTo(S / 2 + (q.x - c - p.x) * sc, S / 2 + (q.z + s - p.z) * sc);
          x.lineTo(S / 2 + (q.x + c - p.x) * sc, S / 2 + (q.z - s - p.z) * sc);
          x.stroke();
        }
    }
    const at = (X, Z) => [S / 2 + (X - p.x) * sc, S / 2 + (Z - p.z) * sc],
      dot = (X, Z, r, f) => {
        let [a, b] = at(X, Z);
        const d = Math.hypot(a - S / 2, b - S / 2),
          m = S / 2 - 12;
        if (d > m) {
          a = S / 2 + ((a - S / 2) / d) * m;
          b = S / 2 + ((b - S / 2) / d) * m;
        }
        x.beginPath();
        x.arc(a, b, r, 0, TAU);
        x.fillStyle = f;
        x.fill();
        x.lineWidth = 2.5;
        x.strokeStyle = '#17343a';
        x.stroke();
      };
    for (const h of W.horses) {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      if (h !== W.ride && d < 140) dot(h.x, h.z, h.d.id === G.active ? 6.5 : 5, h.wild ? (h.d.rar > 3 ? '#ff9d5c' : '#fff6de') : '#f0b541');
    }
    for (const s of STATIONS) if (G.st.includes(s.id) && Math.hypot(s.p[0] - p.x, s.p[1] - p.z) < 146) dot(...s.p, 7, '#7fd0c4');
    for (const [a, b] of folkDots()) dot(a, b, 5, '#ffcf8a');
    for (const m of G.marks) {
      const o = markAt(m);
      if (o && Math.hypot(o.x - p.x, o.z - p.z) < 146) dot(o.x, o.z, 6, '#ffe08a');
    }
    if (W.race) {
      /* the way through the next two gates */ const a = [this.qt, this.mk].filter(Boolean);
      x.beginPath();
      x.moveTo(S / 2, S / 2);
      for (const q of a) x.lineTo(...at(q.x, q.z));
      x.lineJoin = 'round';
      x.lineWidth = 8;
      x.strokeStyle = '#17343a';
      x.stroke();
      x.lineWidth = 4;
      x.strokeStyle = '#8ff6ff';
      x.stroke();
      if (this.mk) dot(this.mk.x, this.mk.z, 7, '#eafcff');
      if (this.qt) dot(this.qt.x, this.qt.z, 11, '#5cf2ff');
    } else {
      if (this.mk) dot(this.mk.x, this.mk.z, 7, '#8fd6ff');
      if (this.qt) dot(this.qt.x, this.qt.z, 7.5, '#ff6f4e');
    }
    x.save();
    x.translate(S / 2, S / 2);
    x.rotate(Math.PI - p.yaw);
    x.beginPath();
    x.moveTo(0, -13);
    x.lineTo(9, 10);
    x.lineTo(0, 5);
    x.lineTo(-9, 10);
    x.closePath();
    x.fillStyle = '#fff';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#17343a';
    x.stroke();
    x.restore();
    const hr = Math.floor(W.hour),
      t = `${((hr + 11) % 12) + 1}:${String(Math.floor((W.hour % 1) * 6) * 10).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`;
    const wt = `${SEASONS[W.wx.si]}, ${W.wx.bowT > 40 ? 'rainbow' : WX[W.wx.k].n.toLowerCase()}`,
      ck = $('clock');
    if (ck._t !== t + wt) {
      ck._t = t + wt;
      ck.innerHTML = `${t}<small>${wt}</small>`;
    }
  },
  bigMap() {
    const c = $('bigmap');
    if (!c) return;
    const S = c.width,
      x = c.getContext('2d'),
      z = this.zoom || 1,
      p = G.p,
      cx = z > 1 ? clamp(p.x, -HALF + HALF / z, HALF - HALF / z) : 0,
      cz = z > 1 ? clamp(p.z, -HALF + HALF / z, HALF - HALF / z) : 0,
      s = (S / WS) * z;
    this.mv = { cx, cz, s, S };
    const at = (X, Z) => [S / 2 + (X - cx) * s, S / 2 + (Z - cz) * s];
    x.fillStyle = '#347a92';
    x.fillRect(0, 0, S, S);
    const [ox, oz] = at(-HALF, -HALF);
    x.drawImage(this.map, ox, oz, WS * s, WS * s);
    x.lineWidth = Math.max(2, 7 * s);
    x.strokeStyle = '#f7e7bd';
    x.setLineDash([10, 7]);
    for (const R_ of ROADS) {
      x.beginPath();
      R_.forEach((q, i) => {
        const [a, b] = at(...q);
        i ? x.lineTo(a, b) : x.moveTo(a, b);
      });
      x.stroke();
    }
    x.setLineDash([]);
    const v = document.createElement('canvas');
    v.width = v.height = 128;
    const vx = v.getContext('2d'),
      im = vx.createImageData(128, 128);
    for (let i = 0; i < 16384; i++) {
      const seen = G.reg.includes(REGIONS[this.rg[i]].id),
        X = i % 128,
        Y = i >> 7,
        land = H[Math.min(Y * 8 + 4, WN - 1) * WN + X * 8 + 4] > -9;
      im.data[i * 4] = 23;
      im.data[i * 4 + 1] = 52;
      im.data[i * 4 + 2] = 58;
      im.data[i * 4 + 3] = seen || !land ? 0 : 205;
    }
    vx.putImageData(im, 0, 0);
    x.imageSmoothingQuality = 'high';
    x.drawImage(v, ox, oz, WS * s, WS * s);
    x.textAlign = 'center';
    x.lineJoin = 'round';
    const text = (t, a, b, f, col = '#fffaf0') => {
      x.font = f;
      x.lineWidth = 7;
      x.strokeStyle = 'rgba(18,44,50,.82)';
      x.strokeText(t, a, b);
      x.fillStyle = col;
      x.fillText(t, a, b);
    };
    REGIONS.forEach((r) => {
      const [a, b] = at(r.c[0] * 0.92, r.c[1] * 0.92 + (r.id === 'home' ? 190 : -120));
      text(
        G.reg.includes(r.id) ? r.name : 'Unexplored',
        a,
        b,
        '600 30px "Alegreya Sans",sans-serif',
        G.reg.includes(r.id) ? '#fffaf0' : '#a9c4c2',
      );
    });
    const pin = (X, Z, col, r, ch) => {
      const [a, b] = at(X, Z);
      x.beginPath();
      x.arc(a, b, r, 0, TAU);
      x.fillStyle = col;
      x.fill();
      x.lineWidth = 4;
      x.strokeStyle = '#17343a';
      x.stroke();
      if (ch) {
        x.font = `800 ${r * 1.3}px "Alegreya Sans",sans-serif`;
        x.fillStyle = '#17343a';
        x.textBaseline = 'middle';
        x.fillText(ch, a, b + 1);
        x.textBaseline = 'alphabetic';
      }
    };
    pin(0, 0, '#f0b541', 19, 'H');
    STATIONS.forEach((s) => {
      if (G.st.includes(s.id)) pin(...s.p, '#7fd0c4', 17, 'S');
      else if (G.reg.includes(s.town ? 'lake' : s.id)) pin(...s.p, '#dfe6da', 14, '?');
    });
    COURSES.forEach((q) => {
      if (G.reg.includes(q.id)) pin(...q.gates[0], ['#fffaf0', '#d49a63', '#dfe6ea', '#ffd257'][(G.race[q.id] || { m: 0 }).m], 13, 'R');
    });
    CHESTS.forEach((q) => {
      if (G.chests.includes(q.id)) pin(q.x, q.z, '#b98a5a', 8);
    });
    G.rum.forEach((k) => {
      if (G.leg.includes(k)) return;
      const [a, b] = at(...LEGEND_SPOTS[k]);
      x.beginPath();
      x.arc(a, b, Math.max(26, 70 * s), 0, TAU);
      x.fillStyle = 'rgba(255,157,92,.28)';
      x.fill();
      x.lineWidth = 3;
      x.strokeStyle = '#ff9d5c';
      x.setLineDash([9, 7]);
      x.stroke();
      x.setLineDash([]);
      pin(...LEGEND_SPOTS[k], '#ff9d5c', 14, '!');
    });
    G.marks.forEach((m) => {
      const o = markAt(m);
      if (o) pin(o.x, o.z, '#ffe08a', 12, '?');
    });
    if (W.cart) pin(W.cart.x, W.cart.z, '#c98a5a', 14, 'W');
    if (G.mark) pin(...G.mark, '#8fd6ff', 13);
    if (this.qt) pin(this.qt.x, this.qt.z, '#ff6f4e', 12);
    const [a, b] = at(p.x, p.z);
    x.save();
    x.translate(a, b);
    x.rotate(Math.PI - p.yaw);
    x.beginPath();
    x.moveTo(0, -24);
    x.lineTo(16, 18);
    x.lineTo(0, 9);
    x.lineTo(-16, 18);
    x.closePath();
    x.fillStyle = '#fff';
    x.fill();
    x.lineWidth = 5;
    x.strokeStyle = '#17343a';
    x.stroke();
    x.restore();
  },

  /* the menu sheet */
  open(tab, arg) {
    if (W.race || W.mode !== 'play') return;
    W.lasso = null;
    this.tricks(false);
    if (this.talking) this.hush();
    this.isOpen = true;
    this.tab = tab;
    this.arg = arg;
    In.mx = In.my = 0;
    In.sprint = false;
    $('sheet').hidden = false;
    $('hud').classList.add('quiet');
    $('notes').classList.add('menu');
    $('toasts').textContent = '';
    this.draw(true);
    snd('step');
  },
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    $('sheet').hidden = true;
    $('notes').classList.remove('menu');
    if (!this.talking) $('hud').classList.remove('quiet');
    this.dirty = 1;
  },
  draw(top) {
    const T = [
        ['horses', 'Horses'],
        ['home', 'Homestead'],
        ['craft', 'Tack'],
        ['book', 'Herd book'],
        ['map', 'Map'],
        ['quests', 'Quests'],
        ['pack', 'Pack'],
        ['set', 'Settings'],
      ],
      cur = this.tab;
    $('tabs').innerHTML = T.map(
      ([k, l]) =>
        `<button data-do="tab:${k}" class="${k === cur || (k === 'home' && ['ward', 'errands', 'train', 'foals', 'trade'].includes(cur)) || (k === 'quests' && cur === 'work') ? 'on' : ''}">${l}</button>`,
    ).join('');
    const b = $('body'),
      y = b.scrollTop;
    b.innerHTML = (PAGE[cur] || PAGE.horses)(this.arg);
    b.scrollTop = top ? 0 : y;
    if (cur === 'map') this.bigMap();
    if (cur === 'book') this.bookPics();
    const on = $('tabs').querySelector('.on');
    if (on && top) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    const so = top && document.querySelector('.stripx .on');
    if (so) so.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (top && cur === 'home' && this.arg) {
      const t = $('card-' + this.arg);
      if (t) t.scrollIntoView({ block: 'center' });
    }
  },
  /* portraits for the herd book are drawn a few at a time, so the page opens at once */
  bookPics() {
    clearTimeout(this.bpT);
    const go = () => {
      if (!this.isOpen || this.tab !== 'book') return;
      const L = [...document.querySelectorAll('img[data-bk]')].slice(0, 2);
      for (const i of L) {
        const e = BOOK.find((e) => e.k === i.dataset.bk);
        i.removeAttribute('data-bk');
        const l = e.l && LEGENDS[e.l],
          r = rng(5),
          coat = l ? l.coat : { ...makeCoat(e.c, e.p, r), seed: 7.3, blaze: 0 };
        i.src = horsePic({ id: 'bk' + e.k, coat, kind: l ? l.kind : e.b, size: l ? l.size : 1, saddle: '', blanket: '' }, 200, 144, {
          a: 1.12,
        });
      }
      if (L.length) this.bpT = setTimeout(go, 16);
    };
    go();
  },
  refreshTimers() {
    document.querySelectorAll('[data-end]').forEach((e) => {
      const l = +e.dataset.end - now();
      if (l <= 0) this.draw();
      else e.textContent = mins(l);
    });
  },
};
const horseTabs = (sel, act, filt = () => 1) =>
  `<div class="strip">${G.horses
    .filter(filt)
    .map(
      (h) =>
        `<button class="th ${h.id === sel ? 'on' : ''}" data-do="${act}:${h.id}"><img src="${horsePic(h, 140, 100)}" alt=""><span>${esc(h.name)}</span></button>`,
    )
    .join('')}</div>`;
const statRows = (h) =>
  Object.keys(STATS)
    .map((k) => {
      const b = h.s[k],
        t = statOf(h, k),
        c = capOf(h, k);
      return `<div class="stat"><span>${STATS[k]}</span><span class="bar"><i style="width:${Math.min(100, t)}%" class="plus"></i><i style="width:${Math.min(100, b)}%"></i><u style="left:${c}%"></u></span><b>${Math.round(t)}</b><small>${STAT_NOTE[k]}. Limit ${c}.</small></div>`;
    })
    .join('');
const hereNow = (h) => {
  const e = entOf(h.id);
  return !!e && !e.harn && Math.hypot(e.x - G.p.x, e.z - G.p.z) < (W.ride === e ? 1 : 24);
};
const care = (h) => {
  const c = Math.round(cleanOf(h) * 100),
    L = [`Coat ${c}% clean`];
  if (hoofBad(h) > 0.45) L.push('hooves need picking');
  if ((h.water ?? 60) < 30) L.push('thirsty');
  if ((h.glo || 0) > 0.4) L.push('shining');
  return L.join(', ') + '.';
};
const chipRow = (act, L, cur) =>
  `<div class="picks">${Object.entries(L)
    .map(([k, n]) => `<button data-do="${act}:${k}" class="${cur === k ? 'on' : ''}">${Array.isArray(n) ? n[0] : n}</button>`)
    .join('')}</div>`;
const swatches = (act, L, cur) =>
  `<div class="sw">${L.map((c) => `<button data-do="${act}:${c.slice(1)}" class="${cur === c ? 'on' : ''}" style="--c:${c}" aria-label="Colour ${c}"></button>`).join('')}</div>`;
/* mane, tail, ribbons and dyes for one horse */
const looks = (h) => {
  const ok = h.trust >= 30,
    P = { sad: h.saddle && 'Saddle', bl0: h.blanket && 'Blanket', bl1: h.blanket && 'Pattern', bl2: h.blanket && 'Edging' },
    cur = P[UI.dyeP] ? UI.dyeP : Object.keys(P).find((k) => P[k]);
  return `<h3>${ok ? 'Mane' : 'Mane and tail'}</h3>${ok ? chipRow('mane', MANES, h.mane || 'natural') + '<h3>Tail</h3>' + chipRow('tail', TAILS, h.tail || 'natural') + (['button', 'running', 'braids'].includes(h.mane) || ['braid', 'knot'].includes(h.tail) ? `<h3>Ribbons</h3>${swatches('rib', RIBS, h.rib || '#e2583c')}` : '') : '<p class="note">At 30 trust your horse will stand to have its mane cut and braided.</p>'}
    ${
      cur
        ? `<h3>Dye tack</h3><div class="picks">${Object.keys(P)
            .filter((k) => P[k])
            .map((k) => `<button data-do="dyep:${k}" class="${k === cur ? 'on' : ''}">${P[k]}</button>`)
            .join('')}<button data-do="undye:${cur}">Original colour</button></div><div class="dyes">${DYEBOOK.map(([n, c, F], i) => {
            const can = F.every((f) => (G.inv[f] || 0) >= 2);
            return `<button data-do="dye:${cur}:${i}" ${can ? '' : 'disabled'}><i style="--c:${c}"></i><span>${n}</span>${F.map((f) => ic(f, 18)).join('')}</button>`;
          }).join(
            '',
          )}</div><p class="note">Each colour takes two of every flower shown. Dye belongs to this horse’s tack, and washes out if you change it.</p>`
        : ''
    }`;
};
const RIBS = ['#e2583c', '#f0b541', '#4b7fd0', '#8a4fa0', '#f5f0e4', '#3f8f6a', '#ee98a8', '#2b2f3d'];
const PAGE = {
  horses() {
    const at = atStable();
    let h = horseById(UI.sel) || activeHorse() || G.horses[0];
    if (!h) return '<h2>No horses yet</h2><p>Find a wild herd and try your luck.</p>';
    UI.sel = h.id;
    const act = h.id === G.active,
      er = G.errands.some((e) => e.h === h.id),
      foal = h.foal && h.foal.grown > now(),
      unborn = foal && h.foal.born > now(),
      rg = REGIONS.find((r) => r.id === (BREEDS[h.breed] || LEGENDS[h.leg] || {}).reg) || REGIONS[0];
    const slot = (t, n) => {
      const o = (t === 'saddle' ? SADDLES : BLANKETS)[h[t]],
        need = t === 'saddle' ? 40 : 25,
        ok = h.trust >= need || h.first;
      return `<button class="slot" data-do="pick:${t}" ${foal || !ok ? 'disabled' : ''}>${o ? `<img src="${tackPic(t, h[t])}" alt="">` : '<span class="none"></span>'}<span><b>${n}</b>${o ? esc(o.n) : ok ? 'None' : `Needs ${need} trust`}</span></button>`;
    };
    const pk = UI.pickT;
    let chooser = '';
    if (pk) {
      const S = pk === 'saddle' ? SADDLES : BLANKETS,
        L = Object.keys(S).filter((k) => (G.own[pk[0] + ':' + k] || 0) > 0);
      chooser = `<div class="choose">${btn('None', `wear:${pk}:`, { c: 'ghost' })}${L.map((k) => {
        const f = freeTack(pk, k);
        return `<button class="slot" data-do="wear:${pk}:${k}" ${f < 1 && h[pk] !== k ? 'disabled' : ''}><img src="${tackPic(pk, k)}" alt=""><span><b>${esc(S[k].n)}</b>${bonus(S[k])}${f < 1 && h[pk] !== k ? '. In use' : ''}</span></button>`;
      }).join('')}</div>`;
    }
    return `${horseTabs(h.id, 'sel')}<section class="hero" style="--r:${rg.map}">${unborn ? `<div class="wait">Due in <span data-end="${h.foal.born}">${mins(h.foal.born - now())}</span></div>` : `<img src="${horsePic(h, 560, 400)}" alt="${esc(h.coat.n)} horse">`}<div class="hn"><h2>${esc(h.name)}</h2>${UI.ren ? `<form data-form="rename"><input id="nm" maxlength="14" value="${esc(h.name)}" aria-label="New name"><button class="b">Save</button></form>` : btn('Rename', 'ren', { c: 'ghost sm' })}</div></section>
    <p class="chips"><span class="r${h.rar}">${RARITY[h.rar]}</span><span>${esc(h.bn)}</span><span>${esc(h.coat.n)}</span><span title="${esc(TRAITS[h.trait][1])}">${TRAITS[h.trait][0]}: ${TRAITS[h.trait][1].toLowerCase()}</span></p>${foal && !unborn ? `<p class="note">Foal of ${esc(h.foal.by)}. Grown in <span data-end="${h.foal.grown}">${mins(h.foal.grown - now())}</span>.</p>` : ''}
    ${unborn ? '' : `<p class="note">${PERS[persOf(h)][0]}. ${PERS[persOf(h)][1]}. ${care(h)}</p>`}<div class="stat big"><span>Trust</span><span class="bar pink"><i style="width:${h.trust}%"></i></span><b>${Math.floor(h.trust)}</b><small>${trustName(h.trust)}. Fed ${Math.round(h.full)}%.</small></div>${statRows(h)}
    <div class="row">${['apple', 'carrot', 'sunroot'].map((k) => btn(`${ic(k, 22)} ${G.inv[k] || 0}`, 'give:' + k, { c: 'ghost', off: !G.inv[k] || unborn || (!at && !act) })).join('')}${foal ? '' : btn(`${ic('brush', 20)} Care`, 'care', { c: 'ghost', off: !hereNow(h) })}</div>
    <h3>Tack</h3><div class="slots">${slot('blanket', 'Blanket')}${slot('saddle', 'Saddle')}</div>${chooser}
    ${foal ? '' : looks(h)}
    ${
      foal
        ? ''
        : `<h3>Tricks</h3><div class="row">${Object.entries(TRICKS)
            .map(([k, t]) =>
              knows(h, k)
                ? btn(t.n, 'trick:' + k, { c: 'ghost', off: !hereNow(h) || (t.foot && !!W.ride) })
                : btn(h.trust < t.t ? `${t.n}, ${t.t} trust` : `Teach ${t.n.toLowerCase()}`, 'teach:' + k, {
                    c: h.trust < t.t ? 'ghost' : '',
                    off: h.trust < t.t || !hereNow(h),
                  }),
            )
            .join(
              '',
            )}</div><p class="note">Teaching takes two carrots. Tricks need the horse beside you, and people at stations tip for a good one.</p>`
    }
    <div class="row end">${!h.reg ? btn(regd() < stalls() ? 'Register here' : 'Stable is full', 'reg', { off: !at || regd() >= stalls() }) : ''}${h.reg && !act && !foal ? btn(er ? 'Out on an errand' : 'Take out', 'take', { off: !at || er }) : ''}${h.first || foal ? '' : btn(UI.sure === 'a' + h.id ? `Yes, adopt out for ${valueOf(h)} bits` : `Adopt out, ${valueOf(h)} bits`, 'adopt', { c: UI.sure === 'a' + h.id ? 'red' : 'ghost', off: !at || er })}</div>${at ? '' : '<p class="note">Swap, register or adopt out horses at your homestead or at any station.</p>'}<p class="note">${regd()} of ${stalls()} stalls filled.</p>`;
  },
  home() {
    const at = Math.hypot(G.p.x, G.p.z) < 130;
    return `<h2>Homestead, level ${G.b.cottage}</h2><p>${SEASONS[W.wx.si]}, day ${(G.days % SEASON_D) + 1} of ${SEASON_D}. ${WX[W.wx.k].n}. The trough is ${Math.round(G.trough)}% full.</p><p class="note">${at ? 'Gather what a plot needs, then build.' : 'You are away from home. Plans only.'}</p><div class="row">${btn('Wardrobe', 'go:ward', { c: 'ghost' })}${btn('Errands', 'go:errands', { c: 'ghost', off: !at })}${btn('Work orders', 'workhome', { c: 'ghost', off: !at })}${G.b.ring ? btn('Training', 'go:train', { c: 'ghost', off: !at }) : ''}${G.b.foaling ? btn('Foals', 'go:foals', { c: 'ghost', off: !at }) : ''}${G.b.market ? btn('Market', 'go:trade', { c: 'ghost', off: !at }) : ''}${btn('Sleep till dawn', 'sleep:6.5', { c: 'ghost', off: !at })}${btn('Wait for night', 'sleep:20.6', { c: 'ghost', off: !at })}</div><article class="land"><div class="lp">${['gate', 'lamp', 'round', 'upright'].map((k) => `<img src="${piecePic(k)}" alt="">`).join('')}</div><div><h3>Fences, paths and gardens</h3><p>Set them down anywhere on your land. Taking a piece up gives back all it cost.</p>${btn('Lay out your land', 'plan', { off: !onLand(G.p.x, G.p.z, 26) })}</div></article><div class="grid">${Object.keys(
      BUILD,
    )
      .map((id) => {
        const B_ = BUILD[id],
          t = G.b[id] || 0,
          n = B_.t[t + 1],
          lock = n && (n.home || 1) > G.b.cottage,
          ok = n && canPay(n.cost) && !lock;
        return `<article id="card-${id}" class="${UI.arg === id ? 'hi' : ''}"><img src="${buildPic(id, Math.min(t + 1, B_.t.length - 1))}" alt="" class="${lock ? 'dim' : ''}"><h3>${B_.n}</h3>${pips(t, B_.t.length - 1)}<p>${n ? n.d : 'Finished. ' + B_.t[t].d}</p>${n ? (lock ? `<p class="note">Needs homestead level ${n.home}</p>` : `<div class="costs">${costHTML(n.cost)}</div>${btn(t ? 'Upgrade' : 'Build', 'build:' + id, { off: !ok || !at })}`) : ''}</article>`;
      })
      .join('')}</div>`;
  },
  craft() {
    const can = G.b.workshop && Math.hypot(G.p.x, G.p.z) < 130,
      sec = (t, S, L) =>
        `<div class="grid">${Object.keys(S)
          .map((k) => {
            const o = S[k],
              kn = L.includes(k);
            if (!kn) {
              const i = CHEST_LOOT.findIndex((c) => c === t + ':' + k),
                q = QUESTS.find((q) => q.r.recipe === t + ':' + k);
              return `<article class="unk"><span class="none"></span><h3>Unknown pattern</h3><p>${i >= 0 ? `Rumoured to lie in ${REGIONS.find((r) => r.id === CHEST_MAP[i]).name}.` : q ? `${q.by} at ${placeName(FOLK[q.at || 'maren'].st)} may teach you.` : ((T) => (T ? `You learn this one by finding all the ${T.n.toLowerCase()}.` : ''))(Object.values(TROVE).find((T) => T.all === t + ':' + k))}</p></article>`;
            }
            const own = G.own[t[0] + ':' + k] || 0,
              low = (G.b.workshop || 0) < o.need;
            return `<article><img src="${tackPic(t, k)}" alt=""><h3>${esc(o.n)}</h3><p>${bonus(o)}</p><div class="costs">${costHTML(o.cost)}</div>${btn(low ? `Workshop level ${o.need}` : own ? `Craft another (${own})` : 'Craft', `craft:${t}:${k}`, { off: low || !can || !canPay(o.cost) })}</article>`;
          })
          .join('')}</div>`;
    return `<h2>Tack</h2><p class="note">${G.b.workshop ? (can ? 'Craft here, then dress a horse from the Horses page.' : 'Return to your workshop to craft.') : 'Build the tack workshop at your homestead to start crafting.'}</p><h3 class="hh">Gear</h3><div class="grid">${Object.entries(
      GEAR,
    )
      .map(([k, g]) => {
        const own = G.gear[k],
          low = (G.b.workshop || 0) < g.need;
        return `<article><span class="gico">${ic(k, 64)}</span><h3>${g.n}</h3><p>${g.d}</p>${own ? '<p class="note">Yours</p>' : `<div class="costs">${costHTML(g.cost)}</div>${btn(low ? `Workshop level ${g.need}` : 'Make', 'gear:' + k, { off: low || !can || !canPay(g.cost) })}`}</article>`;
      })
      .join(
        '',
      )}</div><h3 class="hh">Blankets</h3>${sec('blanket', BLANKETS, G.rb)}<h3 class="hh">Saddles</h3>${sec('saddle', SADDLES, G.rs)}`;
  },
  map() {
    const st = STATIONS.filter((s) => G.st.includes(s.id));
    return `<div class="maphead"><h2>${esc(whereAmI())}</h2>${btn((UI.zoom || 1) > 1 ? 'Whole island' : 'Zoom in', 'zoom', { c: 'ghost sm' })}</div><canvas id="bigmap" width="1000" height="1000" aria-label="Island map. Tap to set a marker."></canvas><p class="note">Tap anywhere to set a marker, and again on it to clear. H home, S station, R race, W wagon, ! legend, ? something you heard about.</p><h3>Travel</h3><div class="row">${btn('Homestead', 'travel:home', { c: 'ghost' })}${st.map((s) => btn(s.name, 'travel:' + s.id, { c: 'ghost' })).join('')}</div>${st.length ? '' : '<p class="note">Reach a station once to travel back to it any time.</p>'}<h3>Who lives where</h3><div class="grid small">${REGIONS.map(
      (r) => {
        const b = Object.values(BREEDS).find((b) => b.reg === r.id),
          s = G.reg.includes(r.id);
        return `<article style="--r:${r.map}"><h3>${s ? r.name : 'Unexplored'}</h3><p>${s ? `${b.n}. ${b.d}` : r.note}</p></article>`;
      },
    ).join('')}</div>`;
  },
  quests() {
    return journal();
  },
  work(id) {
    return workPage(id);
  },
  pack() {
    const K = Object.keys(ITEMS);
    return `<div class="maphead"><h2>Pack</h2><span class="cost big">${ic('bits', 26)}${G.bits}</span></div><div class="grid items">${K.map((k) => `<article class="${G.inv[k] ? '' : 'zero'}">${ic(k, 40)}<div><h3>${ITEMS[k].n} <b>${G.inv[k] || 0}</b></h3><p>${ITEMS[k].d}</p></div></article>`).join('')}</div>`;
  },
  set() {
    const o = G.opt || {};
    return `<h2>Settings</h2><div class="line"><span>Sound</span>${btn(Snd.on ? 'On' : 'Off', 'snd', { c: 'ghost sm' })}</div><div class="line"><span>Detail</span>${btn(['Automatic', 'Low', 'High'][o.q || 0], 'qual', { c: 'ghost sm' })}</div><div class="line"><span>Look speed</span>${btn(['Normal', 'Fast', 'Slow'][o.s || 0], 'sens', { c: 'ghost sm' })}</div><div class="line"><span>Look up and down</span>${btn(o.inv ? 'Reversed' : 'Normal', 'inv', { c: 'ghost sm' })}</div><div class="line"><span>Saved ${store.ready ? 'to your account' : 'in this browser'}</span>${btn('Save now', 'save', { c: 'ghost sm' })}</div>${keepHTML()}
    <h3 class="hh">Controls</h3><p>Touch: left thumb moves, right thumb looks. Keyboard: WASD to move, drag to look, E act or soothe, Shift spur or sprint, Space jump, C sneak or dismount, F feed, Q whistle, care or lasso, T tricks, P photo, B lay out your land, M map, Tab menu.</p><h3 class="hh">How horses work</h3><p>Trust grows by feeding, brushing, tricks, riding, training and soothing a horse right after it strays. Blankets need 25 trust and saddles 40. At 45 a horse keeps to roads by itself, by 78 it no longer strays, and at 95 it gains a spur. Apples and carrots also calm wild horses before you leap on. A clean horse gets its spurs back faster, and packed hooves slow it. A good brushing lasts through about twenty minutes of dry riding, less in rain and mud. The trough by the stable keeps the yard watered.</p><h3 class="hh">Races</h3><p>An R on the map marks the start of a course. Ride up to its first gate and press Race. The blue arrows lead to the next gate, which is lit up and carries its number; when you cannot see it, the big arrow at the side of the screen says which way to turn. The last one is always the gate you started from. Spurs decide a race: use them as they come. The Quests page lists the times to beat.</p><h3 class="hh">Weather and seasons</h3><p>Each season lasts three days. Rain and snow slow you off the road, and rain hurries the carrots. Wild horses hear and see less in fog and rain. Thunder and birds startle nervous horses, so soothe them at once. Some horses only show themselves in certain weather. Outside Frostfell there is snow only in winter, and Redstone never gets any.</p><h3 class="hh">People and work</h3><p>Slow down beside anybody on the road and they will stop to talk. They know where things are hidden, they race, they trade, and now and then they need a hand. Work orders wait at every station and at home. Parcels are handed over in person; loads need the wagon, and a loaded wagon has to be driven the whole way. Whatever you follow on the Quests page is what the orange marker points at. Tap the map for a marker of your own, in blue.</p><div class="row end">${btn(UI.sure === 'new' ? 'Yes, erase this homestead' : 'Start over', 'newgame', { c: UI.sure === 'new' ? 'red' : 'ghost' })}</div>`;
  },
  train() {
    const ok = (h) => !(h.foal && h.foal.grown > now()) && h.reg && !G.errands.some((e) => e.h === h.id),
      h = horseById(UI.sel) && ok(horseById(UI.sel)) ? horseById(UI.sel) : G.horses.find(ok);
    if (!h) return '<h2>Training ring</h2><p>No horse is free to train. They are out on errands, still growing, or not registered yet.</p>';
    UI.sel = h.id;
    const e = energy(h);
    return `<h2>Training ring</h2>${horseTabs(h.id, 'sel', ok)}<p>${esc(h.name)} is ready for ${e} session${e === 1 ? '' : 's'}. ${pips(e, 3)}</p>${Object.entries(
      DRILLS,
    )
      .map(([k, d]) => {
        const full = k !== 'trust' && h.s[k] >= capOf(h, k);
        return `<div class="line drill" style="--c:${d.c}"><span><b>${k === 'trust' ? 'Trust' : STATS[k]}</b> ${d.n}<small>${k === 'trust' ? Math.floor(h.trust) + ' of 100' : Math.round(h.s[k]) + ' of ' + capOf(h, k)}. ${d.d}</small></span>${btn(full ? 'At limit' : 'Start', 'drill:' + k, { off: e < 1 || full })}</div>`;
      })
      .join(
        '',
      )}<p class="note">A session returns every three minutes. A sunroot brings one back at once. Riding hard, jumping and climbing also teach a little.</p>`;
  },
  foals() {
    const ok = (h) => !h.foal && h.reg,
      [a, b] = (UI.pair = (UI.pair || []).filter((i) => horseById(i) && ok(horseById(i)))).map(horseById),
      wait = G.horses.filter((h) => h.foal),
      low = [a, b].some((h) => h && h.trust < 45),
      can = a && b && !low && regd() < stalls();
    return `<h2>Foaling barn</h2><p>Choose two horses with at least 45 trust. Coats, build and limits come from both, with a little luck.</p><div class="strip">${G.horses
      .filter(ok)
      .map(
        (h) =>
          `<button class="th ${UI.pair.includes(h.id) ? 'on' : ''}" data-do="pair:${h.id}"><img src="${horsePic(h, 140, 100)}" alt=""><span>${esc(h.name)}, ${Math.floor(h.trust)}</span></button>`,
      )
      .join('')}</div>${
      a && b
        ? `<div class="line"><span>Likely limits</span><small>${Object.keys(STATS)
            .map((k) => `${STATS[k]} ${Math.round((a.cap[k] + b.cap[k]) / 2)}`)
            .join(', ')}</small></div>`
        : ''
    }<div class="row">${btn(low ? 'More trust needed' : regd() >= stalls() ? 'No free stall' : 'Pair them', 'breed', { off: !can })}</div>${wait.length ? '<h3 class="hh">On the way</h3>' : ''}${wait.map((h) => `<div class="line"><span>${esc(h.name)}</span><small>${h.foal.born > now() ? 'Born in ' : 'Grown in '}<span data-end="${h.foal.born > now() ? h.foal.born : h.foal.grown}">${mins((h.foal.born > now() ? h.foal.born : h.foal.grown) - now())}</span></small></div>`).join('')}`;
  },
  errands() {
    const free = G.horses.filter((h) => h.reg && !h.foal && h.id !== G.active && !G.errands.some((e) => e.h === h.id)),
      max = G.b.cottage + 1;
    return `<h2>Errands</h2><p class="note">Send a horse you aren't riding out with a stable hand. They keep going while the game is closed. ${G.errands.length} of ${max} out.</p>${G.errands
      .map((e, i) => {
        const E = ERRANDS[e.i],
          h = horseById(e.h),
          d = e.end <= now();
        return `<div class="line"><span><b>${E.n}</b><small>${h ? esc(h.name) : ''}${d ? ' is back' : ', back in '}${d ? '' : `<span data-end="${e.end}">${mins(e.end - now())}</span>`}</small></span>${btn('Welcome back', 'claim:' + i, { off: !d })}</div>`;
      })
      .join('')}${G.offers
      .map((i) => {
        const E = ERRANDS[i];
        return `<article class="q"><h3>${E.n}</h3><p>${E.m} minutes. Asks for ${STATS[E.s]} ${E.q}.</p><div class="costs">${Object.entries(
          E.r,
        )
          .map(([k, v]) => `<span class="cost">${ic(k, 20)}${v}</span>`)
          .join(
            '',
          )}</div><div class="row">${free.length ? free.map((h) => btn(`${esc(h.name)}, ${Math.round(errandOdds(h, i) * 100)}%`, `send:${h.id}:${i}`, { c: 'ghost', off: G.errands.length >= max })).join('') : '<span class="note">Every spare horse is busy.</span>'}</div></article>`;
      })
      .join('')}`;
  },
  book() {
    const T = [...Object.keys(BREEDS), 'leg'],
      cur = T.includes(UI.bk) ? UI.bk : (W.region && T.find((b) => b !== 'leg' && BREEDS[b].reg === W.region.id)) || 'meadow',
      L = BOOK.filter((e) => (cur === 'leg' ? e.l : e.b === cur)),
      n = bookDone(),
      nx = BOOKM[G.bookN],
      cnt = (b) => {
        const q = BOOK.filter((e) => (b === 'leg' ? e.l : e.b === b));
        return `${q.filter((e) => (G.book[e.k] || 0) > 1).length}/${q.length}`;
      },
      A = albumLoad(),
      v = UI.bigP != null && A[UI.bigP];
    return `<div class="maphead"><h2>Herd book</h2>${btn(`${ic('camera', 20)} Photo mode`, 'photo', { c: 'sm' })}</div><p>${n} of ${BOOK.length} entries. Photograph or tame a horse to fill in its page.${nx ? ` A parcel comes at ${nx[0]}.` : ''}</p><div class="picks stripx">${T.map((b) => `<button data-do="bk:${b}" class="${b === cur ? 'on' : ''}">${b === 'leg' ? 'Legends' : BREEDS[b].n} ${cnt(b)}</button>`).join('')}</div>
    <p class="note">${cur === 'leg' ? 'Seven horses that belong to nobody. Station folk know the rumours.' : `${BREEDS[cur].d} ${G.reg.includes(BREEDS[cur].reg) ? 'Lives in ' + REGIONS.find((r) => r.id === BREEDS[cur].reg).name + '.' : 'You have not found where they live.'}`}</p>
    <div class="grid bk">${L.map((e) => {
      const s = G.book[e.k] || 0,
        ok = s > 1,
        l = e.l && LEGENDS[e.l],
        known = s || (e.l && G.rum.includes(e.l));
      return `<article class="${ok ? '' : s ? 'seen' : 'unk'}"><span class="im"><img data-bk="${e.k}" alt=""></span><h3>${known || !e.l ? e.n : 'Unknown'}</h3><p>${ok ? [s & 4 ? 'Tamed' : '', s & 2 ? 'Photographed' : ''].filter(Boolean).join(', ') : s ? 'Seen, not yet recorded' : l ? (known ? 'Appears ' + l.when : 'Unheard of') : 'Not seen yet'}</p></article>`;
    }).join('')}</div>
    <h3 class="hh">Album</h3>${v ? `<figure class="bigp"><img src="${v.d}" alt="${esc(v.c)}"><figcaption>${esc(v.c)}<small>${esc(v.s)}</small></figcaption></figure><div class="row">${btn('Save picture', 'asave:' + UI.bigP)}${btn(UI.sure === 'p' + UI.bigP ? 'Yes, remove it' : 'Remove', 'adel:' + UI.bigP, { c: UI.sure === 'p' + UI.bigP ? 'red' : 'ghost' })}${btn('Back to album', 'aview:', { c: 'ghost' })}</div>` : A.length ? `<div class="alb">${A.map((a, i) => `<button data-do="aview:${i}" aria-label="${esc(a.c)}"><img src="${a.d}" alt=""></button>`).join('')}</div><p class="note">The last sixteen pictures stay in this browser. Save the ones you love.</p>` : '<p class="note">No pictures yet. The camera button is under the menu button.</p>'}`;
  },
  ward() {
    const L = G.look,
      own = (g, k) => !WARD[g][k][1] || G.ward.includes(g + k),
      pick_ = (g) =>
        `<div class="picks">${Object.entries(WARD[g])
          .map(
            ([k, [n, p]]) =>
              `<button data-do="wset:${g}:${k}" class="${L[g] === k ? 'on' : ''}" ${!own(g, k) && G.bits < p ? 'disabled' : ''}>${n}${own(g, k) ? '' : `, ${p} bits`}</button>`,
          )
          .join('')}</div>`,
      col = (g) => swatches('wcol:' + g, WARD.col, L[g]);
    return `<div class="maphead"><h2>Wardrobe</h2>${btn('Turn round', 'wturn', { c: 'ghost sm' })}</div><div class="wd"><img src="${riderPic()}" alt="Your rider"><div><h3>Hair</h3>${pick_('hs')}${swatches('wcol:hair', WARD.hair, L.hair)}<h3>Skin</h3>${swatches('wcol:skin', WARD.skin, L.skin)}</div></div><h3>Top</h3>${pick_('top')}${col('c1')}<p class="note">${{ poncho: 'Trim', coat: 'Collar and hem', vest: 'Shirt', shirt: '' }[L.top]}</p>${L.top === 'shirt' ? '' : col('c2')}<h3>Hat</h3>${pick_('hk')}${L.hk === 'none' ? '' : `${col('hat')}<p class="note">Band${L.top === 'poncho' ? ' and scarf' : ''}</p>`}${L.hk === 'none' && L.top !== 'poncho' ? '' : col('band')}<h3>Trousers</h3>${col('leg')}<p class="note">You have ${G.bits} bits.</p>`;
  },
  trade(id = 'home') {
    UI.shop = id;
    const k0 = G.b.market >= 2 && id === 'home' ? 0.85 : 1,
      up = (k) => Math.ceil(ITEMS[k].p * 1.6 * k0),
      dn = (k) => Math.max(1, Math.floor(ITEMS[k].p * (G.b.market >= 2 ? 1.2 : 1))),
      S = SHOPS[id] || SHOPS.home;
    return `<div class="maphead"><h2>${id === 'home' ? 'Market' : id === 'pedlar' ? `${esc(W.pedlar)}’s wagon` : esc(placeName(id))}</h2><span class="cost big">${ic('bits', 26)}${G.bits}</span></div><h3>Buy</h3>${S.map((k) => `<div class="line">${ic(k, 30)}<span>${ITEMS[k].n}<small>${up(k)} bits each, you have ${G.inv[k] || 0}</small></span>${btn('1', `buy:${k}:1:${up(k)}`, { c: 'ghost sm', off: G.bits < up(k) })}${btn('5', `buy:${k}:5:${up(k)}`, { c: 'ghost sm', off: G.bits < up(k) * 5 })}</div>`).join('')}<h3 class="hh">Sell</h3>${
      Object.keys(ITEMS)
        .filter((k) => G.inv[k])
        .map(
          (k) =>
            `<div class="line">${ic(k, 30)}<span>${ITEMS[k].n}<small>${dn(k)} bits each, you have ${G.inv[k]}</small></span>${btn('1', `sell:${k}:1:${dn(k)}`, { c: 'ghost sm' })}${btn('All', `sell:${k}:${G.inv[k]}:${dn(k)}`, { c: 'ghost sm' })}</div>`,
        )
        .join('') || '<p class="note">Nothing to sell yet.</p>'
    }`;
  },
};
const CHEST_MAP = [
  'home',
  'home',
  'gold',
  'gold',
  'mesa',
  'mesa',
  'mist',
  'mist',
  'frost',
  'frost',
  'high',
  'high',
  'lake',
  'lake',
  'ember',
  'ember',
];
const bonus = (o) =>
  [...Object.entries(o.b || {}).map(([k, n]) => `${STATS[k]} +${n}`), o.d2, o.d]
    .filter(Boolean)
    .map(esc)
    .join('. ')
    .replace(/\.\. /g, '. ');
const restyle = (h) => {
  const e = entOf(h.id);
  if (e) look(e);
  snd('brush');
  UI.draw();
  save();
};
const DO = {
  tab(k) {
    UI.tab = k;
    UI.arg = null;
    UI.sure = UI.pickT = UI.ren = null;
    UI.draw(true);
  },
  go(k) {
    UI.tab = k;
    UI.arg = undefined;
    UI.draw(true);
  },
  close() {
    UI.close();
  },
  choice(i) {
    const c = UI.talking.choices[i];
    UI.hush();
    c[1]();
  },
  sel(i) {
    UI.sel = +i;
    UI.pickT = UI.sure = UI.ren = null;
    UI.draw();
  },
  ren() {
    UI.ren = 1;
    UI.draw();
    $('nm').focus();
    $('nm').select();
  },
  pick(t) {
    UI.pickT = UI.pickT === t ? null : t;
    UI.draw();
  },
  wear(t, k) {
    wear(horseById(UI.sel), t, k);
    UI.pickT = null;
    UI.draw();
  },
  give(k) {
    const h = horseById(UI.sel);
    feedWith(h, k, entOf(h.id));
    UI.draw();
  },
  care() {
    const e = entOf(UI.sel);
    UI.close();
    if (!e || W.mode !== 'play') return;
    if (W.ride) dismount();
    startCare(e);
  },
  mane(k) {
    const h = horseById(UI.sel);
    h.mane = k;
    restyle(h);
  },
  tail(k) {
    const h = horseById(UI.sel);
    h.tail = k;
    restyle(h);
  },
  rib(c) {
    const h = horseById(UI.sel);
    h.rib = '#' + c;
    restyle(h);
  },
  dyep(k) {
    UI.dyeP = k;
    UI.draw();
  },
  dye(p, i) {
    const h = horseById(UI.sel),
      [, c, F] = DYEBOOK[i];
    if (!F.every((f) => (G.inv[f] || 0) >= 2)) return;
    F.forEach((f) => {
      G.inv[f] -= 2;
    });
    if (p === 'sad') h.dyeS = c;
    else {
      h.dyeB = (h.dyeB || [0, 0, 0]).slice();
      h.dyeB[+p[2]] = c;
    }
    ev('dye');
    restyle(h);
  },
  undye(p) {
    const h = horseById(UI.sel);
    if (p === 'sad') delete h.dyeS;
    else if (h.dyeB) {
      h.dyeB = h.dyeB.slice();
      h.dyeB[+p[2]] = 0;
    }
    restyle(h);
  },
  trick(k) {
    UI.close();
    UI.tricks(false);
    perform(k);
  },
  teach(k) {
    UI.close();
    UI.tricks(false);
    startTeach(k);
  },
  gear(k) {
    makeGear(k);
    UI.draw();
  },
  workhome() {
    UI.tab = 'work';
    UI.arg = 'home';
    UI.draw(true);
  },
  load(i) {
    takeHaul(UI.hid || 'home', +i);
    UI.draw();
  },
  parcel(i) {
    takeParcel(UI.hid || 'home', +i);
    UI.draw();
  },
  giveup(id) {
    if (UI.sure !== 'j' + id) {
      UI.sure = 'j' + id;
      return UI.draw();
    }
    UI.sure = null;
    G.jobs = G.jobs.filter((j) => j.id !== id);
    if (G.track === id) G.track = null;
    UI.dirty = 1;
    save();
    UI.draw();
  },
  dropload() {
    if (UI.sure !== 'load') {
      UI.sure = 'load';
      return UI.draw();
    }
    UI.sure = null;
    dropLoad();
    UI.draw();
  },
  bk(b) {
    UI.bk = b;
    UI.draw();
  },
  photo() {
    UI.close();
    startPhoto();
  },
  aview(i) {
    UI.bigP = i === '' ? null : +i;
    UI.sure = null;
    UI.draw();
  },
  asave(i) {
    const a = albumLoad()[i];
    savePhoto(dataBlob(a.d), a.c);
  },
  adel(i) {
    if (UI.sure !== 'p' + i) {
      UI.sure = 'p' + i;
      return UI.draw();
    }
    UI.sure = UI.bigP = null;
    album.splice(+i, 1);
    albumSave();
    UI.draw();
  },
  wset(g, k) {
    const p = WARD[g][k][1];
    if (p && !G.ward.includes(g + k)) {
      if (G.bits < p) return;
      G.bits -= p;
      G.ward.push(g + k);
      snd('coin');
    }
    G.look[g] = k;
    dressRider();
    snd('step');
    UI.draw();
    save();
  },
  wcol(g, c) {
    G.look[g] = '#' + c;
    dressRider();
    UI.draw();
    save();
  },
  wturn() {
    UI.wturn = !UI.wturn;
    UI.draw();
  },
  pfilt(f) {
    W.ph.f = f;
    UI.photoUI();
  },
  ppose(k) {
    W.ph.pose = W.ph.pose === k ? '' : k;
    UI.photoUI();
  },
  pcard() {
    W.ph.card = !W.ph.card;
    UI.photoUI();
  },
  pexit() {
    endPhoto();
  },
  pshut() {
    takePhoto();
  },
  pback() {
    $('phCard').hidden = true;
    shot.open = false;
  },
  psave() {
    savePhoto(shot.blob || dataBlob(shot.url), shot.cap);
  },
  palbum() {
    $('phCard').hidden = true;
    if (shot) shot.open = false;
    endPhoto();
    UI.bigP = null;
    UI.open('book');
    setTimeout(() => {
      const a = document.querySelector('.alb');
      if (a) a.scrollIntoView({ block: 'center' });
    }, 60);
  },
  cside() {
    careSide();
  },
  choof() {
    careHoof();
  },
  cdone() {
    endCare();
  },
  reg() {
    register(horseById(UI.sel));
    UI.draw();
  },
  take() {
    const a = atStable(),
      s = stp(a);
    if (W.ride) dismount();
    setActive(UI.sel, true, a === 'home' ? undefined : [s[0] + 5, s[1] + 8]);
    snd('mount');
    UI.close();
  },
  adopt() {
    if (UI.sure !== 'a' + UI.sel) {
      UI.sure = 'a' + UI.sel;
      return UI.draw();
    }
    UI.sure = null;
    adopt(horseById(UI.sel));
    UI.sel = null;
    UI.draw(true);
  },
  plan() {
    startPlan();
  },
  plx() {
    endPlan();
  },
  plundo() {
    planUndo();
  },
  plg(g) {
    const q = W.plan;
    if (!q) return;
    q.last = { ...q.last, [q.g]: q.k };
    planPick((q.last || {})[g] || Object.keys(PIECE).find((k) => PIECE[k].g === g));
    UI.planUI();
  },
  plk(k) {
    planPick(k);
  },
  build(id) {
    if (buildUp(id)) {
      UI.arg = null;
      UI.close();
    }
  },
  craft(t, k) {
    craft(t, k);
    UI.draw();
  },
  sleep(h) {
    UI.close();
    sleep(+h);
  },
  zoom() {
    UI.zoom = (UI.zoom || 1) > 1 ? 1 : 2.6;
    UI.draw();
  },
  travel(id) {
    UI.close();
    travel(id);
  },
  track(...a) {
    const id = a.join(':');
    if (!id) return;
    follow(id);
    save();
    UI.draw();
  },
  drill(k) {
    startTrain(horseById(UI.sel), k);
  },
  pair(i) {
    i = +i;
    const p = UI.pair || (UI.pair = []);
    p.includes(i) ? p.splice(p.indexOf(i), 1) : p.push(i);
    if (p.length > 2) p.shift();
    UI.draw();
  },
  breed() {
    const [a, b] = UI.pair.map(horseById);
    breed(a, b);
    UI.pair = [];
    UI.draw();
  },
  send(h, i) {
    sendErrand(horseById(+h), +i);
    UI.draw();
  },
  claim(i) {
    claimErrand(G.errands[i]);
    UI.draw();
  },
  buy(k, n, p) {
    n = +n;
    if (G.bits < n * p) return;
    G.bits -= n * p;
    give(k, n, true);
    snd('coin');
    UI.draw();
  },
  sell(k, n, p) {
    n = +n;
    if ((G.inv[k] || 0) < n) return;
    G.inv[k] -= n;
    G.bits += n * p;
    snd('coin');
    UI.draw();
  },
  snd() {
    audioStart();
    setSound(!Snd.on);
    G.opt = { ...G.opt, mute: !Snd.on };
    UI.draw();
  },
  qual() {
    G.opt = { ...G.opt, q: (((G.opt || {}).q || 0) + 1) & 3 };
    if (G.opt.q > 2) G.opt.q = 0;
    quality(true);
    UI.draw();
  },
  sens() {
    G.opt = { ...G.opt, s: (((G.opt || {}).s || 0) + 1) % 3 };
    UI.draw();
  },
  inv() {
    G.opt = { ...G.opt, inv: !(G.opt || {}).inv };
    UI.draw();
  },
  save() {
    save(true);
    UI.toast('Saved');
  },
  newgame() {
    if (UI.sure !== 'new') {
      UI.sure = 'new';
      return UI.draw();
    }
    UI.sure = null;
    UI.close();
    begin({ ...fresh(), opt: G.opt });
    save(true);
  },
};

/* ---------- input ---------- */
function setupInput() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (!b || b.disabled) return;
    const [f, ...a] = b.dataset.do.split(':');
    DO[f] && DO[f](...a);
  });
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    if (e.target.dataset.form === 'rename') {
      const h = horseById(UI.sel),
        v = $('nm').value.trim().slice(0, 14);
      if (v) h.name = v;
      UI.ren = null;
      UI.dirty = 1;
      save();
      UI.draw();
    }
  });
  const T = $('touch'),
    S = $('stick'),
    K = S.firstElementChild;
  let js = null,
    lk = null,
    pinch = null,
    rub = null,
    down = null;
  const pts = new Map();
  const letGo = () => {
    js = null;
    In.mx = In.my = 0;
    S.classList.remove('on');
    S.style.left = S.style.top = '';
    K.style.transform = '';
  };
  const drop = (In.drop = () => {
    letGo();
    lk = pinch = rub = null;
    In.hold = 0;
    pts.clear();
  });
  const grab = (d) => {
    pts.set(d.id, [d.x, d.y]);
    if (W.mode !== 'photo' && !d.mouse && !js && d.x < SCR.w * 0.5 && d.y > SCR.h * 0.34) {
      js = { id: d.id, x: d.x, y: d.y };
      S.style.left = d.x + 'px';
      S.style.top = d.y + 'px';
      S.classList.add('on');
      K.style.transform = '';
    } else if (!lk) lk = { id: d.id, x: d.x, y: d.y };
  };
  /* a finger that the browser never reported as lifted would hold the stick or the camera for good. When only one finger is on the glass, any other is forgotten */
  addEventListener(
    'pointerdown',
    () => {
      down = null;
    },
    true,
  );
  addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1 && down && (pts.size > 1 || (js && js.id !== down.id) || (lk && lk.id !== down.id))) {
        drop();
        grab(down);
      }
    },
    { passive: true },
  );
  for (const n of ['touchend', 'touchcancel'])
    addEventListener(
      n,
      (e) => {
        if (!e.touches.length && (js || lk || rub || pts.size)) drop();
      },
      { passive: true },
    );
  for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, (e) => e.preventDefault());
  T.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audioStart();
    if (UI.talking) return UI.next();
    if (UI.trOpen) UI.tricks(false);
    if (W.mode === 'train') return trainTap();
    if (W.mode === 'tug') {
      In.hold = 1;
      return;
    }
    if (W.mode === 'care') {
      rub = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (W.care.hoof >= 0) careTap();
      else careRub(e.clientX, e.clientY, 0);
      try {
        T.setPointerCapture(e.pointerId);
      } catch (_) {}
      return;
    }
    try {
      T.setPointerCapture(e.pointerId);
    } catch (_) {}
    grab((down = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse: e.pointerType === 'mouse' }));
    if (W.plan) {
      TCH.tap = pts.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
      if (pts.size === 2 && Math.hypot(In.mx, In.my) < 0.16) {
        letGo();
        lk = null;
        TCH.on = 1;
        TCH.two = null;
      }
    }
  });
  T.addEventListener('pointermove', (e) => {
    if (W.plan) {
      if (e.pointerType === 'mouse') {
        W.plan.mouse = [e.clientX, e.clientY];
        W.plan.to = null;
      }
      if (TCH.tap && e.pointerId === TCH.tap.id && Math.hypot(e.clientX - TCH.tap.x, e.clientY - TCH.tap.y) > 9) TCH.tap = null;
      if (TCH.on && pts.size > 1 && pts.has(e.pointerId)) {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        planPinch([...pts.values()]);
        return;
      }
    }
    if (rub && e.pointerId === rub.id && W.care) {
      careRub(e.clientX, e.clientY, Math.min(60, Math.hypot(e.clientX - rub.x, e.clientY - rub.y)));
      rub.x = e.clientX;
      rub.y = e.clientY;
      return;
    }
    if (pts.has(e.pointerId)) {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (W.mode === 'photo' && pts.size > 1) {
        const [a, b] = [...pts.values()],
          d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) W.ph.d = clamp((W.ph.d * pinch) / d, 1.2, 16);
        pinch = d;
        return;
      }
    }
    if (js && e.pointerId === js.id) {
      let dx = e.clientX - js.x,
        dy = e.clientY - js.y;
      const m = Math.hypot(dx, dy),
        R_ = 52;
      if (m > R_) {
        js.x += dx - (dx / m) * R_;
        js.y += dy - (dy / m) * R_;
        dx *= R_ / m;
        dy *= R_ / m;
        S.style.left = js.x + 'px';
        S.style.top = js.y + 'px';
      }
      In.mx = dx / R_;
      In.my = -dy / R_;
      K.style.transform = `translate(${dx}px,${dy}px)`;
    } else if (lk && e.pointerId === lk.id) {
      const o = (G && G.opt) || {},
        s = (e.pointerType === 'mouse' ? 0.0042 : 0.0062) * [1, 1.6, 0.6][o.s || 0];
      cam.yaw -= (e.clientX - lk.x) * s;
      cam.pitch = clamp(cam.pitch + (e.clientY - lk.y) * s * 0.7 * (o.inv ? -1 : 1), -0.32, W.plan ? 1.36 : 1.15);
      lk.x = e.clientX;
      lk.y = e.clientY;
      cam.idle = 0;
    }
  });
  const up = (e) => {
    In.hold = 0;
    rub = null;
    pinch = null;
    pts.delete(e.pointerId);
    if (W.plan) {
      const t = TCH.tap;
      TCH.tap = null;
      if (pts.size < 2) TCH.on = 0;
      if (t && t.id === e.pointerId && e.type === 'pointerup' && e.timeStamp - t.t < 320)
        e.pointerType === 'mouse' ? planGo() : planTap(e.clientX, e.clientY);
    }
    if (js && e.pointerId === js.id) letGo();
    if (lk && e.pointerId === lk.id) lk = null;
    if (W.mode === 'photo' && pts.size === 1) {
      const [id, q] = [...pts][0];
      lk = { id, x: q[0], y: q[1] };
    }
  };
  T.addEventListener('pointerup', up);
  T.addEventListener('pointercancel', up);
  T.addEventListener('contextmenu', (e) => e.preventDefault());
  T.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (W.mode === 'photo') {
        W.ph.d = clamp(W.ph.d * (1 + e.deltaY * 0.001), 1.2, 16);
        return;
      }
      if (W.plan) {
        W.plan.D = clamp(W.plan.D * (1 + e.deltaY * 0.001), 7, 46);
        return;
      }
      cam.zoom = clamp((cam.zoom || 1) * (1 + e.deltaY * 0.001), 0.55, 1.8);
    },
    { passive: false },
  );
  const on = (id, f) =>
    $(id).addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      audioStart();
      $(id).classList.add('dn');
      setTimeout(() => $(id).classList.remove('dn'), 140);
      f();
    });
  on('bAct', act);
  on('bSpur', spur);
  on('bJump', jump);
  on('bSneak', sneak);
  on('bFeed', feed);
  on('bWhis', whistle);
  on('bTrick', () => UI.tricks(!UI.trOpen));
  {
    const A = $('bAct');
    A.addEventListener('pointerdown', () => {
      In.hold = 1;
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave'])
      A.addEventListener(n, () => {
        In.hold = 0;
      });
  }
  $('bCam').addEventListener('click', () => {
    audioStart();
    startPhoto();
  });
  $('bYard').addEventListener('click', () => {
    audioStart();
    startPlan();
  });
  on('plGo', planGo);
  on('plTurn', () => planTurn());
  on('plTint', planTint);
  on('plDel', planDel);
  $('phHour').addEventListener('input', (e) => {
    W.hour = +e.target.value;
  });
  $('phH').addEventListener('input', (e) => {
    W.ph.h = +e.target.value;
  });
  for (const [id, f] of [
    ['bAct', act],
    ['bSpur', spur],
    ['bJump', jump],
    ['bSneak', sneak],
    ['bFeed', feed],
    ['bWhis', whistle],
    ['bTrick', () => UI.tricks(!UI.trOpen)],
    ['plGo', planGo],
    ['plTurn', () => planTurn()],
    ['plTint', planTint],
    ['plDel', planDel],
  ])
    $(id).addEventListener('click', (e) => {
      if (e.detail === 0) f();
    });
  $('mini').addEventListener('click', () => UI.open('map'));
  $('bMenu').addEventListener('click', () => {
    audioStart();
    UI.open('horses');
  });
  $('quest').addEventListener('click', () => UI.open('quests'));
  $('hcard').addEventListener('click', () => {
    UI.sel = G.active;
    UI.open('horses');
  });
  $('talk').addEventListener('click', (e) => {
    if (!e.target.closest('button')) UI.next();
  });
  $('train').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    trainTap();
  });
  $('sheet').addEventListener('pointerdown', (e) => {
    if (e.target.id === 'sheet') UI.close();
  });
  $('body').addEventListener('click', (e) => {
    if (e.target.id !== 'bigmap') return;
    const r = e.target.getBoundingClientRect(),
      m = UI.mv,
      x = ((e.clientX - r.left) / r.width) * m.S,
      y = ((e.clientY - r.top) / r.height) * m.S,
      X = m.cx + (x - m.S / 2) / m.s,
      Z = m.cz + (y - m.S / 2) / m.s;
    G.mark = G.mark && Math.hypot(G.mark[0] - X, G.mark[1] - Z) < 34 / m.s ? null : [X, Z];
    UI.bigMap();
  });
  addEventListener('keydown', (e) => {
    if (e.target.matches('input,textarea') || !$('keep').hidden) return;
    const k = e.key.toLowerCase();
    if (e.repeat) {
      if (['arrowup', 'arrowdown', ' ', 'tab'].includes(k)) e.preventDefault();
      return;
    }
    In.keys[k] = 1;
    keys();
    if (W.mode === 'title') return;
    audioStart();
    if (W.plan) {
      if (k === 'escape') endPlan();
      else if (['e', ' ', 'enter'].includes(k)) {
        e.preventDefault();
        planGo();
      } else if (k === 'r') planTurn();
      else if (k === 'q') planTurn(-1);
      else if (k === 'c') planTint();
      else if (k === 'z') planUndo();
      else if (['x', 'delete', 'backspace'].includes(k)) planDel();
      return;
    }
    if (W.mode === 'photo') {
      if (k === 'escape' || k === 'p') endPhoto();
      else if (k === ' ' || k === 'enter') {
        e.preventDefault();
        shot && shot.open ? DO.pback() : takePhoto();
      }
      return;
    }
    if (W.mode === 'care') {
      if (k === 'escape' || k === 'q') endCare();
      else if (k === ' ' || k === 'e') {
        e.preventDefault();
        careTap();
      } else if (k === 'c') careSide();
      else if (k === 'h') careHoof();
      return;
    }
    if (W.mode === 'tug') {
      if (k === 'e' || k === ' ') {
        e.preventDefault();
        In.hold = 1;
      }
      return;
    }
    if (UI.isOpen) {
      if (k === 'escape' || k === 'tab' || k === 'm') {
        e.preventDefault();
        UI.close();
      }
      return;
    }
    if (UI.talking) {
      if (['e', ' ', 'enter'].includes(k) && !UI.talking.choices) {
        e.preventDefault();
        UI.next();
      }
      return;
    }
    if (W.mode === 'train') {
      if ([' ', 'e', 'enter'].includes(k)) {
        e.preventDefault();
        trainTap();
      }
      return;
    }
    if (k === 'e' || k === 'enter') act();
    else if (k === 'shift') spur();
    else if (k === ' ') {
      e.preventDefault();
      W.mode === 'tame' ? soothe() : jump();
    } else if (k === 'c') sneak();
    else if (k === 'f') feed();
    else if (k === 'q') whistle();
    else if (k === 't') UI.tricks(!UI.trOpen);
    else if (k === 'p') startPhoto();
    else if (k === 'b') startPlan();
    else if (k === 'm') UI.open('map');
    else if (k === 'tab') {
      e.preventDefault();
      UI.open('horses');
    } else if (k === 'escape') UI.open('set');
  });
  addEventListener('keyup', (e) => {
    In.hold = 0;
    delete In.keys[e.key.toLowerCase()];
    keys();
  });
  addEventListener('blur', () => {
    In.keys = {};
    keys();
    drop();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save(true);
    else rightPage();
  });
  addEventListener('pagehide', () => save(true));
}
function keys() {
  const k = In.keys;
  In.kx = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
  In.ky = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
}

/* ---------- start-up and loop ---------- */
const touchy = matchMedia('(pointer:coarse)').matches;
let fpsA = 0,
  fpsN = 0;
function quality(set) {
  const q = G && G.opt ? G.opt.q || 0 : 0;
  if (set) R.scale = q === 1 ? 0.62 : 1;
  const s = q === 1 ? 0.7 : q === 2 ? 1.25 : 1;
  R.gn = Math.round((touchy ? 100 : 136) * (q === 1 ? 0.7 : q === 2 ? 1.2 : 1) * (R.scale < 0.8 ? 0.85 : 1));
  R.lod = s * (touchy ? 0.8 : 1);
  resize();
}
/* Turning an iPhone can leave the page pushed up by the height of the status bar. Everything looks right, but each touch then lands beside the button it was meant for.
   So whenever the screen changes, the page is put back where it belongs and measured again until it has settled. While someone is typing it is left alone, since the keyboard moves the page on purpose */
const typing = () => {
  const a = document.activeElement;
  return !!a && a.matches('input:not([type=range]),textarea');
};
const astray = () => {
  const v = window.visualViewport;
  return scrollX || scrollY || document.body.scrollTop
    ? 2
    : (v && (Math.abs(v.offsetTop) > 1 || Math.abs(v.offsetLeft) > 1 || Math.abs(v.scale - 1) > 0.01)) ||
        Math.abs(document.body.getBoundingClientRect().top) > 1
      ? 1
      : 0;
};
const turn = { n: 0, busy: 0, T: [], t: 0, at: 0 };
function straighten() {
  if (!typing() && !turn.busy) {
    const a = astray(),
      v = window.visualViewport;
    if (a) turn.at = now();
    else if (now() - turn.at > 3000) turn.n = 0;
    if (a === 2) {
      turn.n++;
      scrollTo(0, 0);
      document.body.scrollTop = 0;
    }
    /* the browser thinks it is at the top already and ignores being sent there, so it is moved one step away first. If that fails, it is made to read the screen settings again */
    else if (a && turn.n < 8) {
      turn.n++;
      turn.busy = 1;
      const H = document.documentElement,
        M = document.querySelector('meta[name=viewport]'),
        c = M ? M.content : '';
      H.style.height = 'calc(100% + 90px)';
      scrollTo(0, 1);
      if (M && (turn.n > 2 || Math.abs(v.scale - 1) > 0.01)) M.content = c.replace('=cover', '=auto') + ',minimum-scale=1';
      setTimeout(() => {
        scrollTo(0, 0);
        H.style.height = '';
        if (M) M.content = c;
        turn.busy = 0;
        resize();
      }, 70);
    }
  }
  resize();
}
function rightPage() {
  turn.T.forEach(clearTimeout);
  straighten();
  turn.T = [60, 160, 320, 520, 820, 1300, 2100].map((t, i) =>
    setTimeout(() => {
      if (i === 3) {
        document.body.classList.add('turn');
        requestAnimationFrame(() => document.body.classList.remove('turn'));
      }
      straighten();
    }, t),
  );
}
function watchScreen() {
  for (const n of ['resize', 'orientationchange', 'pageshow', 'focusout', 'fullscreenchange']) addEventListener(n, rightPage);
  addEventListener('scroll', () => {
    if (!turn.busy) rightPage();
  });
  const v = window.visualViewport,
    o = screen.orientation;
  if (v)
    for (const n of ['resize', 'scroll'])
      v.addEventListener(n, () => {
        if (!turn.busy) rightPage();
      });
  if (o && o.addEventListener) o.addEventListener('change', rightPage);
  /* a phone short of memory can take the 3D picture away. Everything is saved, so start again as soon as it comes back */
  const c = $('c');
  c.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    save(true);
    setTimeout(() => {
      if (gl.isContextLost())
        UI.say('Windmane', ['The phone ran short of memory and the picture was lost. Everything is saved.'], () => location.reload());
    }, 3000);
  });
  c.addEventListener('webglcontextrestored', () => location.reload());
}
function resize() {
  const c = $('c'),
    r = c.getBoundingClientRect(),
    w = Math.round(r.width) || innerWidth,
    h = Math.round(r.height) || innerHeight;
  if (h > w !== SCR.h > SCR.w) {
    turn.n = 0;
    if (In.drop) In.drop();
  }
  SCR.w = w;
  SCR.h = h;
  const P = getComputedStyle($('hud'));
  SCR.l = parseFloat(P.paddingLeft) || 0;
  SCR.r = parseFloat(P.paddingRight) || 0;
  SCR.t = parseFloat(P.paddingTop) || 0;
  let d = Math.min(devicePixelRatio || 1, 2) * R.scale;
  const mx = touchy ? 1.25e6 : 2.4e6;
  d *= Math.min(1, Math.sqrt(mx / (w * h * d * d)));
  const W_ = Math.max(2, Math.round(w * d)),
    H_ = Math.max(2, Math.round(h * d));
  if (c.width !== W_ || c.height !== H_) {
    c.width = W_;
    c.height = H_;
  }
}
let last = 0;
function loop(t) {
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000;
  last = t;
  const dt = clamp(raw, 0.001, 0.05);
  hear(raw);
  if (++turn.t % 30 === 0 && turn.n < 8 && astray() && !typing()) rightPage();
  if (window.__hold) return;
  if (W.mode === 'title') {
    W.t += dt;
    const s = titleScene(W.t);
    cam.eye = s.eye;
    cam.tgt = s.tgt;
    cam.fov = s.fov;
    for (const e of W.horses)
      if (e !== W.ride) thinkHorse(e, dt);
      else {
        e.t += dt;
        relax(e, dt, { look: Math.sin(W.t * 0.3) * 0.3, up: 0.2 });
        e.v = 0;
      }
    W.pr.t += dt;
    W.parts.forEach((q) => {
      q.l -= dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
    });
    W.parts = W.parts.filter((q) => q.l > 0);
    cam.yaw = 2;
    wildTick();
    lookTick();
    wildStep(dt);
    ambient(dt);
    draw();
    return;
  }
  wildTick();
  update(dt);
  draw();
  UI.frame();
  music(dt, {
    reg: W.region ? W.region.id : 'home',
    v: W.ride ? W.ride.v : 0,
    high: G.p.y > 90,
    night: W.hour > 20 || W.hour < 5,
    rain: W.wx.rain,
    gust: W.wx.gust,
    sea: seaNear(dt),
  });
  if (raw < 0.2) {
    fpsA += raw;
    if (++fpsN === 50) {
      const ms = (fpsA / 50) * 1000;
      fpsA = fpsN = 0;
      if (!(G.opt && G.opt.q)) {
        if (ms > 25 && R.scale > 0.55) {
          R.scale = Math.max(0.5, R.scale * 0.85);
          quality();
        } else if (ms < 17.5 && R.scale < 1 && (UI.upT = (UI.upT || 0) + 1) > 8) {
          UI.upT = 0;
          R.scale = Math.min(1, R.scale * 1.12);
          quality();
        }
      }
    }
  }
}
async function boot() {
  const bar = $('bar'),
    note = $('loadnote'),
    say = (p, t) => {
      bar.style.width = p * 100 + '%';
      if (t) note.textContent = t;
    },
    tickle = () => new Promise((r) => setTimeout(r, 0));
  try {
    if (!initRender($('c'))) {
      note.textContent =
        'This game needs WebGL 2, which this browser does not offer. Try a current version of Chrome, Safari, Edge or Firefox.';
      return;
    }
    await tickle();
    for (const p of buildWorld()) {
      say(p * 0.62, p < 0.7 ? 'Raising the hills' : 'Painting the grass');
      await tickle();
    }
    say(0.66, 'Waking the horses');
    await tickle();
    for (const p of HORSE.build()) {
      say(0.66 + p * 0.1);
      await tickle();
    }
    say(0.76);
    await tickle();
    buildProps();
    say(0.84, 'Lighting the lamps');
    await tickle();
    for (const k in PEOPLE) {
      PM[k] = buildPerson(PEOPLE[k]);
      await tickle();
    }
    buildTools();
    buildCart();
    buildLoads();
    uploadWorld();
    chunkBounds();
    fixedWorld();
    say(0.93);
    await tickle();
    UI.makeMap();
    quality(true);
    watchScreen();
    begin(fresh());
    W.mode = 'title';
    const b = entOf(1);
    {
      let q = [-150, -36],
        far = -1;
      for (let i = 0; i < 160; i++) {
        const x = -190 + (i % 16) * 10,
          z = -120 + Math.floor(i / 16) * 16;
        let d = 40;
        nearProps(x + 1, z + 1, 40, STEER, (t, k, a, b, c, s, e) => {
          d = Math.min(d, e);
        });
        d -= Math.hypot(x, z) < 112 ? 50 : 0;
        d -= steepAt(x, z) * 14;
        if (d > far) {
          far = d;
          q = [x, z];
        }
      }
      b.x = q[0];
      b.z = q[1];
    }
    b.y = groundAt(b.x, b.z);
    b.yaw = -1.15;
    b.near = true;
    W.ride = b;
    look(b);
    b.blanket = 'check';
    W.pr.on = b;
    W.pr.an.ride = 1;
    W.hour = 7.9;
    G.p.x = b.x;
    G.p.z = b.z;
    G.p.y = b.y;
    b.d.blanket = 'check';
    look(b);
    $('poster').style.opacity = 0;
    W.fx = [b.x, b.y + 1, b.z];
    W.region = REGIONS[0];
    setupInput();
    setupKeep();
    say(1, '');
    requestAnimationFrame((t) => {
      last = t;
      loop(t);
    });
    let mine = loadLocal();
    const hot = window.claude && claude.hot && claude.hot.data;
    if (hot && hot.g) mine = hot.g;
    const go = (g) => {
      audioStart();
      $('title').classList.add('gone');
      setTimeout(() => $('title').remove(), 900);
      begin(g || { ...fresh(), opt: mine && mine.opt });
      setSound(!(G.opt && G.opt.mute));
      quality(true);
      $('hud').hidden = false;
      if (touchy) $('stick').classList.add('idle');
      if (!g) UI.tip('move', touchy ? 'Left thumb to move, right thumb to look around.' : 'WASD to move, drag to look, E to act.');
    };
    const menu = () => {
      $('load').hidden = true;
      $('start').hidden = false;
      $('start').innerHTML = mine
        ? `<button class="b" id="cont">Continue</button><button class="b ghost" id="fresh">New homestead</button><small>${mine.horses.length} horse${mine.horses.length === 1 ? '' : 's'}, homestead level ${mine.b.cottage}, ${(mine.dist / 1000).toFixed(1)} km ridden</small>`
        : '<button class="b" id="fresh">Ride out</button>';
      {
        const b = document.createElement('button');
        b.className = 'lnk';
        b.textContent = 'Load a backup';
        b.onclick = askCopy;
        $('start').append(b);
      }
      startWith = go;
      if (mine) $('cont').onclick = () => go(mine);
      let sure = 0;
      $('fresh').onclick = () => {
        if (mine && !sure) {
          sure = 1;
          $('fresh').textContent = 'Replace the saved homestead?';
          return;
        }
        go(null);
      };
    };
    menu();
    if (window.claude && claude.hot && claude.hot.snapshot) claude.hot.snapshot(() => (W.mode === 'title' ? {} : { g: snap() }));
    openCloud()
      .then((g) => {
        if (!g) return;
        if (W.mode === 'title') {
          if (!mine || g.at > mine.at) {
            mine = g;
            menu();
          }
        } else if (G.dist < g.dist - 200 && g.at > (loadLocal() || { at: 0 }).at - 6e5 && !G.tamed) {
          store.ready = false;
          UI.say('Maren', ['Wait. I found your old stable book, from another device. Shall we pick up where you left off?'], null, [
            [
              'Yes, load it',
              () => {
                store.ready = true;
                begin(g);
                setSound(!(G.opt && G.opt.mute));
                quality(true);
              },
            ],
            [
              'Keep this one',
              () => {
                store.ready = true;
              },
            ],
          ]);
        }
      })
      .catch(() => 0);
  } catch (e) {
    note.textContent = 'Something went wrong while loading: ' + (e.message || e).toString().slice(0, 200);
    console.error(e);
  }
}
boot();
