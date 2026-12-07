"use strict";
const KEY="po-uchu-stage-v2";
const base=self.registration.scope;
const urls=["koncert.html","music.js?v=2","stage.js?v=2","stage.css?v=2","mantra.wav?v=2"].map(n=>new URL(n,base).href);
self.addEventListener("install",e=>e.waitUntil((async()=>{
  const cache=await caches.open(KEY);
  await cache.addAll(urls.map(url=>new Request(url,{cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
  await self.clients.claim();
  for(const k of await caches.keys())if(k.startsWith("po-uchu-stage-") && k!==KEY)await caches.delete(k);
})()));
self.addEventListener("message",e=>{if(e.data==="edition")e.ports[0]?.postMessage(KEY)});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url),home=new URL(base);
  const concert=e.request.mode==="navigate" && ["","index.html","koncert.html"].some(p=>u.pathname===home.pathname+p);
  if(u.origin!==home.origin || (!concert && !urls.includes(u.href)))return;
  e.respondWith((async()=>{
    const cache=await caches.open(KEY);
    return (await cache.match(concert?urls[0]:u.href)) || fetch(e.request);
  })());
});
