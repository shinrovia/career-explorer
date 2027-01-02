const PREFIX='shinrovia-';const CORE=PREFIX+'core-v23-ui-editorial',PAGES=PREFIX+'pages-v23-ui-editorial',IMAGES=PREFIX+'images-v10',ASSETS=PREFIX+'local-images-v1';const root=self.registration.scope;
const core=['./','offline.html','manifest.webmanifest','assets/icons/icon-192.png','assets/icons/icon-512.png','assets/icons/maskable-512.png','assets/job-map-logo.png','assets/favicon.png','assets/apple-touch-icon.png','assets/entry-interest.webp','assets/entry-learning.webp','assets/entry-career.webp','js/pwa.js','css/style.css','css/theme.css','css/individual.css','css/subjects.css','css/search.css'];
core.push(...["css/carousel.css?v=20270103-carousel","js/carousel.js?v=20270103-carousel","js/theme.js?v=20270103-concept", "js/theme.js?v=20270103-ui45", "css/theme.css?v=20270103-ui45", "js/saved.js?v=20270103-ui45", "css/saved.css?v=20270103-ui45", "js/theme.js?v=phase12", "js/theme.js?v=phase3", "css/style.css?v=phase12", "css/style.css?v=phase3", "css/theme.css?v=phase12", "css/subjects.css?v=phase10", "css/subjects.css?v=phase10d", "css/subjects.css?v=phase10e", "css/subjects.css?v=phase10g", "css/search.css?v=phase7", "js/startup.js?v=20261222-01", "data/categories.js?v=20261222-02", "data/jobs-data.js?v=20261225-1000-webp", "data/job-readings.js?v=20261225-1000-webp", "js/diagnosis.js?v=20261223-interest-step3", "js/compare.js?v=20270103-ui45", "data/academic-fields.js?v=20261225-1", "data/faculty-fields.js?v=20261226-1", "js/app.js?v=20270103-ui45", "css/explore-discover.css?v=20270102-ui1", "css/detail-compare.css?v=20270103-ui3", "js/discovery.js?v=20270102-ui1", "data/search-index.js?v=phase7", "js/search.js?v=phase7", "js/search.js?v=phase10c", "css/search.css?v=phase10a"]);
core.push('css/editorial.css?v=20270103-editorial','js/theme.js?v=20270103-editorial','css/theme.css?v=20270103-editorial','js/diagnosis.js?v=20270103-editorial','css/detail-compare.css?v=20270103-editorial','js/daily-career.js?v=20270103-editorial','js/discovery.js?v=20270103-editorial','data/discovery-data.js');
// Refresh the application shell during an update and activate the new image policy promptly.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CORE);
 await c.addAll(core.map(p=>new Request(new URL(p,root).href,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(PREFIX)&&![CORE,PAGES,IMAGES,ASSETS].includes(k))await caches.delete(k);await self.clients.claim()})()));
async function store(name,key,response,limit){if(!response.ok&&response.type!=='opaque')return;const c=await caches.open(name);await c.put(key,response);const keys=await c.keys();for(const k of keys.slice(0,Math.max(0,keys.length-limit)))await c.delete(k)}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||!['http:','https:'].includes(u.protocol))return;const local=u.href.startsWith(root);if(!local&&!(r.destination==='image'&&u.origin==='https://noricp3.github.io'&&u.pathname.startsWith('/career-images/')))return;
if(r.mode==='navigate'&&local){e.respondWith((async()=>{try{const res=await fetch(r);if(res.ok)await store(PAGES,r,res.clone(),100).catch(()=>{});return res}catch{return await caches.match(r)||await caches.match(new URL('offline.html',root).href)}})());return;}
if(r.destination==='image'){
 // Site-owned illustrations: revalidate the HTTP cache, then store the fresh response for offline access.
 // Keep their cache separate from the frequently accessed external career photos.
 if(local){
  e.respondWith((async()=>{
   try{
    const res=await fetch(r,{cache:'no-cache'});
    if(res.ok){await store(ASSETS,r,res.clone(),160).catch(()=>{});return res}
    // Do not mask a genuine 404 with an old image. Fall back on server errors only.
    if(res.status<500)return res;
    const cached=await caches.match(r,{cacheName:ASSETS})||await caches.match(r,{cacheName:CORE})||await caches.match(r,{cacheName:IMAGES});
    return cached||res;
   }catch{
    return await caches.match(r,{cacheName:ASSETS})||await caches.match(r,{cacheName:CORE})||await caches.match(r,{cacheName:IMAGES})||Response.error();
   }
  })());return;
 }
 // External occupation images retain the existing cache-first behavior.
 e.respondWith((async()=>{
  const hit=await caches.match(r,{cacheName:IMAGES});if(hit)return hit;
  try{const res=await fetch(r);await store(IMAGES,r,res.clone(),120).catch(()=>{});return res}catch{return Response.error()}
 })());return;
}
if(local){e.respondWith((async()=>{try{const shared=u.pathname.endsWith('/js/theme.js')||/\/css\/(style|individual|subjects|search|theme)\.css$/.test(u.pathname);const res=await fetch(r,shared?{cache:'no-cache'}:undefined);if(res.ok)await store(PAGES,r,res.clone(),100).catch(()=>{});return res}catch{return await caches.match(r)||await caches.match(r,{ignoreSearch:true})||Response.error()}})());}});
