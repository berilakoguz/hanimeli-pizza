self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
importScripts("/firebase-config-sw.js");
firebase.initializeApp(self.HANIMELI_FIREBASE_CONFIG);
const messaging=firebase.messaging();
messaging.onBackgroundMessage(payload=>{
  const title=payload.notification?.title||"Hanımeli Pizza";
  const options={body:payload.notification?.body||"Yeni kayıt geldi.",icon:"/assets/logo.png",badge:"/assets/logo.png",data:{url:"/isletme.html"}};
  self.registration.showNotification(title,options);
});
self.addEventListener("notificationclick",event=>{event.notification.close();event.waitUntil(clients.openWindow(event.notification.data?.url||"/isletme.html"));});
