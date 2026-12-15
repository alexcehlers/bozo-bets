const CACHE_NAME = 'bozo-bets-v13';
const API_URL = 'https://script.google.com/macros/s/AKfycbwff7AaACVJ8lXTNtK6SbuTNHlAqQHusY0EHPUOXvfk3LgbNJg1WVREnB2ysdzvirXD/exec';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  if (e.request.url.includes('script.google.com') || e.request.url.includes('espn.com')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

self.addEventListener('push', (event) => {
  const showBozoPush = async () => {
    let title = '🤡 All 4 Bozo Legs Locked In!';
    let body = 'All 4 picks are locked — ready to place on DraftKings!';
    let tag = 'bozo-all-locked';

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(`${API_URL}?api=1&action=push_payload&_t=${Date.now()}`, {
        redirect: 'follow',
        signal: controller.signal
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.payload) {
          title = json.payload.title || title;
          body = json.payload.body || body;
          tag = json.payload.tag || tag;
        }
      }
    } catch (_) {
      // Fallback title/body already set
    } finally {
      clearTimeout(timer);
    }

    return self.registration.showNotification(title, {
      body: body,
      icon: './icon-192.png',
      badge: './icon-192.png',
      tag: tag,
      renotify: true,
      data: { url: './' }
    });
  };

  event.waitUntil(showBozoPush());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL('./', self.registration.scope).href;
  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windowClients) {
      if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
        return client.focus();
      }
    }
    if (self.clients.openWindow) {
      return self.clients.openWindow(targetUrl);
    }
  })());
});
