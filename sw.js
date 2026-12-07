const V="quran-Q1b";
const SHELL=["./","index.html","manifest.webmanifest","AmiriQuran.ttf","icon192.png","quran.json","groups.json","roots.json","adhkar.json","hadith.json","g0.json","g1.json","g2.json","g4.json","g5.json","g7.json","t3_0.json","t3_1.json","t3_2.json","t3_3.json","t6_0.json","t6_1.json","t6_2.json","t6_3.json"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(n=>{if(n.ok){const c=n.clone();caches.open(V).then(x=>x.put(r,c))}return n}).catch(()=>caches.match("index.html"))));
});
