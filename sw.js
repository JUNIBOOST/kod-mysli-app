'use strict';
const VERSION='8', CACHE='kod-mysli-demo-v'+VERSION;
const SHELL='./index.html?v='+VERSION, SCRIPT='./app.js?v='+VERSION;
const ASSETS=[SHELL,SCRIPT,'./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>{
  const hadPreviousCache=keys.some(k=>k.startsWith('kod-mysli-demo-')&&k!==CACHE);
  return Promise.all(keys.filter(k=>k.startsWith('kod-mysli-demo-')&&k!==CACHE).map(k=>caches.delete(k)))
    .then(()=>self.clients.claim())
    .then(()=>{
      if(!hadPreviousCache)return;
      const scope=new URL(self.registration.scope);
      return self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>Promise.all(
        clients.filter(client=>{
          const url=new URL(client.url);
          return url.origin===scope.origin&&url.pathname.startsWith(scope.pathname);
        }).map(client=>client.navigate(client.url))
      ));
    });
})));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
if(r.mode==='navigate'){event.respondWith(fetch(r).then(response=>{if(!response.ok)throw new Error('Navigation failed');return response}).catch(()=>caches.open(CACHE).then(c=>c.match(SHELL))));return}
// Older HTML may still request the unversioned script during an upgrade.
if(u.href===new URL('./app.js',self.registration.scope).href){
  event.respondWith(caches.open(CACHE).then(c=>c.match(SCRIPT)).then(hit=>hit||fetch(r)));
  return;
}
if(ASSETS.some(path=>new URL(path,self.registration.scope).href===u.href))event.respondWith(caches.open(CACHE).then(c=>c.match(r).then(hit=>hit||fetch(r))))});
