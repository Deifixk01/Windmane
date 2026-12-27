/* Keeps a copy of the game on the device, so it opens without a connection.
   Online, every file is fetched fresh, so whatever you change on GitHub shows up the next time the game is opened. */
const CACHE = 'windmane-e33246b710';
const FILES = [
  './',
  'css/base.css',
  'css/hud.css',
  'css/menu.css',
  'css/photo.css',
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
  'js/game/game.js',
  'js/game/life.js',
  'js/sound/audio.js',
  'js/sound/foley.js',
  'js/ui/album.js',
  'js/ui/ui.js',
  'js/world/bridges.js',
  'js/world/flora.js',
  'js/world/models.js',
  'js/world/world.js',
  'manifest.webmanifest',
];
const PATIENCE = 4000; // milliseconds to wait for the network before using the copy

let offlineUntil = 0; // after a failed start, take everything from the copy for a while so versions never mix

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith('windmane-') && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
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
  const cache = await caches.open(CACHE);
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

  if (!page && Date.now() < offlineUntil) {
    const found = await copy();
    if (found) return askAgain(found);
  }
  try {
    // ask the server whether the file has changed, rather than trust the browser's own short memory of it
    const fresh = await withTimeout(fetch(page ? request.url : request, { cache: 'no-cache' }), PATIENCE);
    if (fresh.ok) cache.put(request, fresh.clone());
    if (page) offlineUntil = 0;
    return askAgain(fresh);
  } catch (error) {
    if (page) offlineUntil = Date.now() + 60000;
    const found = await copy();
    if (found) return askAgain(found);
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const ours = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (ours || font) event.respondWith(answer(request));
});
