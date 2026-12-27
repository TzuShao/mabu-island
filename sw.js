const prefix='mabu:'+self.registration.scope+':'
const cacheName=prefix+'flat-10a8bbffe8b0'
const paths=["./","index.html","admin.html","manifest.webmanifest","icon.svg","theme.css","config.js","api.js","tasks.js","game.js","offline.js","admin.js","three.min.js","scene.js","landscape.js","radio.js","cards.js","scan.js","jsQR.js","qrcode.js","champian.html","records.html","memory.html"].map(p=>new URL(p,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(paths.map(p=>new Request(p,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const url=new URL(e.request.url)
 url.search=''
 if(!paths.includes(url.href))return
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(url.href))||fetch(e.request)))
})
