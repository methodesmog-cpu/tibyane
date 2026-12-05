const FILES=["./", "app.js", "style.css", "assets/logo.svg", "assets/icon-192.png", "assets/icon-512.png", "index.html", "data/stories.js", "assets/hero.svg", "data/names.js", "data/adhkar.js", "data/warsh.js", "data/hafs.js", "fonts/hafs.woff2", "fonts/amiri-arabic-400-normal.woff2", "fonts/tajawal-arabic-700-normal.woff2", "fonts/tajawal-latin-400-normal.woff2", "fonts/amiri-arabic-700-normal.woff2", "fonts/tajawal-arabic-400-normal.woff2", "fonts/warsh.woff2", "manifest.webmanifest"];
const C='tibyan-v7';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const copy=r.clone();if(r.ok)caches.open(C).then(c=>c.put(e.request,copy));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
