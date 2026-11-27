import { NextRequest,NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { trackPageView } from "@/lib/analytics";
export async function proxy(req:NextRequest){
 const production=process.env.NODE_ENV==='production';
 const https=production&&!!process.env.SITE_URL&&new URL(process.env.SITE_URL).protocol==="https:"; // HTTPS-only behaviour follows SITE_URL
 const origin=process.env.SITE_URL?new URL(process.env.SITE_URL).origin:req.nextUrl.origin;
 const nonce=randomBytes(18).toString('base64');
 const csp=`default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${production?'':" 'unsafe-eval'"}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob: data:${production?'':' ws: wss:'}; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';${https?' upgrade-insecure-requests;':''}`;
 const headers=new Headers(req.headers);headers.set('x-nonce',nonce);headers.set('Content-Security-Policy',csp);
 const lang=req.nextUrl.pathname.split('/')[1];headers.set('x-locale',['en','ru','ur','ar','tr'].includes(lang)?lang:'az');
 let response:NextResponse;
 if(https&&((process.env.TRUST_PROXY==='1'?req.headers.get('x-forwarded-proto'):req.nextUrl.protocol.replace(':',''))!=='https'))response=NextResponse.redirect(new URL(req.nextUrl.pathname+req.nextUrl.search,origin),308);
 else{
  const legacyHosts=(process.env.LEGACY_HOSTS||'').split(',').map(v=>v.trim()).filter(Boolean);
  if(legacyHosts.includes(req.nextUrl.hostname))response=NextResponse.redirect(new URL(req.nextUrl.pathname+req.nextUrl.search,origin),301);
  else if(!req.nextUrl.pathname.startsWith('/api/')&&!req.nextUrl.pathname.startsWith('/_next/')&&!/\.[a-z0-9]+$/i.test(req.nextUrl.pathname)){
   const rule=await db.redirect.findUnique({where:{source:req.nextUrl.pathname}});
   response=rule?NextResponse.redirect(new URL(rule.destination,origin),301):NextResponse.next({request:{headers}});
  }else response=NextResponse.next({request:{headers}});
 }
 response.headers.set('Content-Security-Policy',csp);
 response.headers.set('X-Frame-Options','DENY');response.headers.set('X-Content-Type-Options','nosniff');response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=(), payment=()');
 if(https)response.headers.set('Strict-Transport-Security','max-age=31536000; includeSubDomains');
 if(/^\/(rentplatform|api|profile|login|register)(\/|$)/.test(req.nextUrl.pathname)){response.headers.set('X-Robots-Tag','noindex, nofollow');response.headers.set('Cache-Control','no-store')}
 if(req.nextUrl.search)response.headers.set("X-Robots-Tag","noindex, follow");
 if(response.status<300)trackPageView(req);
 return response;
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico|cars/.*\\.(?:webp|png|jpg)|models/|draco/).*)']};
