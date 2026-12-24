const C='leonida-v42', IMG='leonida-img8', FONT='leonida-fontes1';
const CORE=['./','index.html','data.json','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{ self.skipWaiting(); e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'}))))); });
// só apaga caches deste app: outros sites do mesmo endereço github.io dividem o mesmo armazenamento
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('leonida-')&&![C,IMG,FONT].includes(k)).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
let lento=0;
const cacheFirst=(name,req,key)=>caches.open(name).then(c=>c.match(key).then(r=>r||fetch(req).then(n=>{ if(n.ok) c.put(key,n.clone()).catch(()=>{}); return n; })));
self.addEventListener('fetch',e=>{ const q=e.request, u=new URL(q.url); if(q.method!=='GET') return;
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){ e.respondWith(cacheFirst(FONT,q,q)); return; }
  if(u.origin!==location.origin) return;
  const key=u.origin+u.pathname; // sem ?tab=, ?q=, ?r=1: é sempre o mesmo arquivo
  if(u.pathname.includes('/img/')){ e.respondWith(cacheFirst(IMG,q,key)); return; }
  const local=()=>caches.open(C).then(c=>c.match(key)).then(r=>r||(q.mode==='navigate'?caches.match(new URL('./',location).href):undefined));
  let veio=false;
  const net=fetch(q.url,{cache:'no-cache'}).then(n=>{ if(n.status>=500) return local().then(r=>r||n); if(n.ok){ const cl=n.clone(); e.waitUntil(caches.open(C).then(c=>c.put(key,cl))); } return n; });
  // internet ruim: depois de 4 s usa a cópia guardada (se houver); os pedidos seguintes esperam só 0,3 s
  const slow=new Promise(ok=>setTimeout(ok,Date.now()<lento?300:4000)).then(()=>{ if(!veio) lento=Date.now()+30000; return local(); }).then(r=>r||net);
  net.then(()=>{ veio=true; },()=>{ veio=true; });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith(Promise.race([net,slow]).catch(()=>local().then(r=>r||Response.error()))); });
