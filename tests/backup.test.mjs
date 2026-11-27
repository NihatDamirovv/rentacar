import {execFileSync} from "node:child_process";
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {backupProject} from '../scripts/backup.mjs';
test('Actual SQLite backup preserves bookings, WAL data, source and integrity',async()=>{
 const base=await mkdtemp(resolve('../qa-backup-'));const root=join(base,'app');await mkdir(root);await writeFile(join(root,'example.txt'),'RentacarDost');const source=join(base,'live.sqlite');const db=new DatabaseSync(source);
 try{db.exec('PRAGMA journal_mode=WAL; CREATE TABLE Reservation(id TEXT PRIMARY KEY,status TEXT);');db.prepare('INSERT INTO Reservation VALUES(?,?)').run('preserved-booking','PENDING');const target=await backupProject({root,dbPath:source,destination:join(base,'backups'),retention:false});const restored=new DatabaseSync(join(target,'database.sqlite'));
 try{assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(restored.prepare('SELECT status FROM Reservation WHERE id=?').get('preserved-booking').status,'PENDING')}finally{restored.close()}
 assert.equal(await readFile(join(target,'files','example.txt'),'utf8'),'RentacarDost');assert.ok(JSON.parse(await readFile(join(target,'manifest.json'),'utf8')).files.length>=2);
 const verification=execFileSync(process.execPath,['scripts/verify-backup.mjs',target],{encoding:'utf8'});assert.equal(JSON.parse(verification).verified,true)
 }finally{db.close();await rm(base,{recursive:true})}
});
