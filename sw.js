const cacheName='the-boyz-shell-pages-5'
const basic=['./','./index.html','./app.js?v=5','./qr-tools.js?v=5','./firebase.js','./vault.js','./settings.js','./engine.js?v=4','./data.js','./mode.js','./book.css?v=5','./manifest.json','./icon.png','./icon-small.png','./art/park.webp','./fonts/Caveat_700Bold.ttf','./fonts/Caveat_400Regular.ttf','./fonts/Lora_400Regular.ttf','./fonts/Lora_700Bold.ttf']
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(basic)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('the-boyz-shell-')||k==='boyz-tracker-v2.3.0')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!basic.some(f=>new URL(f,self.registration.scope).href===e.request.url))return
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(cacheName);await c.put(e.request,r.clone())}return r}).catch(()=>caches.match(e.request)))
})
