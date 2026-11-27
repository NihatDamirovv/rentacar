import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { isAdmin, adminActor } from "@/lib/auth";
import { fleet, categories, services, seoSettings, locales, siteUrl } from "@/lib/seo";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
const local=(s:unknown)=>typeof s==="string"&&/^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(s)&&s.length<=200;
const short=(v:unknown,n:number)=>typeof v==="string"&&v.length<=n;
export async function handleGET(){
 if(!await isAdmin())return NextResponse.json({error:"forbidden"},{status:403});
 const [cars,pages,redirects,config]=await Promise.all([fleet(),db.seoPage.findMany(),db.redirect.findMany(),seoSettings()]);
 const paths=["/","/cars","/contact",...cars.map(c=>`/cars/${c.slug}`),...categories.map(c=>`/categories/${c.toLowerCase()}`),...services.map(s=>`/services/${s}`)];
 const noindex=pages.filter(p=>p.noindex).map(p=>`${p.locale}:${p.path}`);
 const brokenImages=cars.flatMap(c=>(JSON.parse(c.images) as string[]).filter(p=>p.startsWith("/cars/")&&!existsSync(resolve(process.cwd(),"public",p.slice(1)))).map(image=>({car:c.name,image})));
 const brokenRedirects=redirects.filter(r=>!paths.includes(r.destination.replace(/^\/(en|ru|ur|ar|tr)(?=\/|$)/,"")||"/"));
 return NextResponse.json({pages,redirects,config,paths,audit:{emptyOverrides:pages.filter(p=>!p.title||!p.description).map(p=>`${p.locale}:${p.path}`),fallbackTemplates:"Unedited pages use localized unique generated metadata.",noindex,brokenImages,brokenRedirects,missingImages:cars.filter(c=>!JSON.parse(c.images).length).map(c=>c.slug),altPolicy:"Car image alt text is generated from the car name and image position.",scope:"Internal generated routes, redirects and local car images; external links are not crawled."}});
}
export async function handlePOST(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:"forbidden"},{status:403});
 const b=await req.json();const actor=await adminActor();
 if(b.action==="page"){
  if(!local(b.path)||!locales.includes(b.locale)||!short(b.title,180)||!short(b.description,500)||!short(b.ogImage,500)||!short(b.canonical,500))return NextResponse.json({error:"invalid_metadata"},{status:400});
  if(b.ogImage&&!/^\/(?:cars\/[^?#]+\.(?:webp|png|jpe?g)|api\/media\/[a-z0-9]+|icon-512\.png)$/.test(b.ogImage))return NextResponse.json({error:"local_image_required"},{status:400});
  if(b.canonical){let u;try{u=new URL(b.canonical)}catch{return NextResponse.json({error:"invalid_canonical"},{status:400})}if(u.origin!==siteUrl()||u.search||u.hash)return NextResponse.json({error:"invalid_canonical"},{status:400});}
  const data={title:b.title||null,description:b.description||null,ogImage:b.ogImage||null,canonical:b.canonical||null,noindex:b.noindex===true};
  await db.$transaction(async tx=>{await tx.seoPage.upsert({where:{path_locale:{path:b.path,locale:b.locale}},create:{path:b.path,locale:b.locale,...data},update:data});await tx.auditLog.create({data:{actor,action:"seo.page",entityId:b.path,after:JSON.stringify(data)}})});
 }else if(b.action==="redirects"){
  if(!Array.isArray(b.rows)||b.rows.length>500)return NextResponse.json({error:"invalid_redirects"},{status:400});
  if(b.rows.some((r:{source:string;destination:string})=>!local(r.source)||!local(r.destination)||r.source===r.destination||/^\/(api|admin|_next)(\/|$)/.test(r.source)))return NextResponse.json({error:"invalid_redirect"},{status:400});
  const merged=new Map((await db.redirect.findMany()).map(r=>[r.source,r.destination]));for(const r of b.rows)merged.set(r.source,r.destination);
  for(const key of merged.keys()){let p=key;const seen=new Set();while(merged.has(p)){if(seen.has(p))return NextResponse.json({error:"redirect_cycle"},{status:400});seen.add(p);p=merged.get(p)!;}}
  await db.$transaction(async tx=>{for(const r of b.rows)await tx.redirect.upsert({where:{source:r.source},create:{source:r.source,destination:r.destination},update:{destination:r.destination}});await tx.auditLog.create({data:{actor,action:"seo.redirects",entityId:"redirects",after:String(b.rows.length)}})});
 }else if(b.action==="deleteRedirect"){
  if(!local(b.source))return NextResponse.json({error:"invalid_source"},{status:400});await db.redirect.deleteMany({where:{source:b.source}});
 }else if(b.action==="config"){
  const c=b.config;
  if(!c||!short(c.address||"",250)||!short(c.hours||"",150)||!Array.isArray(c.sameAs)||c.sameAs.length>10)return NextResponse.json({error:"invalid_config"},{status:400});
  if(c.sameAs.some((u:string)=>{try{return new URL(u).protocol!=="https:"}catch{return true}}))return NextResponse.json({error:"invalid_social_url"},{status:400});
  if((c.latitude!=null&&(!Number.isFinite(c.latitude)||Math.abs(c.latitude)>90))||(c.longitude!=null&&(!Number.isFinite(c.longitude)||Math.abs(c.longitude)>180)))return NextResponse.json({error:"invalid_geo"},{status:400});
  for(const l of locales)if(c.templates?.[l]&&(!short(c.templates[l].title||"",180)||!short(c.templates[l].description||"",500)))return NextResponse.json({error:"invalid_template"},{status:400});
  const value=JSON.stringify({address:c.address,hours:c.hours,latitude:c.latitude,longitude:c.longitude,sameAs:c.sameAs,templates:c.templates});
  await db.setting.upsert({where:{key:"seo_config"},create:{key:"seo_config",value},update:{value}});
 }else if(b.action!=="sitemap")return NextResponse.json({error:"invalid_action"},{status:400});
 revalidatePath("/sitemap.xml");revalidatePath("/","layout");return NextResponse.json({ok:true});
}



