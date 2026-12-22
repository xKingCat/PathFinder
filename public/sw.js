const CACHE='pathfinder-v6'
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(CACHE)
  const html=await (await fetch('./index.html',{cache:'reload'})).text()
  const assets=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1])
  await c.addAll(['./','./index.html',...assets])
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return
  e.respondWith(caches.match(e.request,{ignoreVary:true}).then(hit=>hit||fetch(e.request).catch(async()=>
    (e.request.mode==='navigate'&&await caches.match('./index.html'))||Response.error())))
})
