"use strict";
const KEY="po-uchu-stage-v1";
const ASSETS=["index.html","music.js","stage.js","stage.css"];
const base=self.registration.scope;
const urls=ASSETS.map(name=>new URL(name,base).href);
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(KEY);
  await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("po-uchu-stage-") && k!==KEY)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url),home=new URL(base);
  const index=e.request.mode==="navigate" && (u.pathname===home.pathname || u.pathname===home.pathname+"index.html");
  if(u.origin!==home.origin || (!index && !urls.includes(u.href)))return;
  e.respondWith((async()=>{
    const cache=await caches.open(KEY), key=index?urls[0]:u.href;
    return (await cache.match(key)) || fetch(e.request);
  })());
});
