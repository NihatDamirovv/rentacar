import type { Prisma } from '@prisma/client';
import { WheelError,percentToBps,probabilities,checkRule } from './wheel-math';
const int=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
export function parseWheelSettings(b:Record<string,unknown>){
 if(typeof b.enabled!=='boolean'||!int(b.periodHours,1,8760)||!int(b.codeValidHours,1,720)||typeof b.revision!=='string'||!Number.isFinite(Date.parse(b.revision)))throw new WheelError('invalid_config');
 if(!Array.isArray(b.prizes)||!b.prizes.length||b.prizes.length>60)throw new WheelError('invalid_prizes');
 const ids=new Set<string>();
 const prizes=b.prizes.map((raw:unknown,index:number)=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new WheelError('invalid_prize');const p=raw as Record<string,unknown>;
  const id=typeof p.id==='string'?p.id:'';
  if(id){if(ids.has(id)||id.length>100)throw new WheelError('duplicate_prize');ids.add(id)}
  if(typeof p.label!=='string'||!p.label.trim()||p.label.length>180||typeof p.active!=='boolean'||typeof p.isEmpty!=='boolean')throw new WheelError('invalid_prize');
  const probabilityBps=percentToBps(p.chancePercent);
  const discountPercent=p.discountPercent==null||p.discountPercent===''?null:p.discountPercent;
  const freeCarSlug=p.freeCarSlug==null||p.freeCarSlug===''?null:p.freeCarSlug;
  const freeDays=p.freeDays==null||p.freeDays===''?null:p.freeDays;
  if(!p.isEmpty){
   if(discountPercent!==null){if(!int(discountPercent,1,95)||freeCarSlug!==null||freeDays!==null)throw new WheelError('invalid_reward')}
   else if(typeof freeCarSlug!=='string'||freeCarSlug.length>100||!int(freeDays,1,30))throw new WheelError('invalid_reward');
  }
  const image=p.image==null||p.image===''?null:p.image;
  if(image!==null&&(typeof image!=='string'||!/^\/(cars\/[a-zA-Z0-9._-]+\.(webp|png|jpe?g)|api\/media\/[a-z0-9]+)$/.test(image)))throw new WheelError('invalid_image');
  if(typeof p.color!=='string'||!/^#[a-f\d]{6}$/i.test(p.color))throw new WheelError('invalid_color');
  return {id,label:p.label.trim(),isEmpty:p.isEmpty,active:p.active,probabilityBps,discountPercent:p.isEmpty?null:discountPercent as number|null,freeCarSlug:p.isEmpty?null:freeCarSlug as string|null,freeDays:p.isEmpty?null:freeDays as number|null,image,color:p.color,sortOrder:index};
 });
 if(prizes.filter(p=>p.active).reduce((n,p)=>n+p.probabilityBps,0)!==10000)throw new WheelError('probability_total_100');
 return {enabled:b.enabled,periodHours:b.periodHours as number,codeValidHours:b.codeValidHours as number,revision:b.revision,prizes};
}
export async function saveWheelSettings(tx:Prisma.TransactionClient,body:Record<string,unknown>,actor:string){
 const parsed=parseWheelSettings(body);
 const current=await tx.wheelConfig.findUniqueOrThrow({where:{id:'main'}});
 if(current.updatedAt.toISOString()!==parsed.revision)throw new WheelError('stale_config');
 const previous=await tx.wheelPrize.findMany({where:{configId:'main',archived:false}});
 const oldIds=new Set(previous.map(p=>p.id));
 for(const p of parsed.prizes){if(p.id&&!oldIds.has(p.id))throw new WheelError('unknown_prize');if(p.freeCarSlug&&!await tx.car.findFirst({where:{slug:p.freeCarSlug,active:true}}))throw new WheelError('car_not_found')}
 const prospective=parsed.prizes.map((p,i)=>({...p,id:p.id||`new-${i}`,weight:0}));
 const rules=await tx.wheelUserRule.findMany({where:{enabled:true}});
 for(const rule of rules)checkRule(prospective,rule);
 const updated=await tx.wheelConfig.updateMany({where:{id:'main',updatedAt:current.updatedAt},data:{enabled:parsed.enabled,periodHours:parsed.periodHours,codeValidHours:parsed.codeValidHours,updatedAt:new Date(Math.max(Date.now(),+current.updatedAt+1))}});
 if(updated.count!==1)throw new WheelError('stale_config');
 const retained=new Set(parsed.prizes.filter(p=>p.id).map(p=>p.id));
 for(const old of previous)if(!retained.has(old.id))await tx.wheelPrize.update({where:{id:old.id},data:{active:false,archived:true,probabilityBps:0}});
 for(const {id,...data}of parsed.prizes){if(id)await tx.wheelPrize.update({where:{id},data});else await tx.wheelPrize.create({data:{...data,configId:'main',weight:0}})}
 await tx.auditLog.create({data:{actor,action:'wheel.settings.updated',entityId:'main',before:JSON.stringify({config:current,prizes:previous}),after:JSON.stringify(parsed)}});
}
export async function saveWheelRule(tx:Prisma.TransactionClient,b:Record<string,unknown>,actor:string){
 if(typeof b.userId!=='string'||!b.userId||b.userId.length>100||typeof b.prizeId!=='string'||typeof b.enabled!=='boolean'||typeof b.restart!=='boolean'||!int(b.everyN,1,1000)||!['OTHER_PRIZES','EMPTY'].includes(String(b.otherSpins)))throw new WheelError('invalid_rule');
 if(b.revision!==null&&(typeof b.revision!=='string'||!Number.isFinite(Date.parse(b.revision))))throw new WheelError('invalid_rule');
 if(!await tx.user.findUnique({where:{id:b.userId}}))throw new WheelError('user_not_found');
 const old=await tx.wheelUserRule.findUnique({where:{userId:b.userId}});
 if((old?.updatedAt.toISOString()??null)!==b.revision)throw new WheelError('stale_rule');
 const all=await tx.wheelPrize.findMany({where:{configId:'main',archived:false},orderBy:[{sortOrder:'asc'},{id:'asc'}]});
 const target=all.find(p=>p.id===b.prizeId);
 if(!target||target.isEmpty||(!target.active&&b.enabled))throw new WheelError('rule_prize_unavailable');
 const changed=!!old&&(old.prizeId!==b.prizeId||old.everyN!==b.everyN||old.otherSpins!==b.otherSpins);
 const data={prizeId:b.prizeId,everyN:b.everyN as number,otherSpins:String(b.otherSpins),enabled:b.enabled,progress:b.restart||changed?0:old?.progress??0};
 if(data.enabled)checkRule(probabilities(all),data);
 const cfg=await tx.wheelConfig.findUniqueOrThrow({where:{id:'main'}});
 await tx.wheelConfig.update({where:{id:'main'},data:{updatedAt:new Date(Math.max(Date.now(),+cfg.updatedAt+1))}});
 const saved=await tx.wheelUserRule.upsert({where:{userId:b.userId},create:{userId:b.userId,...data},update:{...data,updatedAt:new Date(Math.max(Date.now(),+(old?.updatedAt||0)+1))}});
 await tx.auditLog.create({data:{actor,action:'wheel.user_rule.updated',entityId:b.userId,before:old?JSON.stringify(old):null,after:JSON.stringify(saved)}});
 return saved;
}
