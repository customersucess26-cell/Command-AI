const C='tempobom-v9',F=['./','./index.html','./almanaque.js','./ciencia.js','./situacoes.js','./missoes.js','./manifest.json','./icone.svg','./capa2.jpg','./arvore.jpg','./ilu-respira.jpg','./ilu-jornada.jpg','./ilu-central.jpg','./ilu-filho.jpg','./ilu-maos.jpg','./ilu-almanaque.jpg','./ilu-mesa.jpg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request)))});
