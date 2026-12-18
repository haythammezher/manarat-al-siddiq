'use strict';
// Only public static assets; never cache authenticated API responses, user information or sign-in pages.
const VERSION='manarat-public-static-v341-dashboard-assets';
const PUBLIC_ASSETS=['/style.css','/app.js','/install.js','/v3.js','/adhkar.js','/media.js','/prayer-times.js','/quran-reader.js','/manifest.json','/assets/icon-192.png','/assets/icon-512.png','/assets/mosque-logo.webp','/assets/install-qr.png'];
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const key of await caches.keys()){if(key.startsWith('manarat-public-static-')&&key!==VERSION)await caches.delete(key)}await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const request=event.request,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==self.location.origin||(u.search&&u.search!=='?v=341')||!PUBLIC_ASSETS.includes(u.pathname))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(request);
   if(response.ok&&response.type==='basic'&&!response.redirected){const cache=await caches.open(VERSION);await cache.put(request,response.clone())}
   return response
  }catch(error){const cache=await caches.open(VERSION),cached=await cache.match(request);if(cached)return cached;throw error}
 })())
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const active=clients.find(x=>new URL(x.url).origin===self.location.origin);
    if(active){await active.focus();return}
    await self.clients.openWindow('/#reminders');
  })());
});
