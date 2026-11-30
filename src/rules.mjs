export const CATEGORIES = [
 ...['Единицы','Двойки','Тройки','Четвёрки','Пятёрки','Шестёрки'].map((name,i)=>({id:'n'+(i+1),name,icon:String(i+1),hint:'Сумма всех костей со значением '+(i+1),values:[0,1,2,3,4,5].map(x=>x*(i+1))})),
 {id:'pair',name:'Пара',icon:'2×',hint:'Сумма двух одинаковых костей',values:[0,2,4,6,8,10,12]},
 {id:'pairs',name:'Две пары',icon:'2+2',hint:'Две разные пары, сумма четырёх костей',values:[0,6,8,10,12,14,16,18,20,22]},
 {id:'three',name:'Тройка',icon:'3×',hint:'Сумма трёх одинаковых костей',values:[0,3,6,9,12,15,18]},
 {id:'four',name:'Каре',icon:'4×',hint:'Сумма четырёх одинаковых костей',values:[0,4,8,12,16,20,24]},
 {id:'small',name:'Малый стрит',icon:'1–5',hint:'1, 2, 3, 4, 5 — 15 очков',values:[0,15]},
 {id:'large',name:'Большой стрит',icon:'2–6',hint:'2, 3, 4, 5, 6 — 20 очков',values:[0,20]},
 {id:'house',name:'Фулл-хаус',icon:'3+2',hint:'Тройка и другая пара, сумма пяти костей',values:[0,...new Set(Array.from({length:6},(_,i)=>i+1).flatMap(a=>Array.from({length:6},(_,i)=>i+1).filter(b=>a!==b).map(b=>3*a+2*b)))].sort((a,b)=>a-b)},
 {id:'chance',name:'Шанс',icon:'?',hint:'Сумма всех пяти костей',values:[0,...Array.from({length:26},(_,i)=>i+5)]},
 {id:'yatzy',name:'Yatzy',icon:'5×',hint:'Пять одинаковых костей — 50 очков',values:[0,50]}
];
export function totals(scores={}) {const upper=CATEGORIES.slice(0,6).reduce((s,c)=>s+(scores[c.id]??0),0);const bonus=upper>=63?50:0;return {upper,bonus,total:CATEGORIES.reduce((s,c)=>s+(scores[c.id]??0),0)+bonus,filled:CATEGORIES.filter(c=>scores[c.id]!=null).length};}
export function winners(players){const max=Math.max(...players.map(p=>totals(p.scores).total));return players.filter(p=>totals(p.scores).total===max).map(p=>p.id);}
export function complete(players){return players.every(p=>totals(p.scores).filled===CATEGORIES.length);}
export function validScore(id,value){const c=CATEGORIES.find(c=>c.id===id);return !!c&&(value===null||Number.isInteger(value)&&c.values.includes(value));}

export function scoredValue(value,doubled=false){return value===null?null:value*(doubled?2:1);}
