// ============================================================
// VELOXA Service Worker
// Pages: network first (always the latest deploy), cache only as an offline fallback.
// CDN libraries and icons: cache first (they are versioned / rarely change).
// Firebase, Worker and other API calls are never touched.
// Bump VERSION to drop old caches.
// ============================================================

const VERSION = 'v2';
const PAGE_CACHE = 'veloxa-pages-' + VERSION;
const ASSET_CACHE = 'veloxa-assets-' + VERSION;

const PRECACHE = ['/manifest.json', '/icon-192.png', '/icon-512.png', '/icon-180.png'];

const CDN_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(ASSET_CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .catch(err => console.warn('[SW] precache failed (non-fatal):', err))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== PAGE_CACHE && k !== ASSET_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cloudflare Pages redirects /app.html -> /app. A redirected response must not be
// stored or replayed for a navigation, so copy it into a plain response first.
function cleanCopy(response) {
  if (!response.redirected) return Promise.resolve(response.clone());
  return response.clone().blob().then(body => new Response(body, {
    status: response.status, statusText: response.statusText, headers: response.headers
  }));
}

function offlinePage() {
  return new Response(
    '<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>VELOXA — Offline</title><body style="font-family:sans-serif;background:#0d1526;color:#fff;' +
    'display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center">' +
    '<div><h2>You are offline</h2><p>VELOXA needs an internet connection. Reconnect and reload.</p></div>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page navigations (same origin): network first, cached copy if offline
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) cleanCopy(res).then(copy => caches.open(PAGE_CACHE).then(c => c.put(url.pathname.replace(/\.html$/, ''), copy)));
          return res;
        })
        .catch(() => caches.match(url.pathname.replace(/\.html$/, ''), { cacheName: PAGE_CACHE })
          .then(cached => cached || offlinePage()))
    );
    return;
  }

  // CDN libraries (versioned URLs): cache first
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(ASSET_CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
    return;
  }

  // Same-origin icons: cache first
  if (url.origin === self.location.origin && /\.(png|ico|svg)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(ASSET_CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
  // Everything else (JS/JSON on this site, Firebase, Worker, R2, Gemini): browser default
});

// ── Push notifications (not used yet) ─────────────────────
self.addEventListener('push', event => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(self.registration.showNotification(data.title || 'VELOXA', {
    body: data.body || 'VELOXA notification',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    data: { url: data.url || '/' }
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow(event.notification.data?.url || '/'));
});
