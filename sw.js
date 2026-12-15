importScripts("https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js");
// Sahalha – service worker (app installable, chargement rapide, hors-ligne de base)
// Fichiers statiques (CSS, JS, polices, images) : servis depuis le cache du téléphone (instantané).
//   Leur URL porte ?v=… qui change à chaque mise à jour, donc jamais de version périmée.
// Pages : réseau d'abord (toujours revérifié auprès du serveur), mais si le réseau met plus de 3 s, on affiche la copie enregistrée.
const C = 'sahalha-v3', PAGES = 'sahalha-pages-v3';
const CORE = ['/', '/img/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(PAGES).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(Promise.all([
    caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== PAGES).map(x => caches.delete(x)))),
    self.registration.navigationPreload ? self.registration.navigationPreload.disable() : null
  ]));
  self.clients.claim();
});
const isStatic = u => /\.(css|js|woff2?|webp|png|jpe?g|svg|ico|gif)$/i.test(u.pathname) && !u.pathname.endsWith('/sw.js');
const put = (name, req, res) => { if (res && res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(name).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      // cache: 'no-cache' : on redemande toujours au serveur (réponse 304 rapide si rien n'a changé),
      // sinon le téléphone ressert sa copie des 10 dernières minutes et le visiteur voit l'ancienne page.
      const net = (async () => { await Promise.resolve(e.preloadResponse).catch(() => {}); return put(PAGES, r, await fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' })); })();
      const saved = await caches.match(r, { ignoreSearch: true });
      if (!saved) { try { return await net; } catch (_) { return (await caches.match('/')) || Response.error(); } }
      const slow = new Promise(ok => setTimeout(() => ok(saved), 3000));
      try { return await Promise.race([net, slow]); } catch (_) { return saved; }
    })());
    return;
  }
  if (isStatic(u)) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => put(C, r, res));
      if (hit) { if (!u.search) e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    }));
  }
});
