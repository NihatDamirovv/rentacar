import {withSecurity} from '@/lib/security';
import {NextRequest,NextResponse} from 'next/server';
import {db} from '@/lib/db';
import {isAdmin,adminActor} from '@/lib/auth';
import {saveWheelRule} from '@/lib/wheel-settings';
import {WheelError} from '@/lib/wheel-math';
export async function handleGET(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});
 const q=(req.nextUrl.searchParams.get('q')||'').trim().slice(0,100),page=Math.max(0,Math.min(100000,parseInt(req.nextUrl.searchParams.get('page')||'0',10)||0));
 const where=q?{OR:[{name:{contains:q}},{surname:{contains:q}},{phone:{contains:q}}]}:{};
 const [users,total]=await Promise.all([db.user.findMany({where,orderBy:[{createdAt:'desc'},{id:'asc'}],skip:page*25,take:25,select:{id:true,name:true,surname:true,phone:true,wheelRule:{include:{prize:{select:{label:true,active:true,archived:true}}}}}}),db.user.count({where})]);
 return NextResponse.json({users,page,hasMore:(page+1)*25<total,total});
}
export async function handlePUT(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});const body=await req.json(),actor=await adminActor();
 try{const rule=await db.$transaction(tx=>saveWheelRule(tx,body,actor));return NextResponse.json({ok:true,rule})}
 catch(e){if(e instanceof WheelError)return NextResponse.json({error:e.message},{status:e.message==='stale_rule'?409:400});if(['P2034','P2002'].includes((e as {code?:string}).code||''))return NextResponse.json({error:'stale_rule'},{status:409});throw e}
}


