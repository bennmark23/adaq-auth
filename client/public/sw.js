const CACHE = 'adaq-shell-v87';
const SHELL = ['/', '/thisisnottheadmin', 'auth.css?v=87', 'icons.js?v=87', 'bubble.js?v=87', 'auth.js?v=87', 'mqtt.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'default-avatar.svg'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.allSettled(SHELL.map(u => c.add(u).catch(() => {})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith('adaq-shell-') && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/socket.io/')) return;
  if (req.mode === 'navigate') {
    if (u.pathname !== '/' && u.pathname !== '/thisisnottheadmin') return;
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(u.pathname);
      if (hit) return hit;
      try { return await fetch(req); }
      catch (x) { return new Response('ADAQ is offline.', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r.ok) { const c = await caches.open(CACHE); c.put(req, r.clone()); }
      return r;
    } catch (x) { return new Response('', { status: 504 }); }
  })());
});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { d = { title: 'ADAQ', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'ADAQ', {
    body: d.body || '', tag: d.tag, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || '/' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('/');
  }));
});
