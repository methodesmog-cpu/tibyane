const FILES=["./", "index.html", "app.js", "style.css", "manifest.webmanifest", "assets/logo.svg", "assets/hero.svg", "assets/icon-192.png", "assets/icon-512.png", "assets/icon-maskable-512.png", "assets/apple-touch-icon.png", "assets/favicon-32.png", "data/stories.js", "data/names.js", "data/adhkar.js", "data/warsh.js", "data/hafs.js", "fonts/hafs.woff2", "fonts/amiri-arabic-400-normal.woff2", "fonts/tajawal-arabic-700-normal.woff2", "fonts/tajawal-latin-400-normal.woff2", "fonts/amiri-arabic-700-normal.woff2", "fonts/tajawal-arabic-400-normal.woff2", "fonts/warsh.woff2"];
const C='tibyan-v11';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin||req.headers.has('range'))return;
  e.respondWith(fetch(req).then(r=>{
    if(r.ok&&r.type==='basic'){const copy=r.clone();caches.open(C).then(c=>c.put(req,copy))}
    return r;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(m=>m||(req.mode==='navigate'?caches.match('index.html'):undefined))));
});
