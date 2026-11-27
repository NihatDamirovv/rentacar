import {DatabaseSync} from 'node:sqlite';
import {readFile,mkdtemp,cp,rm} from 'node:fs/promises';
import {resolve,join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const root=resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Pass a backup directory');
const manifest=JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
for(const file of manifest.files){const p=resolve(root,file.path);if(!p.startsWith(root+sep))throw Error('Unsafe manifest path');const hash=createHash('sha256').update(await readFile(p)).digest('hex');if(hash!==file.sha256)throw Error('Checksum mismatch: '+file.path)}
const temp=await mkdtemp(join(tmpdir(),'rentacardost-restore-'));
try{await cp(join(root,'database.sqlite'),join(temp,'restored.sqlite'));const db=new DatabaseSync(join(temp,'restored.sqlite'));try{if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Restore integrity failed');console.log(JSON.stringify({verified:true,files:manifest.files.length,tables:db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t=>t.name)}))}finally{db.close()}}finally{await rm(temp,{recursive:true})}
