/* Keep this version in sync when changing the offline shell. */
const CACHE='castellana-utile-anteprima-social-v18';
const BASE=new URL('./',self.location.href);
const SHELL=['./','./index.html','./styles.css','./app.js','./core.js','./extras.js','./quiz-core.js','./services-core.js','./local-map.js','./extras.css','./data/services.json','./data/streets.json','./data/trivia.json','./admin.html','./admin.js','./manifest.webmanifest','./data/site.json','./assets/favicon.png','./assets/stemma-castellana-utile.png','./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png','./assets/paese.svg','./assets/grave-illustrata.png','./assets/grotte.svg','./assets/centro.svg'].map(path=>new URL(path,BASE).href);
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(SHELL);await self.skipWaiting();})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('castellana-utile-')&&key!==CACHE)await caches.delete(key);await self.clients.claim();})());});
function offlineResponse(response){const headers=new Headers(response.headers);headers.set('X-Castellana-Cache','offline');return new Response(response.body,{status:response.status,statusText:response.statusText,headers});}
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
  // Cache only the known application resources, never arbitrary local files.
  const normalized=new URL(url.pathname,BASE.origin).href;
  if(!SHELL.includes(normalized))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request);
      if(response.ok){
        let usable=true;
        if(url.pathname.endsWith('/data/site.json')){
          try{const value=await response.clone().json();usable=value.version===1&&Array.isArray(value.services)&&Array.isArray(value.sources);}catch{usable=false;}
        }
        if(usable)await cache.put(normalized,response.clone());
        else{const cached=await cache.match(normalized);if(cached)return offlineResponse(cached);}
        return response;
      }
      const cached=await cache.match(normalized);return cached?offlineResponse(cached):response;
    }catch{
      const cached=await cache.match(normalized);if(cached)return offlineResponse(cached);
      if(request.mode==='navigate')return (await cache.match(new URL('./index.html',BASE).href))||Response.error();
      return Response.error();
    }
  })());
});
