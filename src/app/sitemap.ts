import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { fleet, locales, siteUrl, localizedPath, categories, services } from "@/lib/seo";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const cars=await fleet(), rows=await db.seoPage.findMany(), redirects=await db.redirect.findMany();
 const paths=["/","/cars","/faq","/contact","/how-it-works","/quality",...services.map(s=>`/services/${s}`),...categories.map(c=>`/categories/${c.toLowerCase()}`),...cars.map(c=>`/cars/${c.slug}`)];
 return paths.flatMap(path=>locales.filter(l=>!rows.find(r=>r.path===path&&r.locale===l)?.noindex&&!redirects.some(r=>r.source===localizedPath(path,l))).map(l=>({url:siteUrl()+localizedPath(path,l),lastModified:rows.find(r=>r.path===path&&r.locale===l)?.updatedAt||cars.find(c=>path===`/cars/${c.slug}`)?.updatedAt,alternates:{languages:Object.fromEntries([...locales.filter(k=>!rows.find(r=>r.path===path&&r.locale===k)?.noindex).map(k=>[k,siteUrl()+localizedPath(path,k)]),["x-default",siteUrl()+localizedPath(path,"en")]])}})));
}
