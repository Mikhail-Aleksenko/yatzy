const CACHE='yatzy-shell-v3';
const SHELL=['/','/app.js','/style.css','/rules.mjs','/icon.svg','/manifest.webmanifest','/icon-180.png','/icon-192.png','/icon-512.png'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)));});
self.addEventListener('activate',event=>{event.waitUntil(Promise.all([caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('yatzy-shell-')&&key!==CACHE).map(key=>caches.delete(key)))),self.clients.claim()]));});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).catch(async()=>await caches.match('/')||new Response('Нет сети. Откройте игру один раз с интернетом.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));return;
 }
 if(!SHELL.includes(url.pathname))return;
 event.respondWith(fetch(request).catch(async()=>await caches.match(url.pathname)||Response.error()));
});
