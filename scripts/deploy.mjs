import './build.mjs';
import {readFile} from 'node:fs/promises';
const account='1dfa4e88f611025349bde0a55113f9f6',db='114cc313-886e-4850-9d21-407b7eced8d3',token=process.env.CLOUDFLARE_API_TOKEN;if(!token)throw new Error('Set CLOUDFLARE_API_TOKEN in the environment');
const form=new FormData();form.append('metadata',new Blob([JSON.stringify({main_module:'worker.mjs',compatibility_date:'2026-11-01',bindings:[{type:'d1',name:'DB',id:db}]})],{type:'application/json'}));for(const f of ['worker.mjs','api.mjs','rules.mjs','assets.mjs'])form.append(f,new Blob([await readFile(new URL('../dist/'+f,import.meta.url))],{type:'application/javascript+module'}),f);
const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/yatzy`,{method:'PUT',headers:{Authorization:'Bearer '+token},body:form});const result=await r.json();if(!r.ok||!result.success)throw new Error(JSON.stringify(result.errors));console.log('Deployed yatzy.aleksenko.pro');
