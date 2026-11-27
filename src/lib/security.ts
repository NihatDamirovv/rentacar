import { NextRequest,NextResponse } from "next/server";
import { db } from "./db";
import { checkCsrf,digest,safeMatch } from "./security-crypto";
import { SESSION_COOKIE,isAdmin } from "./auth";
import { appendFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
export class HttpError extends Error { status:number; constructor(message:string,status=400){super(message);this.status=status} }
export async function logEvent(event:string,fields:Record<string,unknown>={}){
 const dir=resolve(/* turbopackIgnore: true */ process.env.LOG_DIR||'private/logs');
 const publicDir=resolve('public');if(dir===publicDir||dir.startsWith(publicDir+'/')||dir.startsWith(publicDir+'\\'))throw Error('LOG_DIR must be private');
 await mkdir(dir,{recursive:true,mode:0o700});await appendFile(resolve(dir,`${new Date().toISOString().slice(0,10)}.jsonl`),JSON.stringify({time:new Date().toISOString(),event,...fields})+'\n',{mode:0o600});
}
export function clientKey(req:NextRequest){
 // Enable only behind a trusted proxy which overwrites this header and blocks direct access.
 return process.env.TRUST_PROXY==='1'?(req.headers.get('x-real-ip')||'unknown'):'shared';
}
export async function limit(key:string,max:number,windowMs:number){
 const id=digest(key),now=new Date();
 return db.$transaction(async tx=>{const row=await tx.rateLimit.findUnique({where:{key:id}});if(!row||row.resetAt<=now){await tx.rateLimit.upsert({where:{key:id},create:{key:id,count:1,resetAt:new Date(+now+windowMs)},update:{count:1,resetAt:new Date(+now+windowMs)}});return true}if(row.count>=max)return false;await tx.rateLimit.update({where:{key:id},data:{count:{increment:1}}});return true});
}
export async function loginGate(key:string){return limit('login:'+key,5,15*60_000)}
export async function loginResult(key:string,ok:boolean){
 if(ok){await db.rateLimit.deleteMany({where:{key:digest('login:'+key)}});return}
 await logEvent('login.failed',{account:digest(key)});
}
function validateTree(v:unknown,depth=0){
 if(depth>8)throw new HttpError('invalid_input');
 if(typeof v==='string'&&v.length>4000)throw new HttpError('input_too_long');
 if(typeof v==='number'&&!Number.isFinite(v))throw new HttpError('invalid_number');
 if(Array.isArray(v)){if(v.length>500)throw new HttpError('too_many_items');v.forEach(x=>validateTree(x,depth+1))}
 else if(v&&typeof v==='object'){for(const [k,x]of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))throw new HttpError('invalid_key');validateTree(x,depth+1)}}
}
export function withSecurity<T extends unknown[]>(handler:(req:NextRequest,...args:T)=>Promise<Response>){return async(req:NextRequest,...args:T)=>{
 const requestId=crypto.randomUUID();
 try{
  const path=req.nextUrl.pathname,mutation=!['GET','HEAD','OPTIONS'].includes(req.method);
  if((path==='/api/rentplatform'||path.startsWith('/api/rentplatform/'))&&!['/api/rentplatform/login'].includes(path)&&!await isAdmin())return NextResponse.json({error:'forbidden'},{status:403});
  if(mutation){
   const expected=new URL(process.env.SITE_URL||req.url).origin;
   if(req.headers.get('origin')!==expected||req.headers.get('sec-fetch-site')==='cross-site')throw new HttpError('invalid_origin',403);
   const token=req.headers.get('x-csrf-token')||'',cookie=req.cookies.get('rentacardost_csrf')?.value||'',session=req.cookies.get(SESSION_COOKIE)?.value||'';
   if(!token||!safeMatch(token,cookie)||!checkCsrf(token,session))throw new HttpError('csrf_failed',403);
   if(!await limit('request:'+path+':'+clientKey(req),path.endsWith('/login')?30:60,60_000))throw new HttpError('rate_limited',429);
   const max=path==='/api/rentplatform/upload'?6*1024*1024:128*1024;
   // Read through a bounded stream: Content-Length alone is not trusted.
   const reader=req.clone().body?.getReader();let size=0;const chunks:Uint8Array[]=[];
   if(reader){while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>max){void reader.cancel();throw new HttpError('body_too_large',413)}chunks.push(r.value)}}
   if(size&&path!=='/api/rentplatform/upload'){
    if(!req.headers.get('content-type')?.startsWith('application/json'))throw new HttpError('json_required',415);
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new HttpError('invalid_json')}
    if(!body||typeof body!=='object'||Array.isArray(body))throw new HttpError('invalid_body');validateTree(body);
    if(body.website)throw new HttpError('spam_rejected');
   }
  }
  const response=await handler(req,...args);
  if(!path.startsWith('/api/media/'))response.headers.set('Cache-Control','no-store');response.headers.set('X-Request-Id',requestId);
  if(mutation)await logEvent('api.mutation',{requestId,path,method:req.method,status:response.status});
  return response;
 }catch(e){const status=e instanceof HttpError?e.status:500;await logEvent('api.error',{requestId,status,error:e instanceof Error?e.message:'unknown'}).catch(()=>{});return NextResponse.json({error:status===500?'internal_error':(e as Error).message,requestId},{status,headers:{'Cache-Control':'no-store',...(status===429?{'Retry-After':'900'}:{})}})}
}}
