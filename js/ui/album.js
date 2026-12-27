'use strict';
/* album.js — photo mode, the album, the herd book, and the rider's wardrobe. */

/* ---------- herd book ---------- one entry for every coat and marking of every breed, and one for each legend */
const BOOK = (() => {
  const L = [];
  for (const b in BREEDS) {
    for (const c of BREEDS[b].coats) L.push({ k: `c:${b}:${c}`, b, c, p: 0, n: COATS[c].n });
    for (const p in BREEDS[b].pats)
      L.push({ k: `p:${b}:${p}`, b, c: BREEDS[b].coats[0], p: +p, n: PATTERNS[p].trim().replace(/^./, (m) => m.toUpperCase()) });
  }
  for (const l in LEGENDS) L.push({ k: 'l:' + l, l, n: LEGENDS[l].n });
  return L;
})();
const BOOKM = [
  [8, { bits: 60, carrot: 4 }],
  [18, { bits: 120, sunroot: 2 }],
  [30, { bits: 200, leather: 8, frostbloom: 6 }],
  [42, { bits: 320, sunroot: 5, iron: 10 }],
  [BOOK.length, { bits: 800, sunroot: 12 }],
];
const bookDone = () => BOOK.reduce((a, e) => a + ((G.book[e.k] || 0) > 1 ? 1 : 0), 0);
/* lv: 1 seen, 2 photographed, 3 tamed. Kept as bits, so a photo is still worth taking of a horse you own */
function noteBook(d, lv, quiet) {
  if (!G || !G.book || (d.foal && d.foal.wild)) return 0;
  const bit = [0, 1, 2, 4][lv],
    K = d.leg ? ['l:' + d.leg] : ['c:' + d.breed + ':' + d.coat.key, ...(d.coat.ov ? ['p:' + d.breed + ':' + d.coat.ov] : [])];
  let fresh = 0;
  const T = [];
  for (const k of K) {
    const e = BOOK.find((e) => e.k === k);
    if (!e) continue;
    const o = G.book[k] || 0;
    if (!(o & bit)) {
      G.book[k] = o | bit | 1;
      if (lv > 1) {
        fresh++;
        if (o < 2) T.push(e);
      }
    }
  }
  if (T.length && !quiet)
    UI.toast(`Herd book: ${T[0].l ? T[0].n : `${BREEDS[T[0].b].n}, ${T.map((e) => e.n.toLowerCase()).join(' and ')}`}`);
  if (lv > 1) {
    const n = bookDone();
    while (G.bookN < BOOKM.length && n >= BOOKM[G.bookN][0]) {
      const [m, r] = BOOKM[G.bookN++];
      for (const k in r) give(k, r[k], quiet);
      if (!quiet) UI.banner(`${m} entries in the herd book`, 'A parcel came from the breeders’ society.');
    }
  }
  return fresh;
}
function lookAround() {
  for (const e of W.horses) if (e.wild && Math.hypot(e.x - G.p.x, e.z - G.p.z) < 34) noteBook(e.d, 1);
}

