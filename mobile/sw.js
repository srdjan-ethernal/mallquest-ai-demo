const CACHE='mallquest-mobile-v5-ios-lifecycle';
const ASSETS=['./','index.html','styles.css','app.js','model.js','hunts.js','image-game.js','image-tracker.js','artwork.js','jsfeat.js','pictures.html','image-license.html','PICTURE-01.svg','PICTURE-02.svg','PICTURE-03.svg','PICTURE-04.svg','PICTURE-05.svg','jsqr.js','licenses.html','join-kit.html','JOIN-100001.svg','JOIN-200001.svg','JOIN-300001.svg','tracker.js','render3d.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','markers.html','MQ-01.svg','MQ-02.svg','MQ-03.svg','MQ-04.svg','MQ-05.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('mallquest-mobile-')&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url),scope=new URL(self.registration.scope);
  if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  const relative=url.pathname.slice(scope.pathname.length),known=relative===''?'./':relative;
  if(!ASSETS.includes(known))return;
  event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy)));}return response;}).catch(async()=>await caches.match(event.request,{ignoreSearch:true})||new Response('Offline asset unavailable',{status:503})));
});
