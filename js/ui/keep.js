'use strict';
/* keep.js — a copy of your homestead to put somewhere safe: a file, or a code to paste. Loading one shows you what is in it first, and can be undone. */

const SPARE = 'windmane-save-old',
  KEPT = 'windmane-backup-at',
  NUDGED = 'windmane-backup-asked',
  WEEK = 6048e5;
const peek = (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  stow = (k, v) => {
    try {
      v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
      return true;
    } catch (e) {
      return false;
    }
  };
/* a short fingerprint, so that half a code or a damaged file is noticed */
const printOf = (s) => {
  let a = 0x811c9dc5,
    b = 0x1505;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = (Math.imul(b, 33) + c) >>> 0;
  }
  return a.toString(36) + b.toString(36);
};
const to64 = (u) => {
    let s = '';
    for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return btoa(s);
  },
  from64 = (t) => {
    const s = atob(t),
      u = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    return u;
  };
const through = async (u, way) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(way)).arrayBuffer());
const aboutSave = (g) =>
  `Homestead level ${g.b.cottage}, ${g.horses.length} horse${g.horses.length === 1 ? '' : 's'}, ${(g.dist / 1000).toFixed(1)} km ridden`;
const dayOf = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }),
  agoOf = (t) => {
    const d = Math.floor((now() - t) / 864e5);
    return d < 1 ? 'today' : d < 2 ? 'yesterday' : `${d} days ago`;
  };

/* ---------- writing one ---------- */
const copyNow = (pics) =>
  JSON.stringify({ v: 1, at: now(), g: W.mode === 'title' ? loadLocal() : snap(), ...(pics ? { album: albumLoad() } : {}) });
