import { DatabaseSync,backup } from 'node:sqlite';
import { mkdir,cp,readdir,readFile,writeFile,stat,rm } from 'node:fs/promises';
import { resolve,join,relative,isAbsolute } from 'node:path';
import { createHash,randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
export async function backupProject(options={}){
 const root=resolve(options.root||process.cwd());
 const dbPath=options.dbPath||(process.env.DATABASE_URL||'').replace(/^file:/,'');
 if(!isAbsolute(dbPath))throw Error('DATABASE_URL must specify an existing absolute SQLite path');
 await stat(dbPath);
 const destination=resolve(options.destination||process.env.BACKUP_DIR||join(root,'..','backups'));
 const inside=relative(root,destination);if(!inside.startsWith('..')&&!isAbsolute(inside))throw Error('BACKUP_DIR must be outside application source');
 await mkdir(destination,{recursive:true,mode:0o700});
 const id='backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'-'+randomBytes(3).toString('hex');
 const target=join(destination,id);await mkdir(target,{mode:0o700});
 const source=new DatabaseSync(dbPath,{readOnly:true});
 try{await backup(source,join(target,'database.sqlite'))}finally{source.close()}
 const check=new DatabaseSync(join(target,'database.sqlite'));
 check.exec('PRAGMA journal_mode=DELETE');
 try{if(check.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup integrity failed')}finally{check.close()}
 const exclude=new Set(['node_modules','.next','.git','private','.env','.env.local','dev.log','npm-debug.log']);
 await cp(root,join(target,'files'),{recursive:true,filter:p=>{const parts=relative(root,p).split(/[\\/]/);return !parts.some(part=>exclude.has(part)||part.endsWith('.db')||part.endsWith('.db-wal')||part.endsWith('.db-shm'))}});
 if(process.env.CONFIG_FILE){await cp(process.env.CONFIG_FILE,join(target,'private-config.env'))}
 const files=[];
 async function walk(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);if(e.isDirectory())await walk(p);else files.push({path:relative(target,p).replaceAll('\\','/'),sha256:createHash('sha256').update(await readFile(p)).digest('hex')})}}
 await walk(target);await writeFile(join(target,'manifest.json'),JSON.stringify({createdAt:new Date().toISOString(),database:'database.sqlite',files},null,2),{mode:0o600});
 // Only task-owned, complete backup directories older than 30 days are eligible.
 if(options.retention!==false)for(const e of await readdir(destination,{withFileTypes:true})){
  if(!e.isDirectory()||!/^backup-\d{4}-\d{2}-\d{2}T[\d-Z]+-[a-f0-9]{6}$/.test(e.name))continue;
  const p=resolve(destination,e.name);if(!p.startsWith(destination+'/')&&!p.startsWith(destination+'\\'))throw Error('Unsafe retention path');
  try{const manifest=JSON.parse(await readFile(join(p,'manifest.json'),'utf8'));if(Date.now()-Date.parse(manifest.createdAt)>30*86400_000)await rm(p,{recursive:true})}catch(e){if(e.code!=='ENOENT')throw e}
 }
 return target;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(await backupProject());
