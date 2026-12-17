// Build dosemath-singular-unit-20261217
const CACHE='clc-app-v1',SHELL=['./','dose-math.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png']
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)))})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=r.mode==='navigate'?'./':r.url
  const saved=await cache.match(key)
  const fresh=fetch(key,{cache:'no-cache'}).then(res=>{if(res.ok)cache.put(key,res.clone());return res})
  if(!saved)return fresh
  const wait=new Promise(done=>setTimeout(done,3000))
  return Promise.race([fresh,wait]).then(res=>res&&res.ok?res:saved,()=>saved)
 })())
})
