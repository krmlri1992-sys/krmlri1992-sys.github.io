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
const messaging = firebase.messaging();
function show(title, body) {
  return self.registration.showNotification(title || "QALAM", {
    body: body || "",
    icon: "icon-192.png",
    badge: "icon-192.png",
    tag: "qalam-prayer-" + Date.now(),
    renotify: true,
    vibrate: [200, 100, 200]
  });
}
messaging.onBackgroundMessage((payload) => {
  const d = payload.data || {};
  const n = payload.notification || {};
  return show(d.title || n.title, d.body || n.body);
});
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  const d = data.data || {};
  const n = data.notification || {};
  if (d.title || n.title) event.waitUntil(show(d.title || n.title, d.body || n.body));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("./index.html"));
});
