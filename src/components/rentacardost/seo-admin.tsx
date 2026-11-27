"use client";
import { useEffect,useState } from "react";
import { apiFetch } from "@/lib/api-client";
const input="w-full border border-steel bg-obsidian p-3 text-paper";
export function SeoAdmin(){
 const [data,setData]=useState<any>(null),[message,setMessage]=useState(""),[path,setPath]=useState("/"),[locale,setLocale]=useState("az"),[form,setForm]=useState<any>({}),[redirects,setRedirects]=useState("[]"),[config,setConfig]=useState("{}");
 const load=async()=>{const r=await apiFetch("/api/rentplatform/seo");if(!r.ok)throw Error("İcazə yoxdur");const d=await r.json();setData(d);setConfig(JSON.stringify(d.config,null,2));};
 useEffect(()=>{load().catch(e=>setMessage(e.message))},[]);
 useEffect(()=>{setForm(data?.pages.find((p:any)=>p.path===path&&p.locale===locale)||{})},[data,path,locale]);
 const save=async(body:unknown)=>{try{const r=await apiFetch("/api/rentplatform/seo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error);setMessage("Yadda saxlandı");await load()}catch(e){setMessage(String(e))}};
 if(!data)return <p>{message||"Yüklənir..."}</p>;
 return <section className="space-y-6"><h2>SEO idarəetməsi</h2><p role="status">{message}</p>
 <label>Səhifə<select className={input} value={path} onChange={e=>setPath(e.target.value)}>{data.paths.map((p:string)=><option key={p}>{p}</option>)}</select></label>
 <label>Dil<select className={input} value={locale} onChange={e=>setLocale(e.target.value)}>{["az","ru","en","ur","ar","tr"].map(l=><option key={l}>{l}</option>)}</select></label>
 {[['title','Meta başlıq'],['description','Meta təsvir'],['ogImage','OG şəkli (yerli yol)'],['canonical','Canonical URL']].map(([key,label])=><label className="block" key={key}>{label}<input className={input} value={form[key]||""} maxLength={key==='title'?180:500} onChange={e=>setForm({...form,[key]:e.target.value})}/></label>)}
 <label><input type="checkbox" checked={!!form.noindex} onChange={e=>setForm({...form,noindex:e.target.checked})}/> Noindex</label>
 <button className={input} onClick={()=>save({action:'page',path,locale,title:form.title||'',description:form.description||'',ogImage:form.ogImage||'',canonical:form.canonical||'',noindex:!!form.noindex})}>SEO-nu yadda saxla</button>
 <h3>Avtomatik şablonlar və biznes məlumatları</h3><p>JSON: templates.az.title və description; dəyişənlər: {'{name}'}, {'{daily}'}. address, hours (məsələn Mo-Su 09:00-18:00), latitude, longitude, sameAs: []. Yalnız təsdiqlənmiş məlumat daxil edin.</p>
 <textarea className={input} rows={10} value={config} onChange={e=>setConfig(e.target.value)}/><button className={input} onClick={()=>{try{save({action:'config',config:JSON.parse(config)})}catch{setMessage('JSON yanlışdır')}}}>Şablonları və məlumatları saxla</button>
 <h3>301 yönləndirmələr</h3><p>JSON siyahısı: [{'{"source":"/old","destination":"/cars"}'}]. İdxal mövcud qaydaları qoruyaraq əlavə edir.</p>
 <textarea className={input} rows={6} value={redirects} onChange={e=>setRedirects(e.target.value)}/><button className={input} onClick={()=>{try{save({action:'redirects',rows:JSON.parse(redirects)})}catch{setMessage('JSON yanlışdır')}}}>Toplu idxal</button>
 <button className={input} onClick={()=>{const blob=new Blob([JSON.stringify(data.redirects.map(({source,destination}:any)=>({source,destination})),null,2)],{type:'application/json'});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='redirects.json';a.click();URL.revokeObjectURL(u)}}>JSON ixrac</button>
 {data.redirects.map((r:any)=><p key={r.id}>{r.source} → {r.destination} <button onClick={()=>save({action:'deleteRedirect',source:r.source})}>Qaydanı sil</button></p>)}
 <button className={input} onClick={()=>save({action:'sitemap'})}>Sitemap-i yenilə</button>
 <h3>SEO auditi</h3><pre className="overflow-auto whitespace-pre-wrap">{JSON.stringify(data.audit,null,2)}</pre>
 </section>
}
export function AuditAdmin(){const [entries,setEntries]=useState<any[]>([]);useEffect(()=>{apiFetch('/api/rentplatform/audit').then(r=>r.json()).then(d=>setEntries(d.entries||[]))},[]);return <section><h2>Audit jurnalı</h2><p>Daxili status yalnız operator tərəfindən dəyişir. Açıq kataloq həmişə “Boşdur” göstərir.</p><div className="overflow-auto"><table><thead><tr>{['Vaxt','Operator','Əməliyyat','Obyekt','Əvvəl','Sonra'].map(s=><th className="p-3" key={s}>{s}</th>)}</tr></thead><tbody>{entries.map(e=><tr key={e.id}>{[new Date(e.createdAt).toLocaleString('az-AZ'),e.actor,e.action,e.entityId,e.before,e.after].map((v,i)=><td className="p-3" key={i}>{v}</td>)}</tr>)}</tbody></table></div></section>}
