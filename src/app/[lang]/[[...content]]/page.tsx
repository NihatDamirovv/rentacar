import {CarPages,InfoPage} from "@/components/rentacardost/car-pages";
import { notFound } from "next/navigation";
import Home, { homeMetadata } from "@/components/rentacardost/home-page";
import { SeoContent, contentMetadata } from "@/components/rentacardost/seo-pages";
import { locales, type Locale } from "@/lib/seo";
type Props={params:Promise<{lang:string;content?:string[]}>};
async function parse(props:Props){const p=await props.params;if(!locales.includes(p.lang as Locale))notFound();return {lang:p.lang as Locale,path:'/'+(p.content||[]).join('/')}}
export async function generateMetadata(props:Props){const p=await parse(props);return p.path==='/'?homeMetadata(p.lang):contentMetadata(p.path,p.lang)}
export default async function Page(props:Props){const p=await parse(props);return p.path==='/'?<Home locale={p.lang}/>:p.path==='/cars'||p.path.startsWith('/cars/')?<CarPages {...p}/>: ['/how-it-works','/quality','/contact'].includes(p.path)?<InfoPage {...p}/>:<SeoContent {...p}/>}
