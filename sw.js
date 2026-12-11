// sw.js - offline-first service worker. Precaches the whole app shell and data.
const V="quran-Q3.3";
const SHELL=[
 "./","index.html","manifest.webmanifest","AmiriQuran.ttf","ScheherazadeNew.ttf","NotoNaskhArabic.ttf","icon192.png","icon512.png","adhan.min.js",
 "js/app.js","js/state.js","js/db.js","js/ui.js","js/i18n.js","js/reader.js","js/search.js","js/azkar.js","js/tasbih.js","js/prayer.js","js/hifz.js","js/audio.js","js/native.js","js/extras.js","js/notify.js","js/backup.js","adhan-cc0.ogg",
 "js/print.js","js/vendor/pdf.mjs","js/vendor/pdf.worker.mjs","hafs/manifest.json","hafs/index.json","hafs/marks.json",
 "quran.json","groups.json","roots.json","adhkar.json","hadith.json","azaudio.json",
 "g0.json","g1.json","g2.json","g3.json","g4.json","g5.json","g6.json","g7.json",
 "tj0.json","tj1.json","tj2.json","tj3.json","tj4.json","tj5.json","tj6.json","tj7.json",
 "gh0.json","gh1.json","gh2.json","gh3.json","gh4.json","gh5.json","gh6.json","gh7.json"
];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(SHELL.map(u=>fetch(new Request(u,{cache:"reload"})).then(r=>{if(!r.ok)throw new Error(u);return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=="quran-audio"&&k!=="quran-hafs-pages-1441-1").map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url);
 // Q2.8: the update manifest is never cached - always live from the network.
 if(u.pathname.endsWith("/version.json"))return;
 // Q3.0: official print page packs are fetched and integrity-checked by js/print.js,
 // which manages its own cache (quran-hafs-pages-1441-1). Pass them through untouched.
 if(u.pathname.indexOf("/hafs/packs/")!==-1)return;
 // cross-origin (audio CDN, saadi tafsir CDN): cache-first runtime cache
 if(u.origin!==location.origin){
   e.respondWith(caches.open("quran-audio").then(async c=>{const h=await c.match(r);if(h)return h;try{const n=await fetch(r);if(n.ok)c.put(r,n.clone());return n}catch(x){return h||Response.error()}}));
   return;
 }
 e.respondWith(caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r).then(n=>{if(n.ok){const c=n.clone();caches.open(V).then(x=>x.put(r,c))}return n}).catch(()=>caches.match("index.html"))));
});