/* the file is plain: a few lines for people, then everything the game needs */
function backupText() {
  const j = copyNow(true),
    g = JSON.parse(j).g;
  return `Windmane backup\n${aboutSave(g)}. Saved ${dayOf(now())}.\nTo bring it back, open Windmane, go to Settings and choose "Load a backup".\nPlease leave everything below this line as it is.\n\nWM1j.${printOf(j)}.${j}`;
}
/* the code is squeezed small enough to paste into a note. It leaves the pictures out */
async function backupCode() {
  const j = copyNow(false),
    u = new TextEncoder().encode(j);
  let k = 'p',
    b = u;
  try {
    b = await through(u, new CompressionStream('deflate-raw'));
    k = 'z';
  } catch (e) {
    b = u;
    k = 'p';
  }
  return `WM1${k}.${printOf(j)}.${to64(b)}.`;
}
/* hands a file over in whichever way this device allows. 'ok', 'stop' if the player changed their mind, or 'no' */
async function giveFile(text, name) {
  if (window.claude && claude.use) {
    const d = await claude.use('downloads');
    if (!d) return 'no';
    try {
      await d.save({ filename: name, data: text });
      return 'ok';
    } catch (e) {
      return e && e.code === 'declined' ? 'stop' : 'no';
    }
  }
  let shared = 0;
  try {
    const f = new File([text], name, { type: 'text/plain' });
    if (touchy && navigator.canShare && navigator.canShare({ files: [f] })) {
      shared = 1;
      await navigator.share({ files: [f] });
      return 'ok';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'stop';
  } finally {
    if (shared) {
      rightPage();
      wake();
    }
  }
  if (navigator.standalone) return 'no';
  outsideSave(new Blob([text], { type: 'text/plain' }), name);
  return 'ok';
}
let keeping = 0;
async function backupFile() {
  if (keeping) return;
  keeping = 1;
  try {
    const r = await giveFile(backupText(), `windmane-backup-${new Date().toISOString().slice(0, 10)}.txt`);
    if (r === 'ok') {
      stow(KEPT, String(now()));
      keepNote('Backed up. Keep the file in Files, in iCloud Drive or in an email to yourself.');
    } else if (r === 'no') keepNote('This app cannot save files. Copy a backup code instead.');
  } finally {
    keeping = 0;
  }
}
/* worked out as soon as Settings opens, because a phone only lets a tap copy what is ready */
const Kp = { code: '', at: 0, got: null };
const readyCode = () => {
  Kp.code = '';
  backupCode().then((c) => {
    Kp.code = c;
  });
};
async function copyCode() {
  const c = Kp.code || (await backupCode()),
    T = $('kpOut');
  let ok = false;
  try {
    await navigator.clipboard.writeText(c);
    ok = true;
  } catch (e) {
    ok = false;
  }
  if (T) {
    T.hidden = false;
    T.value = c;
    if (!ok) {
      T.focus();
      T.setSelectionRange(0, c.length);
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      if (ok) T.blur();
    }
  }
  if (ok) stow(KEPT, String(now()));
  keepNote(
    ok
      ? 'Copied. Paste it into Notes or a message to yourself. It holds everything but your pictures.'
      : 'Press and hold the code, choose Select All, then Copy.',
  );
}
const keepNote = (t) => {
  const e = $('kpNote');
  if (e && UI.isOpen) e.textContent = t;
  else UI.toast(t);
};

/* ---------- reading one ---------- */
/* a file can come from anywhere, so nothing in it is allowed to look like part of the page */
function plain(v, key, depth = 0) {
  if (depth > 12) return null;
  if (typeof v === 'string') return key === 'name' ? v.slice(0, 14) : v.replace(/[<>"&`]/g, '').slice(0, 400);
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (Array.isArray(v)) return v.slice(0, 3000).map((x) => plain(x, key, depth + 1));
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) if (/^[\w:+-]{1,40}$/.test(k) && k !== '__proto__') o[k] = plain(v[k], k, depth + 1);
    return o;
  }
  return typeof v === 'boolean' ? v : null;
}
/* the homestead in a backup, or a plain sentence saying what is wrong with it */
async function readCopy(text) {
  const t = String(text || '');
  let m = /WM1j\.([a-z0-9]+)\.(\{[\s\S]*\})\s*$/.exec(t),
    j = '',
    sum = '';
  if (m) {
    sum = m[1];
    j = m[2];
  } else {
    m = /WM1([zp])\.([a-z0-9]+)\.([A-Za-z0-9+/=\s]+)(\.?)/.exec(t);
    if (!m)
      throw new Error(/WM1|Windmane backup/.test(t) ? 'That backup is damaged. Part of it is missing.' : 'That is not a Windmane backup.');
    if (!m[4]) throw new Error('That code is cut short. Copy it again, right to the full stop at the end.');
    sum = m[2];
    try {
      let u = from64(m[3].replace(/\s+/g, ''));
      if (m[1] === 'z') {
        if (typeof DecompressionStream === 'undefined') throw new Error('old');
        u = await through(u, new DecompressionStream('deflate-raw'));
      }
      j = new TextDecoder().decode(u);
    } catch (e) {
      throw new Error(
        e.message === 'old' ? 'This browser is too old to read a code. Use a backup file instead.' : 'That code is damaged. Copy it again.',
      );
    }
  }
  if (printOf(j) !== sum) throw new Error('That backup is damaged. Try another copy of it.');
  let d;
  try {
    d = JSON.parse(j);
  } catch (e) {
    throw new Error('That backup is damaged. Try another copy of it.');
  }
  const g = d && plain(d.g);
  if (!g || g.v !== 1 || !g.b || !Array.isArray(g.horses) || !g.horses.length || !g.p || !g.inv)
    throw new Error('There is no homestead in that backup.');
  if (
    g.horses.length > 80 ||
    g.horses.some((h) => !h || !HORSE.KIND[h.kind] || !TRAITS[h.trait] || !h.coat || !/^#[0-9a-f]{6}$/i.test(h.coat.a) || !h.s || !h.cap) ||
    Object.keys(BUILD).some((k) => g.b[k] !== undefined && !(g.b[k] >= 0 && g.b[k] < BUILD[k].t.length))
  )
    throw new Error('That backup comes from a newer Windmane than this one. Update the game first.');
  const album = Array.isArray(d.album)
    ? d.album
        .filter((a) => a && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(a.d))
        .slice(0, 16)
        .map((a) => ({ d: a.d, c: String(a.c || '').slice(0, 80), s: String(a.s || '').slice(0, 40), t: +a.t || 0 }))
    : null;
  return { at: +d.at || g.at || now(), g, album };
}
/* the window that asks for one, on the title picture as well as in Settings */
function askCopy() {
  Kp.got = null;
  const E = $('keep');
  E.hidden = false;
  $('kpAsk').hidden = false;
  $('kpShow').hidden = true;
  $('kpC').value = '';
  $('kpF').value = '';
  $('kpSay').textContent = '';
  $('kpGo').disabled = true;
}
function shutCopy() {
  $('keep').hidden = true;
  Kp.got = null;
  rightPage();
}
async function tryCopy(text) {
  $('kpSay').textContent = 'Reading it';
  try {
    const c = (Kp.got = await readCopy(text)),
      mine = W.mode === 'title' ? loadLocal() : G;
    $('kpAsk').hidden = true;
    $('kpShow').hidden = false;
    $('kpWhat').textContent =
      `${aboutSave(c.g)}. Saved ${dayOf(c.at)}.${c.album && c.album.length ? ` With ${c.album.length} picture${c.album.length === 1 ? '' : 's'}.` : ''}`;
    $('kpMine').textContent = mine
      ? `It takes the place of the one here: ${aboutSave(mine)[0].toLowerCase() + aboutSave(mine).slice(1)}. You can undo this in Settings.`
      : '';
    $('kpSay').textContent = '';
    if (document.activeElement) document.activeElement.blur();
  } catch (e) {
    $('kpSay').textContent = e.message || 'That did not work. Try again.';
  }
}
let startWith = null;
/* puts a homestead in place of the one here, and keeps the old one to go back to */
function takeSave(g) {
  const was = W.mode === 'title' ? peek(KEY) : JSON.stringify(snap());
  if (was) stow(SPARE, was);
  if (W.plan) endPlan();
  if (UI.isOpen) UI.close();
  if (W.mode === 'title') startWith(g);
  else {
    begin(g);
    setSound(!(G.opt && G.opt.mute));
    quality(true);
  }
  save(true);
}
function useCopy() {
  const c = Kp.got;
  if (!c) return;
  if (c.album && c.album.length) {
    const A = albumLoad(),
      have = new Set(A.map((a) => a.d));
    album = [...A, ...c.album.filter((a) => !have.has(a.d))].sort((a, b) => b.t - a.t).slice(0, 16);
    albumSave();
  }
  shutCopy();
  takeSave(c.g);
  UI.toast('Backup loaded. Welcome home.');
}
const spareSave = () => {
  try {
    const s = JSON.parse(peek(SPARE));
    return s && s.v === 1 && s.b && s.horses ? s : null;
  } catch (e) {
    return null;
  }
};
function swapBack() {
  const s = spareSave();
  if (!s) return;
  takeSave(s);
  UI.toast('Your earlier homestead is back.');
}

/* ---------- in the menus ---------- */
function keepHTML() {
  const t = +peek(KEPT) || 0,
    s = spareSave();
  readyCode();
  return `<h3 class="hh">Backup</h3><p>${store.ready ? 'Your homestead is saved to your Claude account. A backup also lets you move it to another copy of the game.' : 'Your homestead lives only on this device, and deleting the Home Screen icon deletes it. A backup keeps it safe, and moves it to a new phone.'}</p><p class="note" id="kpNote" role="status">${t ? `Last backup: ${agoOf(t)}.` : 'No backup yet.'}</p><div class="row">${btn('Save a backup file', 'bkfile')}${btn('Copy a backup code', 'bkcode', { c: 'ghost' })}${btn('Load a backup', 'bkload', { c: 'ghost' })}</div><textarea id="kpOut" readonly hidden rows="3" aria-label="Your backup code"></textarea>${s ? `<div class="line"><span>Before the last backup you loaded<small>${esc(aboutSave(s))}</small></span>${btn(UI.sure === 'spare' ? 'Yes, go back' : 'Go back to it', 'bkspare', { c: UI.sure === 'spare' ? 'red sm' : 'ghost sm' })}</div>` : ''}`;
}
/* once the homestead has grown, and at most once a week, a quiet word about backups */
function keepNudge() {
  if (store.ready || W.mode !== 'play' || UI.isOpen || UI.talking || W.t < 420 || !G || (G.b.cottage < 2 && G.horses.length < 4)) return;
  const t = Math.max(+peek(KEPT) || 0, +peek(NUDGED) || 0);
  if (now() - t < WEEK) return;
  stow(NUDGED, String(now()));
  UI.toast('Your homestead is only saved on this device. Settings can make a backup.');
}
/* ask the browser not to clear the save when space runs short */
function holdOn() {
  try {
    if (
      navigator.storage &&
      navigator.storage.persist &&
      (navigator.standalone || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches)
    )
      navigator.storage.persist();
  } catch (e) {}
}
function setupKeep() {
  Object.assign(DO, KEEPDO);
  $('kpF').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (f.size > 4e7) {
      $('kpSay').textContent = 'That file is too big to be a Windmane backup.';
      return;
    }
    try {
      tryCopy(await f.text());
    } catch (_) {
      $('kpSay').textContent = 'That file could not be opened.';
    }
  });
  $('kpC').addEventListener('input', () => {
    $('kpGo').disabled = !$('kpC').value.trim();
    $('kpSay').textContent = '';
  });
  holdOn();
}
const KEEPDO = {
  bkfile() {
    backupFile();
  },
  bkcode() {
    copyCode();
  },
  bkload() {
    askCopy();
  },
  bkspare() {
    if (UI.sure !== 'spare') {
      UI.sure = 'spare';
      return UI.draw();
    }
    UI.sure = null;
    swapBack();
  },
  kpgo() {
    tryCopy($('kpC').value);
  },
  kpx() {
    shutCopy();
  },
  kpuse() {
    useCopy();
  },
};
