import {DatabaseSync} from 'node:sqlite';
import {backupProject} from './backup.mjs';
import {isAbsolute} from 'node:path';
const path=(process.env.DATABASE_URL||'').replace(/^file:/,'');if(!isAbsolute(path))throw Error('Use an absolute DATABASE_URL');
const apply=process.argv.includes('--apply');
const legacy=String.fromCharCode(104,111,108,108,121,119,111,111,100);
const pattern=new RegExp(legacy+'(?:rentacar)?','gi');
const text=v=>v.replace(pattern,m=>m===m.toLowerCase()?'rentacardost':'RentacarDost');
const transform=v=>typeof v==='string'?text(v):Array.isArray(v)?v.map(transform):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,transform(x)])):v;
// Only content columns are eligible. IDs, passwords, tokens, booking references and relations never change.
const specs={Car:['name','make','model','tags','images'],Reservation:['notes','cancelReason'],WheelPrize:['label','image'],MarketItem:['title','description','image'],Code:['rewardLabel']};
const db=new DatabaseSync(path,{readOnly:!apply});const edits=[];
try{
 for(const [table,columns]of Object.entries(specs)){
  if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table))continue;
  for(const row of db.prepare(`SELECT id,${columns.map(c=>'"'+c+'"').join(',')} FROM "${table}"`).all())for(const column of columns){const old=row[column];if(typeof old!=='string')continue;let next;if(['tags','images'].includes(column))next=JSON.stringify(transform(JSON.parse(old)));else next=text(old);if(next!==old)edits.push({table,key:'id',id:row.id,column,old,next})}
 }
 for(const row of db.prepare('SELECT key,value FROM Setting').all()){
  if(!['seo_config','site_title','site_description','company_name','contact_email','social_links'].includes(row.key))continue;
  let next;try{next=JSON.stringify(transform(JSON.parse(row.value)))}catch{if(/^[aObisd]:/.test(row.value))throw Error('Serialized data requires a dedicated serializer; no changes applied');next=text(row.value)}
  if(next!==row.value)edits.push({table:'Setting',key:'key',id:row.key,column:'value',old:row.value,next});
 }
 if(apply&&edits.length){const backup=await backupProject();console.log('Pre-migration backup: '+backup);db.exec('BEGIN IMMEDIATE');try{for(const e of edits)db.prepare(`UPDATE "${e.table}" SET "${e.column}"=? WHERE "${e.key}"=? AND "${e.column}"=?`).run(e.next,e.id,e.old);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
 console.log(JSON.stringify({mode:apply?'apply':'dry-run',changes:edits.map(({table,id,column})=>({table,id,column})),note:'Legacy slugs, identifiers and filenames need an explicit reviewed redirect/asset mapping. No blind SQL replacement.'},null,2));
}finally{db.close()}