/* ---------- photo mode ---------- */
const FILT = {
  plain: ['Plain', []],
  golden: [
    'Golden',
    [
      ['sepia', 0.3],
      ['saturate', 1.28],
      ['brightness', 1.05],
    ],
  ],
  faded: [
    'Faded',
    [
      ['saturate', 0.72],
      ['contrast', 0.86],
      ['brightness', 1.1],
    ],
  ],
  vivid: [
    'Vivid',
    [
      ['saturate', 1.42],
      ['contrast', 1.08],
    ],
  ],
  dusk: [
    'Dusk',
    [
      ['hue-rotate', -16],
      ['saturate', 0.92],
      ['brightness', 0.9],
      ['contrast', 1.08],
    ],
  ],
  ink: [
    'Ink',
    [
      ['grayscale', 1],
      ['contrast', 1.22],
      ['brightness', 1.05],
    ],
  ],
  sepia: [
    'Old print',
    [
      ['sepia', 0.86],
      ['contrast', 0.95],
    ],
  ],
};
const cssF = (f) => FILT[f][1].map(([n, v]) => `${n}(${v}${n === 'hue-rotate' ? 'deg' : ''})`).join(' ') || 'none';
/* the same filters worked out as one matrix, because not every browser can filter a canvas */
function filterMat(f) {
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1],
    O = [0, 0, 0];
  const mul = (A, o) => {
    const R_ = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R_.push(A[i * 3] * M[j] + A[i * 3 + 1] * M[3 + j] + A[i * 3 + 2] * M[6 + j]);
    O = [0, 1, 2].map((i) => A[i * 3] * O[0] + A[i * 3 + 1] * O[1] + A[i * 3 + 2] * O[2] + o);
    M = R_;
  };
  const sat = (s) => [
      0.213 + 0.787 * s,
      0.715 - 0.715 * s,
      0.072 - 0.072 * s,
      0.213 - 0.213 * s,
      0.715 + 0.285 * s,
      0.072 - 0.072 * s,
      0.213 - 0.213 * s,
      0.715 - 0.715 * s,
      0.072 + 0.928 * s,
    ],
    id = (k) => [k, 0, 0, 0, k, 0, 0, 0, k];
  for (const [n, v] of FILT[f][1]) {
    if (n === 'brightness') mul(id(v), 0);
    else if (n === 'contrast') mul(id(v), 127.5 * (1 - v));
    else if (n === 'saturate') mul(sat(v), 0);
    else if (n === 'grayscale') mul(sat(1 - v), 0);
    else if (n === 'sepia') {
      const k = 1 - v;
      mul(
        [
          0.393 + 0.607 * k,
          0.769 - 0.769 * k,
          0.189 - 0.189 * k,
          0.349 - 0.349 * k,
          0.686 + 0.314 * k,
          0.168 - 0.168 * k,
          0.272 - 0.272 * k,
          0.534 - 0.534 * k,
          0.131 + 0.869 * k,
        ],
        0,
      );
    } else {
      const a = (v * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      mul(
        [
          0.213 + c * 0.787 - s * 0.213,
          0.715 - c * 0.715 - s * 0.715,
          0.072 - c * 0.072 + s * 0.928,
          0.213 - c * 0.213 + s * 0.143,
          0.715 + c * 0.285 + s * 0.14,
          0.072 - c * 0.072 - s * 0.283,
          0.213 - c * 0.213 - s * 0.787,
          0.715 - c * 0.715 + s * 0.715,
          0.072 + c * 0.928 + s * 0.072,
        ],
        0,
      );
    }
  }
  return { M, O };
}
function applyFilter(x, w, h, f) {
  if (!FILT[f][1].length) return;
  const im = x.getImageData(0, 0, w, h),
    d = im.data,
    { M, O } = filterMat(f);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i],
      g = d[i + 1],
      b = d[i + 2];
    d[i] = M[0] * r + M[1] * g + M[2] * b + O[0];
    d[i + 1] = M[3] * r + M[4] * g + M[5] * b + O[1];
    d[i + 2] = M[6] * r + M[7] * g + M[8] * b + O[2];
  }
  x.putImageData(im, 0, 0);
}

