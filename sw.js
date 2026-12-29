'use strict';
const CACHE='kod-mysli-app-v4', ASSETS=['./index.html','./app.js','./license.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('kod-mysli-demo-')||k.startsWith('kod-mysli-app-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
if(r.mode==='navigate'){event.respondWith(caches.open(CACHE).then(c=>c.match('./index.html').then(hit=>hit||fetch(r))));return}
if(ASSETS.some(path=>new URL(path,self.registration.scope).href===u.href))event.respondWith(caches.open(CACHE).then(c=>c.match(r).then(hit=>hit||fetch(r))))});
