import './build.mjs';
import {createServer} from 'node:http';
import {database} from './db.mjs';
const worker=(await import('../dist/worker.mjs')).default,env={DB:database()};
const argPort=process.argv.indexOf('--port');
const port=Number(argPort>=0?process.argv[argPort+1]:process.env.PORT||3000);
createServer(async(req,res)=>{try{const chunks=[];for await(const chunk of req)chunks.push(chunk);const r=await worker.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})}),env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));}catch(e){console.error(e);res.writeHead(500);res.end('Error');}}).listen(port,'0.0.0.0',()=>console.log('Yatzy ready on '+port));
