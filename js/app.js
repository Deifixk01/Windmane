'use strict';
/* app.js — what makes the page a web app: a copy for playing offline, a request to keep the save safe, and a way back if an update arrives in pieces. */
(() => {
  const worker = 'serviceWorker' in navigator && location.protocol.startsWith('http') ? navigator.serviceWorker : null;
  if (worker) addEventListener('load', () => worker.register('sw.js').catch(() => 0));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);

  const $id = (id) => document.getElementById(id);
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const files = () =>
    [...document.querySelectorAll('script[src], link[rel=stylesheet], link[rel=manifest], link[rel~=icon], link[rel=apple-touch-icon]')]
      .map((tag) => tag.src || tag.href)
      .filter((url) => url.startsWith(location.origin));

  // what went wrong last time, kept across one reload
  const NOTE = 'windmane-again';
  const recall = () => {
    try {
      const note = JSON.parse(sessionStorage.getItem(NOTE));
      return note && Date.now() - note.at < 60000 ? note : null;
    } catch (error) {
      return null;
    }
  };
  const remember = (note) => {
    try {
      sessionStorage.setItem(NOTE, JSON.stringify({ ...note, at: Date.now() }));
    } catch (error) {
      /* no storage: recall() finds nothing, and the page is not opened again */
    }
    return !!recall();
  };

  // files the site itself does not have, such as one that was not uploaded
  const missing = async () => {
    const lost = [];
    const ask = (url) =>
      fetch(url, { method: 'HEAD', cache: 'no-store' }).then(
        (reply) => reply.status === 404 && lost.push(url),
        () => 0,
      );
    await Promise.race([Promise.all(files().map(ask)), wait(5000)]);
    return lost.map((url) => url.replace(new URL('.', location.href).href, ''));
  };

  // sw.js says whether it has a copy to fall back on
  const useCopy = () =>
    new Promise((resolve) => {
      if (!worker || !worker.controller) return resolve(false);
      const line = new MessageChannel();
      line.port1.onmessage = () => resolve(true);
      worker.controller.postMessage('failed', [line.port2]);
      setTimeout(() => resolve(false), 600);
    });

  const cannotStart = async () => {
    const lost = await missing();
    if (!recall()) {
      const copy = await useCopy();
      if (remember({ copy, lost })) return location.reload();
    }
    $id('loadnote').textContent = lost.length
      ? `The game cannot start, because these files are missing from the site: ${lost.join(', ')}.`
      : 'Part of the game did not arrive. Check your connection.';
    const button = document.createElement('button');
    button.className = 'b';
    button.style.cssText = 'display:block;margin:14px auto 0';
    button.textContent = 'Try again';
    button.onclick = () => location.reload();
    $id('bar').parentNode.replaceWith(button);
  };

  const watch = async () => {
    let seen = '';
    let still = 0;
    for (;;) {
      const load = $id('load');
      if (!load || load.hidden) break; // the title has its buttons
      const now = $id('bar').style.width + $id('loadnote').textContent;
      if (/WebGL/.test(now)) return;
      still = now === seen ? still + 1 : 0;
      seen = now;
      if (window.scriptTrouble && !recall()) return cannotStart(); // old and new files mixed: do not play on with half of each
      if (still > (window.scriptTrouble ? 2 : 16)) return cannotStart();
      await wait(500);
    }
    const again = recall();
    if (again && again.copy) {
      const note = document.createElement('small');
      note.textContent = again.lost.length
        ? `The newest version is missing ${again.lost.join(', ')}, so this is the last one that worked.`
        : 'The newest version did not arrive in one piece, so this is the last one that worked. Open the game again to try once more.';
      $id('start').append(note);
    }
    try {
      sessionStorage.removeItem(NOTE);
    } catch (error) {
      /* nothing was kept */
    }
    if (worker && worker.controller) worker.controller.postMessage({ started: files() });
  };
  watch();
})();
