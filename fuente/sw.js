/* Healper: guarda la app para abrirla sin internet. Nunca guarda datos de Google ni de pacientes. */
const C='healper-v1';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/favicon-32.png',
  'https://cdn.jsdelivr.net/npm/docx@9.5.1/dist/index.iife.js',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Unbounded:wght@500;600;700&display=swap'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const cacheable=u=>(u.origin===location.origin&&!u.pathname.endsWith('/version.json'))||/^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)$/.test(u.hostname);
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(!cacheable(u))return;
  if(r.cache==='reload'||r.cache==='no-cache'||r.cache==='no-store'){e.respondWith(fetch(r).then(res=>{if(res&&res.ok){const cl=res.clone();caches.open(C).then(c=>c.put(r,cl))}return res}).catch(()=>caches.match(r).then(h=>h||new Response('',{status:504}))));return}
  if(r.mode==='navigate'){const sc=new URL('./',self.registration.scope).pathname;if(u.origin!==location.origin||(u.pathname!==sc&&u.pathname!==sc+'index.html'))return;e.respondWith(caches.open(C).then(async c=>{const hit=await c.match('./index.html')||await c.match('./');
      const net=fetch(r).then(res=>{if(res.ok)c.put('./index.html',res.clone());return res}).catch(()=>null);
      if(hit){e.waitUntil(net);return hit}return (await net)||new Response('<h1>Sin conexión</h1>',{headers:{'Content-Type':'text/html; charset=utf-8'},status:503})}));return}
  e.respondWith(caches.open(C).then(async c=>{const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit}return (await net)||new Response('',{status:504})}))});
