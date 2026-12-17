// Offline copy of the site's own files. Pages and scripts come from the network first so updates show up;
// the saved copy is used when there is no connection. Nothing from other sites or your account is stored.
const CACHE='forge-gainz-3';
const FILES=["about.html", "account.html", "account.js", "admin.html", "admin.js", "auth.js", "board.html", "board.js", "common.js", "community.html", "community.js", "config.js", "data.js", "diet.js", "exercises.html", "figures.js", "foods.js", "history.js", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "join.html", "log.html", "log.js", "manifest.webmanifest", "menus.js", "myplan.html", "myplan.js", "nutrition.html", "nutrition.js", "photo.js", "plan.js", "pr.html", "pr.js", "privacy.html", "run.html", "run.js", "runboard.js", "scan.js", "search.js", "sources.js", "splits.html", "splits.js", "style.css", "variants.js", "warmup-moves.js", "warmup.html", "warmup.js", "weight.js", "zxing.min.js"];
self.addEventListener('install',ev=>ev.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',ev=>ev.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',ev=>{const url=new URL(ev.request.url);if(ev.request.method!=='GET'||url.origin!==location.origin)return;
 ev.respondWith(fetch(ev.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(ev.request,copy))}return r}).catch(()=>caches.match(ev.request,{ignoreSearch:true})))});
