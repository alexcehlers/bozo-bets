const CACHE_NAME = 'bozo-bets-v25';
const SHELL_ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon.svg'];
const SUPA_PUSH_URL = 'https://pwvububrckapongxfint.supabase.co/functions/v1/bozo-push?mode=latest';
const LEGACY_PUSH_URL = 'https://script.google.com/macros/s/AKfycbwff7AaACVJ8lXTNtK6SbuTNHlAqQHusY0EHPUOXvfk3LgbNJg1WVREnB2ysdzvirXD/exec?api=1&action=push_payload';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        SHELL_ASSETS.map(async (asset) => {
          try {
            const isDoc = asset === './' || asset === './index.html';
            const res = await fetch(asset, isDoc ? { cache: 'reload' } : undefined);
            if (res.ok) await cache.put(asset, res);
          } catch (_) {}
        }),
      );
    }),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html')),
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req)),
  );
});

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let payload = { title: 'Bozo Bets', body: 'Tap to check your live NFL parlay.', tag: 'bozo-bets', url: './' };
    try {
      const r = await fetch(SUPA_PUSH_URL, { cache: 'no-store' });
      if (r.ok) payload = await r.json();
    } catch {
      try {
        const r2 = await fetch(LEGACY_PUSH_URL, { cache: 'no-store' });
        if (r2.ok) payload = await r2.json();
      } catch {}
    }
    await self.registration.showNotification(payload.title || 'Bozo Bets', {
      body: payload.body || 'Tap to open Bozo Bets.',
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: payload.tag || 'bozo-bets',
      data: { url: payload.url || './' },
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const c of clients) {
        if ('focus' in c) return c.focus();
      }
      return self.clients.openWindow(targetUrl);
    }),
  );
});
