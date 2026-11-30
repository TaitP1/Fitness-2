// ApexFit Service Worker — Offline Gym Caching & Native iOS/Android Lock-Screen Notifications
const CACHE_NAME = "apexfit-pwa-cache-v2";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./js/database.js",
  "./js/periodization.js",
  "./js/anatomy.js",
  "./js/timers.js",
  "./js/metrics.js",
  "./js/tools.js",
  "./js/app.js",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      )
    )
  );
  self.clients.claim();
});

// Network-first with offline cache fallback so updates load immediately when online
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const cloned = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, cloned));
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cached) => cached || caches.match("./index.html"));
      })
  );
});

// Listen for notification requests from the main app thread (Rest Timers, Intervals, Accountability)
self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SHOW_NOTIFICATION") {
    const title = event.data.title || "Apex Hypertrophy & Function";
    const options = {
      body: event.data.body || "Time for your next set!",
      icon: "./icons/icon-192.png",
      badge: "./icons/icon-192.png",
      tag: event.data.tag || "apexfit-alert",
      renotify: true,
      requireInteraction: !!event.data.requireInteraction,
      vibrate: [120, 60, 160],
      data: { url: "./index.html" }
    };
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow("./index.html");
      }
    })
  );
});
