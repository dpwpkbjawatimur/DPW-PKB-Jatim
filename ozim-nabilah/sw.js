// Jaringan dulu; salinan tersimpan dipakai saat internet di lokasi acara putus.
const NAMA='buku-tamu-on';
self.addEventListener('install',e=>e.waitUntil(caches.open(NAMA).then(c=>c.addAll(['./','gaya.css','app.js','data.js','google-sheets.gs'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const s=r.clone();e.waitUntil(caches.open(NAMA).then(c=>c.put(e.request,s)))}return r}).catch(async()=>(await caches.match(e.request,{ignoreSearch:true}))||Response.error()))});
