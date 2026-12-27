/* Keeps a copy of the game on the device, so it opens without a connection.
   Online, every file is fetched fresh, so whatever you change on GitHub shows up the next time the game is opened.
   The copy is only ever replaced as a whole, so an update that arrives in pieces cannot spoil it. */
const COPY = 'windmane-01f8e7fe4c';
const NEXT = 'windmane-next';
const FILES = [
  './',
  'css/base.css',
  'css/hud.css',
  'css/menu.css',
  'css/photo.css',
  'css/plan.css',
  'css/title.css',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'index.html',
  'js/animals/horse.js',
  'js/animals/wild.js',
  'js/app.js',
  'js/core/engine.js',
  'js/core/render.js',
  'js/game/data.js',
  'js/game/folk.js',
  'js/game/game.js',
  'js/game/life.js',
  'js/game/quests.js',
  'js/game/timber.js',
  'js/game/trove.js',
  'js/sound/audio.js',
  'js/sound/foley.js',
  'js/ui/album.js',
  'js/ui/keep.js',
  'js/ui/plan.js',
  'js/ui/ui.js',
  'js/world/bridges.js',
  'js/world/flora.js',
  'js/world/models.js',
  'js/world/port.js',
  'js/world/world.js',
  'js/world/yard.js',
  'manifest.webmanifest',
];
const PATIENCE = 4000; // milliseconds to wait for the page before using the copy
const FILE_PATIENCE = 15000; // and for each file after it: better to wait than to mix old files with new ones

let copyUntil = 0; // until then this opening is played from the copy, so versions never mix
let failed = false; // the page could not start with what it was given: use the copy next time

const fetchAll = (name, files, cache) => caches.open(name).then((box) => box.addAll(files.map((file) => new Request(file, { cache }))));

// a new version of this file waits until the game is closed before it takes over, so it never changes hands half way through loading
self.addEventListener('install', (event) => event.waitUntil(fetchAll(COPY, FILES, 'reload')));

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('windmane-') && name !== COPY).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// the game has started: bring the copy up to date with it. All or nothing: if one file does not come, the old copy stays
async function renew(files) {
  if (Date.now() < copyUntil || self.registration.installing || self.registration.waiting) return;
  await caches.delete(NEXT);
  await fetchAll(NEXT, [...new Set([...FILES, ...files].map((file) => new URL(file, self.registration.scope).href))], 'no-cache');
  const [next, copy] = await Promise.all([caches.open(NEXT), caches.open(COPY)]);
  await Promise.all((await next.keys()).map(async (request) => copy.put(request, await next.match(request))));
  await caches.delete(NEXT);
}

// js/app.js sends these
self.addEventListener('message', (event) => {
  if (event.data === 'failed') {
    failed = true;
    event.ports[0].postMessage('ok');
  } else if (event.data && event.data.started) event.waitUntil(renew(event.data.started).catch(() => caches.delete(NEXT)));
});

const withTimeout = (promise, ms) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('slow network')), ms);
    promise.then(
      (value) => (clearTimeout(timer), resolve(value)),
      (error) => (clearTimeout(timer), reject(error)),
    );
  });

// the browser must come back here every time, instead of holding on to a file for ten minutes as GitHub Pages suggests
const askAgain = (response) => {
  const headers = new Headers(response.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
};

async function answer(request) {
  const cache = await caches.open(COPY);
  const page = request.mode === 'navigate';
  const copy = () => cache.match(request, { ignoreSearch: true }).then((found) => found || (page ? cache.match('index.html') : undefined));

  // fonts never change: use the copy first
  if (new URL(request.url).origin !== self.location.origin) {
    const found = await copy();
    if (found) return found;
    const fresh = await fetch(request);
    if (fresh.ok || fresh.type === 'opaque') cache.put(request, fresh.clone());
    return fresh;
  }

  if (page) {
    copyUntil = failed ? Date.now() + 60000 : 0;
    failed = false;
  }
  if (Date.now() < copyUntil) {
    const found = await copy();
    if (found) return askAgain(found);
  }
  try {
    // ask the server whether the file has changed, rather than trust the browser's own short memory of it
    const fresh = await withTimeout(fetch(page ? request.url : request, { cache: 'no-cache' }), page ? PATIENCE : FILE_PATIENCE);
    if (fresh.ok || !(await copy())) return askAgain(fresh);
  } catch (error) {
    if (!(await copy())) throw error;
  }
  if (page) copyUntil = Date.now() + 60000;
  return askAgain(await copy());
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const ours = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (ours || font) event.respondWith(answer(request));
});
