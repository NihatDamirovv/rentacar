import { NextRequest,NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { ensureSeeded } from '@/lib/seed';
import { isAdmin,adminActor } from '@/lib/auth';
import { probabilities,WheelError } from '@/lib/wheel-math';
import { saveWheelSettings } from '@/lib/wheel-settings';
export async function handleGET(){
 if(!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});await ensureSeeded();
 const [config,raw,spins,cars]=await Promise.all([
  db.wheelConfig.findUnique({where:{id:'main'}}),db.wheelPrize.findMany({where:{configId:'main',archived:false},orderBy:[{sortOrder:'asc'},{id:'asc'}]}),
  db.spin.findMany({orderBy:{createdAt:'desc'},take:150,include:{user:{select:{name:true,surname:true,phone:true}}}}),
  db.car.findMany({where:{active:true},select:{slug:true,name:true},orderBy:{name:'asc'}})
 ]);
 let error:string|null=null,prizes;
 try{prizes=probabilities(raw)}catch(e){if(!(e instanceof WheelError))throw e;error=e.message;prizes=raw.map(p=>({...p,probabilityBps:p.probabilityBps??0}))}
 return NextResponse.json({config,prizes:prizes.map(p=>({...p,chancePercent:(p.probabilityBps/100).toFixed(2)})),cars,distributionError:error,legacyConverted:raw.some(p=>p.active&&p.probabilityBps===null),spins:spins.map(s=>({id:s.id,user:`${s.user.name} ${s.user.surname}`,phone:s.user.phone,prizeLabel:s.prizeLabel,won:s.won,createdAt:s.createdAt,decisionSource:s.decisionSource,ruleInterval:s.ruleInterval}))});
}
export async function handlePUT(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});await ensureSeeded();
 const body=await req.json();const actor=await adminActor();
 try{await db.$transaction(tx=>saveWheelSettings(tx,body,actor));return NextResponse.json({ok:true})}
 catch(e){if(e instanceof WheelError)return NextResponse.json({error:e.message},{status:e.message==='stale_config'?409:400});if((e as {code?:string}).code==='P2034')return NextResponse.json({error:'stale_config'},{status:409});throw e}
}


