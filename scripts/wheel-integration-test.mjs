/** End-to-end tests against the explicitly isolated local wheel QA server/database. */
import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import bcrypt from 'bcryptjs';
import {randomBytes,createHash} from 'node:crypto';
import {writeFile,mkdir} from 'node:fs/promises';
if(process.env.ALLOW_TEST_MUTATIONS!=='1'||!process.env.DATABASE_URL?.endsWith('/private/wheel-qa.db'))throw Error('Requires ALLOW_TEST_MUTATIONS=1 and the isolated private/wheel-qa.db database');
const base=process.env.TEST_URL||'http://127.0.0.1:3107';if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Local QA server only');
const db=new PrismaClient(),events=[];
const mark=s=>{events.push(s);console.log('PASS '+s)};
function client(){const jar=new Map();return {jar,async call(path,method='GET',body,csrf=true){const headers={Origin:base,Cookie:[...jar].map(([k,v])=>`${k}=${v}`).join('; ')};if(method!=='GET'&&csrf){const c=await this.call('/api/csrf');assert.equal(c.status,200);headers['X-CSRF-Token']=c.body.token;headers.Cookie=[...jar].map(([k,v])=>`${k}=${v}`).join('; ')}if(body!==undefined)headers['Content-Type']='application/json';const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});for(const c of r.headers.getSetCookie()){const pair=c.split(';')[0],i=pair.indexOf('=');jar.set(pair.slice(0,i),pair.slice(i+1))}const text=await r.text();let data;try{data=JSON.parse(text)}catch{data={text:text.slice(0,700)}}return {status:r.status,body:data,headers:r.headers}}}}
const admin=client(),customer=client(),other=client(),guest=client();
const ok=r=>assert.equal(r.status,200,JSON.stringify(r.body));
async function config(){const r=await admin.call('/api/rentplatform/wheel');ok(r);return r.body}
async function save(prizes,extra={}){const c=await config();return admin.call('/api/rentplatform/wheel','PUT',{enabled:true,periodHours:1,codeValidHours:24,revision:c.config.updatedAt,prizes,...extra})}
async function spin(c,u){await db.user.update({where:{id:u.id},data:{lastSpinAt:null}});return c.call('/api/wheel/spin','POST')}
try{
 ok(await guest.call('/api/cars'));
 await db.wheelUserRule.updateMany({data:{enabled:false}});
 const password=randomBytes(24).toString('hex'),username='wheel-qa-admin';
 for(const [key,value]of [['admin_username',username],['admin_hash',await bcrypt.hash(password,12)]])await db.setting.upsert({where:{key},create:{key,value},update:{value}});
 await writeFile('private/wheel-qa-login.json',JSON.stringify({username,password}),{mode:0o600});
 assert.equal((await guest.call('/api/rentplatform/wheel')).status,403);ok(await admin.call('/api/rentplatform/login','POST',{username,password}));
 const stamp=Date.now().toString();
 async function makeCustomer(c,name){const u=await db.user.create({data:{name,surname:'Test',phone:'+994'+stamp+name.length,passwordHash:await bcrypt.hash(randomBytes(20).toString('hex'),12),promoCode:'QA-'+randomBytes(8).toString('hex')}});const token=randomBytes(32).toString('hex');await db.session.create({data:{token:createHash('sha256').update(token).digest('hex'),userId:u.id,expiresAt:new Date(Date.now()+3600000)}});c.jar.set('rentacardost_session',token);return u}
 const user=await makeCustomer(customer,'Sınaq'),outsider=await makeCustomer(other,'BaşqaSınaq');
 assert.equal((await customer.call('/api/rentplatform/wheel')).status,403);assert.equal((await customer.call('/api/rentplatform/wheel/rules','PUT',{})).status,403);assert.equal((await admin.call('/api/rentplatform/wheel','PUT',{},false)).status,403);mark('Admin authorization and CSRF protection');
 const initial=await config();let prizes=initial.prizes;const target=prizes.find(p=>!p.isEmpty),alternative=prizes.find(p=>!p.isEmpty&&p.id!==target.id),empty=prizes.find(p=>p.isEmpty);assert.ok(target&&alternative&&empty);
 prizes=prizes.map(p=>({...p,active:[target.id,alternative.id,empty.id].includes(p.id),chancePercent:p.id===target.id?'20':p.id===alternative.id?'30':p.id===empty.id?'50':'0'}));
 const invalid=prizes.map(p=>p.id===empty.id?{...p,chancePercent:'49.99'}:p);const before=await db.wheelConfig.findUnique({where:{id:'main'}});assert.equal((await save(invalid,{periodHours:2})).status,400);assert.equal((await db.wheelConfig.findUnique({where:{id:'main'}})).periodHours,before.periodHours);mark('Invalid percentage total rejected atomically');
 ok(await save(prizes));const stale=await admin.call('/api/rentplatform/wheel','PUT',{enabled:true,periodHours:1,codeValidHours:24,revision:initial.config.updatedAt,prizes});assert.equal(stale.status,409);mark('Stale admin configuration cannot overwrite new settings');
 const previousDraftCount=prizes.filter(p=>['Yeni A','Yeni B'].includes(p.label)).length;
 const duplicateDrafts=[...prizes,...['Yeni A','Yeni B'].map(label=>({id:'',label,isEmpty:true,active:false,chancePercent:'0',discountPercent:null,freeCarSlug:null,freeDays:null,image:null,color:'#101010'}))];ok(await save(duplicateDrafts));prizes=(await config()).prizes;assert.equal(prizes.filter(p=>['Yeni A','Yeni B'].includes(p.label)).length,previousDraftCount+2);mark('Multiple new prizes get distinct persisted IDs');
 let ruleResponse=await admin.call('/api/rentplatform/wheel/rules','PUT',{userId:user.id,prizeId:target.id,everyN:3,otherSpins:'OTHER_PRIZES',enabled:true,restart:false,revision:null});ok(ruleResponse);
 const wins=[];for(let i=1;i<=6;i++){const r=await spin(customer,user);ok(r);assert.equal(r.body.prizeId===target.id,i%3===0);if(r.body.prizeId===target.id)wins.push(i);if(i===1){const before=await db.wheelUserRule.findUnique({where:{userId:user.id}});assert.equal((await customer.call('/api/wheel/spin','POST')).status,429);assert.equal((await db.wheelUserRule.findUnique({where:{userId:user.id}})).progress,before.progress)}}assert.deepEqual(wins,[3,6]);assert.equal((await db.wheelUserRule.findUnique({where:{userId:user.id}})).awards,2);mark('Exact wins on spins 3 and 6, no target between; cooldown does not advance rule');
 const codeCount=await db.code.count({where:{userId:user.id,prizeId:target.id}});assert.equal(codeCount,2);assert.equal(await db.spin.count({where:{userId:user.id,decisionSource:'USER_RULE'}}),2);mark('Guaranteed rewards issue codes and retain spin history');
 assert.equal((await save(prizes.map(p=>p.id===target.id?{...p,active:false,chancePercent:'0'}:p.id===empty.id?{...p,chancePercent:'70'}:p))).status,400);mark('Active personal rule protects its prize against deactivation');
 let current=await db.wheelUserRule.findUnique({where:{userId:user.id}});
 ok(await admin.call('/api/rentplatform/wheel/rules','PUT',{userId:user.id,prizeId:target.id,everyN:3,otherSpins:'EMPTY',enabled:true,restart:true,revision:current.updatedAt.toISOString()}));
 prizes=prizes.map(p=>({...p,chancePercent:p.id===target.id?'0':p.id===alternative.id?'20':p.id===empty.id?'80':'0'}));ok(await save(prizes));
 for(let i=1;i<=3;i++){const r=await spin(customer,user);ok(r);assert.equal(r.body.prizeId,i===3?target.id:empty.id)}mark('Empty-only intervening spins; explicit personal award overrides global 0%');
 const previous=await db.wheelUserRule.findUnique({where:{userId:user.id}});ok(await spin(customer,user));const staleRule=await admin.call('/api/rentplatform/wheel/rules','PUT',{userId:user.id,prizeId:target.id,everyN:3,otherSpins:'EMPTY',enabled:true,restart:false,revision:previous.updatedAt.toISOString()});assert.equal(staleRule.status,409);mark('Admin cannot overwrite progress changed by a concurrent spin');
 await db.user.update({where:{id:user.id},data:{lastSpinAt:null}});const countBefore=await db.spin.count({where:{userId:user.id}});const race=await Promise.all([customer.call('/api/wheel/spin','POST'),customer.call('/api/wheel/spin','POST')]);assert.equal(race.filter(r=>r.status===200).length,1);assert.equal(await db.spin.count({where:{userId:user.id}}),countBefore+1);mark('Concurrent spin requests create only one successful spin');
 current=await db.wheelUserRule.findUnique({where:{userId:user.id}});const progress=current.progress;
 ok(await admin.call('/api/rentplatform/wheel/rules','PUT',{userId:user.id,prizeId:target.id,everyN:3,otherSpins:'EMPTY',enabled:false,restart:false,revision:current.updatedAt.toISOString()}));
 prizes=prizes.map(p=>({...p,chancePercent:p.id===empty.id?'100':'0'}));ok(await save(prizes));for(const [c,u]of [[customer,user],[other,outsider]]){const r=await spin(c,u);ok(r);assert.equal(r.body.prizeId,empty.id)}assert.equal((await db.wheelUserRule.findUnique({where:{userId:user.id}})).progress,progress);mark('Paused rule preserves progress and other users follow global 100% distribution');
 const publicState=await customer.call('/api/wheel');ok(publicState);assert.ok(publicState.body.prizes.every(p=>!('probabilityBps'in p)&&!('weight'in p)));assert.ok(!('wheelRule'in publicState.body));
 const results=await admin.call('/api/rentplatform/wheel/rules?q='+encodeURIComponent(user.phone));ok(results);assert.equal(results.body.users.length,1);assert.equal(results.body.users[0].id,user.id);mark('Search selects the correct user; administrative rule data stays private');
 assert.ok(await db.auditLog.count({where:{action:'wheel.user_rule.updated',entityId:user.id}})>=3);assert.ok(await db.auditLog.count({where:{action:'wheel.settings.updated'}})>=1);mark('Settings, personal rules and awarded spins are audited');
 await mkdir('private/reports',{recursive:true});await writeFile('private/reports/wheel-integration-results.json',JSON.stringify({passed:events.length,events,at:new Date().toISOString()},null,2));console.log(`All ${events.length} HTTP integration checks passed.`);
}finally{await db.$disconnect()}
