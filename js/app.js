'use strict';
/* app.js — what makes the page a web app: a copy for playing offline, and a request to keep the save safe. */

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => 0));
}
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => 0);
