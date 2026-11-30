import {DatabaseSync} from 'node:sqlite';
export function database(path=':memory:') {
 const db=new DatabaseSync(path);
 db.exec('CREATE TABLE IF NOT EXISTS games(id TEXT PRIMARY KEY,data TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0)');
 return {
  prepare(sql) {
   return {
    bind(...args) {
     return {
      async first(){return db.prepare(sql).get(...args);},
      async run(){const r=db.prepare(sql).run(...args);return {meta:{changes:Number(r.changes)}};}
     };
    }
   };
  }
 };
}