function startPhoto() {
  if (W.mode !== 'play' || W.race || UI.talking) return;
  UI.close();
  const p = G.p,
    e = W.ride;
  W.mode = 'photo';
  W.lasso = null;
  In.mx = In.my = 0;
  W.ph = {
    hour: W.hour,
    yaw: cam.yaw,
    pitch: cam.pitch,
    d: Math.max(3, Math.min(cam.dd, 8)),
    h: 0,
    f: 'plain',
    card: 0,
    pose: '',
    x: p.x,
    y: p.y + (e ? 1.7 * e.sc : 1.3),
    z: p.z,
  };
  W.camFn = photoCam;
  $('hud').hidden = true;
  $('stick').hidden = true;
  $('photo').hidden = false;
  $('notes').classList.add('off');
  $('phFlash').classList.remove('on');
  UI.photoUI();
  snd('step');
}
function endPhoto() {
  const q = W.ph;
  W.mode = 'play';
  W.hour = q.hour;
  W.camFn = null;
  W.ph = null;
  const e = trickHorse();
  if (e) {
    for (const k of XTRA) e.an[k] = 0;
    e.an.pitch = 0;
  }
  W.pr.an.arm = 0;
  $('c').style.filter = '';
  $('photo').hidden = $('phCard').hidden = true;
  if (shot) shot.open = false;
  $('hud').hidden = false;
  $('stick').hidden = false;
  $('notes').classList.remove('off');
  cam.dd = 6.5;
  UI.dirty = 1;
}
function photoCam() {
  const q = W.ph,
    cp = Math.cos(cam.pitch),
    f = [Math.sin(cam.yaw) * cp, -Math.sin(cam.pitch), Math.cos(cam.yaw) * cp],
    T = [q.x, q.y + q.h, q.z];
  let D = q.d;
  const ex = T[0] - f[0] * D,
    ez = T[2] - f[2] * D,
    ey = Math.max(T[1] - f[1] * D, hAt(ex, ez) + 0.25, 0.25);
  cam.eye = [ex, ey, ez];
  const tall = SCR.h > SCR.w;
  cam.tgt = [T[0] + f[0] * 2, T[1] + f[1] * 2 - (tall ? 0.1 : 0.05) * D, T[2] + f[2] * 2];
  cam.fov = tall ? 1.0 : 0.8;
  W.fx = T;
}
/* everything but the camera is frozen; poses are held for the picture */
function photoStep(dt) {
  const q = W.ph,
    e = trickHorse(),
    A = W.pr.an;
  if (!e) {
    A.arm = damp(A.arm, q.pose === 'wave' ? 1 : 0, 10, dt);
    return;
  }
  const n = q.pose,
    a = Math.atan2(cam.eye[0] - e.x, cam.eye[2] - e.z),
    to = clamp(angDiff(e.yaw, a), -1.1, 1.1);
  if (!e.do) {
    ease(e, 'bow', n === 'bow' ? 1 : 0, 9, dt);
    ease(e, 'lie', n === 'lie' && !W.ride ? 1 : 0, 9, dt);
    ease(e, 'pia', n === 'dance' ? 1 : 0, 9, dt);
    e.an.pitch = damp(e.an.pitch, n === 'rear' ? 0.44 : 0, 9, dt);
    if (n) {
      e.an.look = damp(e.an.look, n === 'look' ? to * 0.8 : 0, 9, dt);
      e.an.up = damp(e.an.up, n === 'look' ? 0.55 : n === 'rear' ? 0.5 : 0.1, 9, dt);
      e.an.graze = damp(e.an.graze, 0, 9, dt);
    }
  }
  A.lean = damp(A.lean, n === 'rear' && W.ride ? 0.42 : 0, 9, dt);
  A.arm = damp(A.arm, n === 'wave' ? 1 : 0, 10, dt);
  if (n === 'look' || n === 'wave')
    A.look = damp(A.look, clamp(angDiff(W.pr.yaw, Math.atan2(cam.eye[0] - G.p.x, cam.eye[2] - G.p.z)), -1, 1), 9, dt);
}
/* which horses are properly in the frame */
function framed() {
  const V = W.VP,
    L = [];
  if (!V) return L;
  for (const e of W.horses) {
    const x = e.x,
      y = e.y + 1.25 * e.sc,
      z = e.z,
      w = V[3] * x + V[7] * y + V[11] * z + V[15];
    if (w < 0.5 || w > 48) continue;
    const X = (V[0] * x + V[4] * y + V[8] * z + V[12]) / w,
      Y = (V[1] * x + V[5] * y + V[9] * z + V[13]) / w;
    if (Math.abs(X) > 0.86 || Math.abs(Y) > 0.86) continue;
    let hid = 0;
    for (let i = 1; i < 7; i++) {
      const t = i / 7,
        h = Math.max(hAt(lerp(cam.eye[0], x, t), lerp(cam.eye[2], z, t)));
      if (h > lerp(cam.eye[1], y, t)) hid = 1;
    }
    if (!hid) L.push({ e, w });
  }
  return L.sort((a, b) => a.w - b.w);
}
const ALB = 'windmane-album';
let album = null,
  shot = null;
