import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:"*",allow:"/",disallow:["/rentplatform","/api/","/profile","/login","/register","/search","/*?*","/*/rentplatform","/*/profile","/*/login","/*/register"]},sitemap:siteUrl()+"/sitemap.xml"}}
