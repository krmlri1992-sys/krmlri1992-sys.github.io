// QALAM - service worker des notifications de priere (FCM web)
// IMPORTANT : l'ecouteur "push" est enregistre EN PREMIER, avant le SDK
// Firebase. Quand l'application est ouverte au premier plan, le SDK
// intercepte le message et le transmet a la page (onMessage) sans rien
// afficher : c'est pour cela qu'aucune notification n'arrivait app ouverte.
// Notre ecouteur, enregistre avant lui, affiche donc la notification dans
// tous les cas (app ouverte, en arriere-plan ou fermee).
// Un seul affichage : pas de onBackgroundMessage en plus, et un tag
// deterministe par priere (le meme que le minuteur local de index.html)
// pour qu'un eventuel second affichage remplace le premier au lieu de
// s'y ajouter.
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
  // Empeche le SDK Firebase (enregistre apres) de traiter aussi ce message :
  // sinon, app ouverte, il le transmet a la page sans l'afficher, et en
  // arriere-plan il risquerait un second affichage.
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

// Activation immediate de la nouvelle version des sa recuperation,
// sans attendre la fermeture de toutes les pages.
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => { event.waitUntil(clients.claim()); });

// SDK Firebase : conserve pour l'abonnement push / le token FCM.
// Aucun onBackgroundMessage ici : l'affichage est fait ci-dessus,
// une seule fois, que l'app soit ouverte ou fermee.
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