const albumLoad = () => {
  if (!album) {
    try {
      album = JSON.parse(localStorage.getItem(ALB)) || [];
    } catch (e) {
      album = [];
    }
  }
  return album;
};
function albumSave() {
  while (album.length) {
    try {
      localStorage.setItem(ALB, JSON.stringify(album));
      return true;
    } catch (e) {
      album.pop();
    }
  }
  try {
    localStorage.removeItem(ALB);
  } catch (e) {}
  return false;
}
/* if a picture fails, say so and leave the shutter ready for another go */
function takePhoto() {
  try {
    snapPhoto();
  } catch (e) {
    console.warn('photo', e.message);
    if (shot) shot.open = false;
    $('phCard').hidden = true;
    resize();
    const n = $('notes').classList;
    n.remove('off');
    UI.toast('That picture did not come out. Try again.');
    setTimeout(() => n.toggle('off', W.mode === 'photo'), 3600);
  }
}
function snapPhoto() {
  const q = W.ph;
  if (!q || (shot && shot.open)) return;
  resize();
  const cv = $('c'),
    k = Math.min(1600 / Math.max(SCR.w, SCR.h), 3),
    w = Math.round(SCR.w * k),
    h = Math.round(SCR.h * k);
  photoCam();
  const L = (draw(), framed());
  cv.width = w;
  cv.height = h;
  draw();
  const o = document.createElement('canvas'),
    m = q.card ? Math.round(w * 0.045) : 0,
    foot = q.card ? Math.round(Math.max(w, h) * 0.075) : 0;
  o.width = w + m * 2;
  o.height = h + m + (foot || 0);
  const x = o.getContext('2d', { willReadFrequently: true });
  x.drawImage(cv, 0, 0);
  applyFilter(x, w, h, q.f);
  if (m) {
    const t = document.createElement('canvas');
    t.width = w;
    t.height = h;
    t.getContext('2d').drawImage(o, 0, 0);
    x.fillStyle = '#fbf4e2';
    x.fillRect(0, 0, o.width, o.height);
    x.drawImage(t, m, m);
  }
  resize();
  draw();
  const first = L.find((q) => q.e.wild && q.w < 20) || L[0],
    who = first ? first.e : null,
    cap = who ? `${who.wild ? (who.d.leg ? who.d.name : who.d.bn) : who.d.name}, ${W.region.name}` : W.region.name;
  if (m) {
    const dt = `${SEASONS[W.wx.si]}, day ${G.days + 1}`,
      y = m + h + foot * 0.52;
    x.fillStyle = '#17343a';
    x.textBaseline = 'middle';
    x.font = `700 ${Math.round(foot * 0.24)}px "Alegreya Sans",sans-serif`;
    const dw = x.measureText(dt).width;
    let fs = foot * 0.54;
    const f = () => (x.font = `600 ${Math.round(fs)}px "Grenze Gotisch",Georgia,serif`);
    f();
    while (x.measureText(cap).width > w - dw - foot * 0.4 && fs > 9) {
      fs *= 0.94;
      f();
    }
    x.fillText(cap, m, y);
    x.font = `700 ${Math.round(foot * 0.24)}px "Alegreya Sans",sans-serif`;
    x.textAlign = 'right';
    x.fillText(dt, m + w, y);
  }
  let news = 0;
  for (const { e } of L.slice(0, 5)) news += noteBook(e.d, 2);
  if (L.length) ev('photo');
  if (news) ev('photo:new', news);
  snd('camera');
  $('phFlash').classList.remove('on');
  void $('phFlash').offsetWidth;
  $('phFlash').classList.add('on');
  const s = 720 / Math.max(o.width, o.height),
    th = document.createElement('canvas');
  th.width = Math.round(o.width * s);
  th.height = Math.round(o.height * s);
  const tx = th.getContext('2d');
  tx.imageSmoothingQuality = 'high';
  tx.drawImage(o, 0, 0, th.width, th.height);
  albumLoad().unshift({ d: th.toDataURL('image/jpeg', 0.82), c: cap, s: `${SEASONS[W.wx.si]}, day ${G.days + 1}`, t: now() });
  album.length = Math.min(album.length, 16);
  const kept = albumSave();
  shot = { open: true, cap, blob: null, url: album.length ? album[0].d : th.toDataURL('image/jpeg', 0.82) };
  o.toBlob(
    (b) => {
      shot.blob = b;
    },
    'image/jpeg',
    0.93,
  );
  $('phImg').src = shot.url;
  $('phImg').className = q.card ? 'card' : '';
  $('phCap').textContent = cap + (kept ? '' : '. No room in this browser to keep it');
  $('phNew').textContent = news ? (news > 1 ? `${news} new herd book entries` : 'New in the herd book') : '';
  $('phCard').hidden = false;
  save();
}
const slug = (t) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'photo';
let saving = 0;
async function savePhoto(blob, cap) {
  if (!blob || saving) return;
  const name = `windmane-${slug(cap)}.jpg`;
  if (window.claude && claude.use) {
    const d = await claude.use('downloads');
    if (!d) return UI.shout('Saving pictures is not available here. Press and hold the picture instead.');
    try {
      await d.save({ filename: name, data: blob });
      UI.shout('Saved');
    } catch (e) {
      UI.shout(
        {
          declined: 'Not saved',
          rate_limited: 'One moment, then try again',
          host_unavailable: 'This app cannot save files. Open the game in a browser to save pictures.',
        }[e && e.code] || 'That did not work. Press and hold the picture to save it.',
      );
    }
    return;
  }
  try {
    const f = new File([blob], name, { type: 'image/jpeg' });
    if (touchy && navigator.canShare && navigator.canShare({ files: [f] })) {
      saving = 1;
      await navigator.share({ files: [f] });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
  } finally {
    saving = 0;
    rightPage();
    wake();
  }
  if (navigator.standalone) return UI.shout('Press and hold the picture to save it.');
  outsideSave(blob, name);
}
/* only used when the game is hosted as an ordinary web page */
function outsideSave(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const dataBlob = (u) => {
  const [h, b] = u.split(','),
    s = atob(b),
    a = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return new Blob([a], { type: 'image/jpeg' });
};

/* ---------- the wardrobe ---------- */
const riderPal = (L) => ({
  trousers: L.leg,
  boots: '#6e4630',
  glove: '#8a5a3a',
  skin: L.skin,
  hair: L.hair,
  hs: L.hs,
  hat: L.hk === 'none' ? null : L.hat,
  hk: L.hk === 'wide' ? '' : L.hk,
  band: L.band,
  shirt: L.top === 'shirt' ? L.c1 : L.top === 'vest' ? L.c2 : '#efe4cb',
  trim: L.top === 'shirt' ? null : L.top === 'vest' ? L.c1 : L.c2,
  poncho: L.top === 'poncho' ? L.c1 : null,
  scarf: L.band,
  coat: L.top === 'coat' ? L.c1 : null,
});
let dressed = '';
function dressRider() {
  const k = JSON.stringify(G.look);
  if (k === dressed) return;
  dressed = k;
  PM.rider = buildPerson(riderPal(G.look));
  if (W.pr) W.pr.m = PM.rider;
}
function riderPic(w = 260, hh = 340) {
  const p = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      v: 0,
      ph: 0,
      t: 1,
      an: { sneak: 0, stoop: 0, lean: 0, twist: 0, roll: 0, look: 0.12, nod: 0, ride: 0, rein: 0, reach: 0, arm: 0, act: 0, jump: 0 },
      m: PM.rider,
    },
    b = posePerson(p, new Float32Array(24 * 16)),
    a = UI.wturn ? Math.PI + 0.5 : 0.5,
    D = 3.7,
    ey = [Math.sin(a) * D, 1.35, Math.cos(a) * D],
    VP = M4.mul(M4.persp(0.56, w / hh, 0.1, 30), M4.look(ey, [0, 0.96, 0]));
  return toCanvas(w, hh, () => {
    const P = R.P.skin.use(STUDIO(VP, ey));
    P.set({ uB: b });
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(p.m.vao);
    gl.drawElements(gl.TRIANGLES, p.m.n, p.m.t, 0);
  }).toDataURL();
}
