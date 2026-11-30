import {validScore,complete,winners,scoredValue} from './rules.mjs';
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');
const token=()=>crypto.randomUUID()+crypto.randomUUID();
function view(room,keyHash){return {id:room.id,revision:room.revision,status:room.status,created:room.created,finished:room.finished,host:keyHash===room.hostHash,me:room.players.find(p=>p.keyHash===keyHash)?.id??null,players:room.players.map(({keyHash,...p})=>({...p,claimed:!!keyHash})),winners:room.status==='finished'?winners(room.players):[]};}
export async function api(request,env){try{
 const url=new URL(request.url),parts=url.pathname.split('/').filter(Boolean),raw=request.headers.get('Authorization')?.replace(/^Bearer /,'')||'';
 if(raw.length>200)fail('Неверный ключ',401);
 const keyHash=raw?await hash(raw):'';
 if(request.method==='POST'&&parts.length===2&&parts[1]==='games'){
  const b=await body(request);if(!Array.isArray(b.names)||b.names.length<2||b.names.length>8||b.names.some(n=>typeof n!=='string'||!n.trim()||n.trim().length>24))fail('Добавьте от 2 до 8 имён, до 24 символов каждое');
  const names=b.names.map(n=>n.trim());if(new Set(names.map(n=>n.toLowerCase())).size!==names.length)fail('Имена игроков должны отличаться');
  const secret=token(),kh=await hash(secret),id=crypto.randomUUID().replaceAll('-','').slice(0,16);
  const room={id,revision:0,status:'playing',created:Date.now(),finished:null,hostHash:kh,players:names.map((name,i)=>({id:'p'+i,name,keyHash:i===0?kh:null,scores:{}}))};
  await env.DB.prepare('INSERT INTO games(id,data,revision) VALUES(?,?,0)').bind(id,JSON.stringify(room)).run();
  return json({game:view(room,kh),token:secret},201);
 }
 if(parts[1]!=='games'||!parts[2]||!/^[a-f0-9]{16}$/.test(parts[2]))return json({error:'Партия не найдена'},404);
 const id=parts[2],action=parts[3];
 if(request.method==='GET'&&!action){const room=await get(env,id);return json({game:view(room,keyHash)});}
 if(request.method!=='POST')return json({error:'Метод не поддерживается'},405);
 const b=await body(request);
 for(let attempt=0;attempt<5;attempt++){
  const room=await get(env,id),revision=room.revision;let newToken=null;
  if(action==='claim'){
   if(room.status!=='playing')fail('Партия уже завершена',409);
   if(room.players.some(p=>p.keyHash===keyHash)&&keyHash)fail('На этом устройстве уже выбран игрок',409);
   const p=room.players.find(p=>p.id===b.player);if(!p)fail('Игрок не найден');if(p.keyHash)fail('Этот игрок уже подключился',409);
   newToken=token();p.keyHash=await hash(newToken);
  }else if(action==='score'){
   const p=room.players.find(p=>p.id===b.player);if(!p||!keyHash||p.keyHash!==keyHash)fail('Можно заполнять только свою колонку',403);
   if(room.status!=='playing')fail('Партия завершена. Ведущий может открыть её для исправлений',409);
   if((b.doubled!==undefined&&typeof b.doubled!=='boolean')||!validScore(b.category,b.value))fail('Недопустимые очки для этой категории');
   if((p.scores[b.category]??null)!==b.expected)fail('Эта ячейка уже изменилась. Откройте её ещё раз',409);
   p.doubles??={};
   if(b.value===null){delete p.scores[b.category];delete p.doubles[b.category];}else{p.scores[b.category]=scoredValue(b.value,b.doubled);if(b.doubled&&b.value>0)p.doubles[b.category]=true;else delete p.doubles[b.category];}
   if(complete(room.players)){room.status='finished';room.finished=Date.now();}
  }else if(action==='reopen'){
   if(keyHash!==room.hostHash)fail('Только ведущий может открыть партию',403);
   room.status='playing';room.finished=null;
  }else fail('Действие не найдено',404);
  room.revision++;
  const result=await env.DB.prepare('UPDATE games SET data=?,revision=? WHERE id=? AND revision=?').bind(JSON.stringify(room),room.revision,id,revision).run();
  if(result.meta.changes)return json({game:view(room,newToken?await hash(newToken):keyHash),...(newToken?{token:newToken}:{})});
 }
 fail('Другой игрок вносит изменения. Попробуйте ещё раз',409);
}catch(e){if(!e.status)console.error('Yatzy API error',e);return json({error:e.status?e.message:'Не удалось сохранить. Попробуйте ещё раз'},e.status||500);}}
async function get(env,id){const row=await env.DB.prepare('SELECT data FROM games WHERE id=?').bind(id).first();if(!row)fail('Партия не найдена. Проверьте ссылку',404);return JSON.parse(row.data);}
async function body(r){if(Number(r.headers.get('Content-Length'))>5000)fail('Слишком большой запрос',413);let text=await r.text();if(text.length>5000)fail('Слишком большой запрос',413);try{return JSON.parse(text);}catch{fail('Некорректный запрос');}}
