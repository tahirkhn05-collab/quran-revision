/* The app without internet. With a connection everything comes from the network, as before, and a copy is kept; without one, or when it is
   very slow, the copy is used. Asking with no-cache means an update shows at once, not ten minutes later. The page itself (keepAll() in index.html) saves the reader's surahs and checks each file. */
const BOX='hifdh-app', ROOT=new URL('./',self.location).href, SLOW=4000, QF='https://verses.quran.foundation/fonts/'; // the mushaf fonts live there
self.addEventListener('install',()=>self.skipWaiting());
// the box had another name before: what is in it moves over, so nobody downloads their pages again. Boxes of other sites on this host are left alone
const moveIn=async()=>{ for(const k of await caches.keys())if(k!==BOX){ const was=await caches.open(k), l=await was.keys(); if(!l.length||!l.every(q=>q.url.startsWith(ROOT)))continue;
  const box=await caches.open(BOX); await Promise.all([0,1,2,3,4,5].map(async()=>{let q;while(q=l.pop()){if(!await box.match(q)){const r=await was.match(q);if(r)await box.put(q,r)} await was.delete(q)}})); await caches.delete(k); } };
self.addEventListener('activate',e=>e.waitUntil(moveIn().catch(()=>{}).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const q=e.request, u=new URL(q.url); if(q.method!=='GET'||!u.href.startsWith(ROOT)&&!u.href.startsWith(QF)||q.cache==='no-cache'||q.cache==='no-store')return;
  const nav=q.mode==='navigate', key=nav?ROOT:u.origin+u.pathname; if(nav&&![ROOT,ROOT+'index.html'].includes(u.origin+u.pathname))return;
  e.respondWith((async()=>{
    const box=await caches.open(BOX).catch(()=>null), old=await box?.match(key).catch(()=>undefined);
    if(old&&/\.woff2$/.test(key))return old;
    const net=(/\.woff2$/.test(key)?fetch(q):fetch(key,{cache:'no-cache'})).then(r=>{ if(box&&r.status===200&&!r.redirected){const c=r.clone();e.waitUntil(box.put(key,c).catch(()=>{}))} return r });
    if(!old)return net;
    let t; const late=new Promise(r=>t=setTimeout(r,SLOW)); net.catch(()=>{}); e.waitUntil(net.then(()=>{},()=>{}));
    const r=await Promise.race([net.catch(()=>null),late]); clearTimeout(t); return r&&r.status<400?r:old;
  })());
});
