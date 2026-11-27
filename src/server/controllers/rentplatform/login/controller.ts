import { NextRequest,NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession,verifyPassword,hashPassword } from "@/lib/auth";
import { loginGate,loginResult,logEvent } from "@/lib/security";
export async function handlePOST(req:NextRequest){
 const b=await req.json(),username=String(b.username||'').trim(),password=String(b.password||'');
 if(username.length>80||Buffer.byteLength(password)>72)return NextResponse.json({error:'bad_credentials'},{status:401});
 const gate='administrator';
 if(!await loginGate(gate))return NextResponse.json({error:'temporarily_locked'},{status:429,headers:{'Retry-After':'900'}});
 const [u,h]=await Promise.all([db.setting.findUnique({where:{key:'admin_username'}}),db.setting.findUnique({where:{key:'admin_hash'}})]);
 const valid=h?await verifyPassword(password,h.value):false;
 const ok=!!u&&u.value===username&&valid;
 await loginResult(gate,ok);
 if(!ok)return NextResponse.json({error:'bad_credentials'},{status:401});
 if(Number(h!.value.split('$')[2])<12)await db.setting.update({where:{key:'admin_hash'},data:{value:await hashPassword(password)}});
 await createSession(`ADMIN:${username}`,true);await logEvent('login.admin.success',{actor:username});
 return NextResponse.json({ok:true});
}


