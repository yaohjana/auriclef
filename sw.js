const CACHE_NAME = 'auriclef-cache-v1.1.1';
const PREFIX = 'auriclef-cache-';
const ASSETS = ['./','./index.html','./manifest.json','./icons/icon.svg','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  // Wait until old clients close; never force a mid-test reload.
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url), scope=new URL(self.registration.scope);
  if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    if(req.mode==='navigate'){
      try { const response=await fetch(req); if(response.ok)await cache.put(req,response.clone()); return response; }
      catch { return await cache.match(req)||await cache.match('./index.html')||Response.error(); }
    }
    const cached=await cache.match(req);
    if(cached)return cached;
    try{const response=await fetch(req);if(response.ok&&response.type==='basic')await cache.put(req,response.clone());return response;}
    catch{return Response.error();}
  })());
});
