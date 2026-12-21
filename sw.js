// QALAM - Service Worker UNIQUE : cache hors ligne + notifications push
// + alarmes locales (affichage via showNotification depuis la page).
// Avant, deux service workers se disputaient le meme scope : sw.js (cache)
// et firebase-messaging-sw.js (push), enregistres tour a tour par la page.
// Desormais un seul enregistrement (sw.js) fait tout, ce qui rend
// l'abonnement push et les alarmes locales stables.
// IMPORTANT : l'ecouteur "push" est enregistre EN PREMIER, avant le SDK
// Firebase, pour afficher la notification meme app ouverte au premier plan
// (le SDK, sinon, transmet le message a la page sans l'afficher).
self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch (e) { payload = {}; }
  const d = payload.data || {};
  const n = payload.notification || {};
  if (!d.title && !n.title && !d.body && !n.body) return;
  const title = d.title || n.title || "QALAM";
  const body = d.body || n.body || "";
  const tag = d.tag || ("qalam-" + (d.prayer || "priere"));
  const url = d.url || (payload.fcmOptions && payload.fcmOptions.link) || "./index.html";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: body,
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: tag,
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 150, 300, 150, 600],
      timestamp: Date.now(),
      data: { url: url, prayer: d.prayer || "", tag: tag }
    })
  );
  event.stopImmediatePropagation();
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "./index.html";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client) return client.focus();
      }
      return clients.openWindow(url);
    })
  );
});

// ----- Cache hors ligne (comportement historique conserve) -----
const CACHE_VERSION = "qalam-cache-v3";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.production.min.js",
  "https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) =>
      Promise.all(APP_SHELL.map((url) => cache.add(url).catch(() => {})))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
      ),
      clients.claim()
    ])
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Navigation : reseau d'abord (page a jour), cache en secours hors ligne.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }
  // Ressources de la coquille (meme origine) : cache d'abord, reseau ensuite.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const network = fetch(event.request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }
  // Reste (librairies externes, appels reseau) : reseau d'abord,
  // derniere reponse connue en secours hors ligne.
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

// ----- SDK Firebase : abonnement push / token FCM -----
// Aucun onBackgroundMessage : l'affichage est fait par l'ecouteur "push"
// ci-dessus, une seule fois, app ouverte ou fermee.
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");
firebase.initializeApp({
  apiKey: "AIzaSyDDA4sYeVwdwI_wgJAJoYeiCqP847Dv2OA",
  authDomain: "nour-al-islam-c54df.firebaseapp.com",
  databaseURL: "https://nour-al-islam-c54df-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "nour-al-islam-c54df",
  storageBucket: "nour-al-islam-c54df.firebasestorage.app",
  messagingSenderId: "412727838375",
  appId: "1:412727838375:web:d37c3f2ce9158a5363fd82"
});
firebase.messaging();
