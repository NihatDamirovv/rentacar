import { NextRequest,NextResponse } from "next/server";
import { issueCsrf,checkCsrf } from "@/lib/security-crypto";
import { SESSION_COOKIE } from "@/lib/auth";
export async function handleGET(req:NextRequest){
 if(req.headers.get('sec-fetch-site')==='cross-site')return NextResponse.json({error:'forbidden'},{status:403});
 const session=req.cookies.get(SESSION_COOKIE)?.value||'',old=req.cookies.get('rentacardost_csrf')?.value;
 const token=old&&checkCsrf(old,session)?old:issueCsrf(session);
 const r=NextResponse.json({token},{headers:{'Cache-Control':'no-store'}});r.cookies.set('rentacardost_csrf',token,{httpOnly:true,secure:process.env.NODE_ENV==='production'&&(process.env.SITE_URL||'').startsWith('https:'),sameSite:'strict',path:'/',maxAge:3600});return r;
}
