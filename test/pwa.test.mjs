import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
await import('../scripts/build.mjs');
const worker=(await import('../dist/worker.mjs')).default;
const get=path=>worker.fetch(new Request('https://yatzy.example'+path),{});
test('installation manifest, Apple icon and all shell assets are served correctly',async()=>{
 const html=await (await get('/')).text();assert.match(html,/apple-mobile-web-app-capable/);assert.match(html,/rel="manifest"/);assert.match(html,/apple-touch-icon/);
 const r=await get('/manifest.webmanifest');assert.match(r.headers.get('Content-Type'),/manifest\+json/);const m=await r.json();assert.equal(m.display,'standalone');assert.equal(m.id,'/');assert.equal(m.start_url,'/');
 for(const src of ['/icon-180.png',...m.icons.map(i=>i.src)]){const response=await get(src);assert.equal(response.headers.get('Content-Type'),'image/png');const b=Buffer.from(await response.arrayBuffer());assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const size=Number(src.match(/\d+/)[0]);assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);}
 const sw=await get('/sw.js');assert.match(sw.headers.get('Content-Type'),/javascript/);assert.equal(sw.headers.get('Cache-Control'),'no-cache');
});
test('offline shell falls back to cache; shared APIs and non-GET traffic are not intercepted',async()=>{
 const handlers={};const scope={self:{location:{origin:'https://yatzy.example'},clients:{claim:async()=>{}},addEventListener:(type,f)=>handlers[type]=f},caches:{match:async()=>new Response('cached shell')},fetch:async()=>{throw new Error('Offline');},URL,Response,Promise};vm.runInNewContext(await readFile(new URL('../public/sw.js',import.meta.url),'utf8'),scope);
 for(const [path,method] of [['/api/games/123','GET'],['/api/games','POST'],['https://external.example/','GET']]){let intercepted=false;handlers.fetch({request:{url:new URL(path,'https://yatzy.example').href,method,mode:'cors'},respondWith:()=>{intercepted=true;}});assert.equal(intercepted,false);}
 let result;handlers.fetch({request:{url:'https://yatzy.example/?game=abc',method:'GET',mode:'navigate'},respondWith:p=>{result=p;}});assert.equal(await (await result).text(),'cached shell');
});
