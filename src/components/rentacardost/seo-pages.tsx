import Link from "next/link";
import Image from "next/image";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { copy, fleet, pageMeta, localizedPath, categories, services, jsonLd, businessSchema, seoSettings, pageSchema, carEntity, carDescription, listDescription, clip, locales, rtlLocales, type Locale } from "@/lib/seo";
import { SERVICE_INTRO, CATEGORY_COPY, usd, FAQ, FAQ_TITLE, FAQ_DESCRIPTION, ADDRESS, MAP_URL, MAP_LABEL, CONDITIONS } from "@/lib/seo-content";
import { PHONE_DISPLAY, PHONE_TEL, waHref } from "@/lib/whatsapp";

export async function StructuredData({value}:{value:unknown}) {
  const nonce=(await headers()).get("x-nonce")||undefined;
  return <script nonce={nonce} type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(value)}}/>;
}
const INFO_TITLES:Record<string,Record<Locale,string>>={
  "/how-it-works":{az:"Avtomobil icarəsi necə işləyir — 3 addımda rezervasiya",en:"How car rental works — book in 3 steps",ru:"Как арендовать автомобиль — бронирование в 3 шага",ur:"کار کرایہ کیسے کام کرتا ہے",ar:"كيف يعمل تأجير السيارات — احجز في 3 خطوات",tr:"Araç kiralama nasıl işler — 3 adımda rezervasyon"},
  "/quality":{az:"Keyfiyyət və sığorta — hər avtomobil yoxlanılır",en:"Quality and insurance — every car inspected",ru:"Качество и страховка — каждый автомобиль проверен",ur:"معیار اور انشورنس",ar:"الجودة والتأمين — كل سيارة يتم فحصها",tr:"Kalite ve sigorta — her araç kontrol edilir"},
};
const INFO_DESCRIPTIONS:Record<string,Record<Locale,string>>={
  "/how-it-works":{az:"RentacarDost-da avtomobil icarəsi: avtomobili seçin, tarixləri göndərin, operator təsdiqləsin. Tam sığorta və istənilən ünvana çatdırılma.",en:"Renting with RentacarDost: choose a car, send your dates, an operator confirms. Full insurance and delivery to any address in Baku.",ru:"Аренда в RentacarDost: выберите авто, отправьте даты, оператор подтвердит. Полная страховка и доставка по адресу в Баку.",ur:"RentacarDost کے ساتھ گاڑی منتخب کریں، تاریخیں بھیجیں، آپریٹر تصدیق کرے گا۔",ar:"الاستئجار مع RentacarDost: اختر السيارة، أرسل التواريخ، ويؤكد الموظف الحجز. تأمين شامل وتوصيل إلى أي عنوان في باكو.",tr:"RentacarDost ile kiralama: aracı seçin, tarihleri gönderin, operatör onaylasın. Tam sigorta ve Bakü'de her adrese teslim."},
  "/quality":{az:"RentacarDost avtoparkında hər avtomobil təhvildən əvvəl yoxlanılır və tam sığortalıdır. Gündə 250 km, Bakıda istənilən ünvana çatdırılma.",en:"Every RentacarDost car is inspected before hand-over and fully insured. 250 km per day and delivery to any address in Baku.",ru:"Каждый автомобиль RentacarDost проверяется перед выдачей и полностью застрахован. 250 км в день, доставка по Баку.",ur:"RentacarDost کی ہر گاڑی حوالگی سے پہلے چیک کی جاتی ہے اور مکمل طور پر بیمہ شدہ ہے۔",ar:"كل سيارة من RentacarDost تُفحص قبل التسليم ومؤمنة تأميناً شاملاً. 250 كم يومياً وتوصيل إلى أي عنوان في باكو.",tr:"RentacarDost'un her aracı teslimden önce kontrol edilir ve tam sigortalıdır. Günde 250 km, Bakü'de her adrese teslim."},
  "/contact":{az:"RentacarDost ilə əlaqə: telefon və WhatsApp +994 50 885 27 85, Bakı. 24/7 avtomobil icarəsi sorğuları və rezervasiya.",en:"Contact RentacarDost: phone and WhatsApp +994 50 885 27 85, Baku. Car rental enquiries and reservations 24/7.",ru:"Контакты RentacarDost: телефон и WhatsApp +994 50 885 27 85, Баку. Заявки на аренду авто и бронирование 24/7.",ur:"RentacarDost سے رابطہ: فون اور واٹس ایپ ‎+994 50 885 27 85، باکو۔",ar:"تواصل مع RentacarDost: الهاتف وواتساب ‎+994 50 885 27 85، باكو. طلبات تأجير السيارات والحجز على مدار الساعة.",tr:"RentacarDost iletişim: telefon ve WhatsApp +994 50 885 27 85, Bakü. 7/24 araç kiralama talepleri ve rezervasyon."},
};
const minDaily=(list:{daily:number}[])=>list.length?Math.min(...list.map(c=>c.daily)):0;

export async function routeData(path:string,lang:Locale) {
  const cars=await fleet(), t=copy[lang], parts=path.split("/").filter(Boolean);
  const car=parts[0]==="cars"&&parts[1]?cars.find(c=>c.slug===parts[1]):undefined;
  let title=t.cars, description=t.description, list=cars;
  let crumbs:[string,string][]=[];
  let intro:{h2?:string;p:string}|undefined;
  if(parts[0]==="cars"&&parts.length===2){
    if(!car)notFound();
    const settings=await seoSettings();
    title=(settings.templates?.[lang]?.title || t.car).replaceAll("{name}",car.name);
    const tpl=settings.templates?.[lang]?.description;
    description=tpl?tpl.replaceAll("{name}",car.name).replaceAll("{daily}",String(car.daily)):carDescription(car,lang);
    crumbs=[[t.cars,"/cars"],[car.name,path]];
  } else if(parts[0]==="categories"&&parts.length===2&&categories.includes(parts[1].toUpperCase())){
    const cat=parts[1].toUpperCase();
    title=CATEGORY_COPY[cat]?.[lang]?.title||`${cat} — ${t.baku}`;list=cars.filter(c=>c.category===cat||JSON.parse(c.tags).includes(cat));
    const brands=[...new Set(list.map(c=>c.make))].slice(0,6).join(", ");
    intro=CATEGORY_COPY[cat]?{p:CATEGORY_COPY[cat][lang].p({count:list.length,min:minDaily(list),brands})}:undefined;
    description=intro?clip(intro.p):listDescription("category",lang,list.length,minDaily(list),cat);
    crumbs=[[t.cars,"/cars"],[title,path]];
  } else if(parts[0]==="services"&&parts.length===2&&services.includes(parts[1])){
    const s=parts[1] as "airport"|"baku";
    title=s==="airport"?t.airport:t.baku;
    description=listDescription(s,lang,cars.length,minDaily(cars));
    const b=SERVICE_INTRO[s][lang];intro={h2:b.h2,p:b.p({count:cars.length,min:minDaily(cars)})};
    crumbs=[[title,path]];
  } else if(INFO_TITLES[path]){title=INFO_TITLES[path][lang];description=INFO_DESCRIPTIONS[path][lang];crumbs=[[title,path]];}
  else if(path==="/faq"){title=FAQ_TITLE[lang];description=FAQ_DESCRIPTION[lang];crumbs=[[t.faq,path]];}
  else if(path==="/contact"){title=t.contact;description=INFO_DESCRIPTIONS[path][lang];crumbs=[[title,path]];}
  else if(path==="/cars"){title=t.fleetTitle;description=listDescription("fleet",lang,cars.length,minDaily(cars));crumbs=[[t.cars,path]];}
  else notFound();
  return {cars,list,car,title,description,crumbs,intro,t};
}
export async function contentMetadata(path:string,lang:Locale){const d=await routeData(path,lang);return pageMeta(path,lang,`${d.title}${d.title.includes("RentacarDost")?"":" | RentacarDost"}`,d.description,d.car?JSON.parse(d.car.images)[0]:undefined)}
/** Business + WebSite graph, and this page's WebPage/BreadcrumbList (with the car entity on car pages). */
export async function PageStructuredData({path,lang}:{path:string;lang:Locale}) {
  const {car,title,description,crumbs}=await routeData(path,lang);
  return <>
    <StructuredData value={await businessSchema()}/>
    <StructuredData value={pageSchema({path,lang,name:title,crumbs,type:car?"ItemPage":path==="/contact"?"ContactPage":"WebPage",mainEntity:car?carEntity(car,lang,description):undefined})}/>
  </>;
}
export async function SeoContent({path,lang}:{path:string;lang:Locale}) {
  const {list,car,title,description,crumbs,intro,t}=await routeData(path,lang);
  const href=(p:string)=>localizedPath(p,lang), settings=await seoSettings(), faqs=[...FAQ[lang],{q:t.q,a:t.a}];
  return <main className="seo-content" dir={rtlLocales.includes(lang)?"rtl":"ltr"}>
    <nav><Link href={href("/")}>RentacarDost</Link><Link href={href("/cars")}>{t.cars}</Link><Link href={href("/faq")}>{t.faq}</Link><Link href={href("/contact")}>{t.contact}</Link></nav>
    <nav aria-label="Language">{locales.map(l=><Link href={localizedPath(path,l)} hrefLang={l} key={l}>{l.toUpperCase()}</Link>)}</nav>
    <nav aria-label="Breadcrumb"><ol><li><Link href={href("/")}>RentacarDost</Link></li>{crumbs.map(([n,p],i)=><li key={p}>{i===crumbs.length-1?<span aria-current="page">{n}</span>:<Link href={href(p)}>{n}</Link>}</li>)}</ol></nav>
    <h1>{title}</h1><p>{description}</p>{intro&&<>{intro.h2&&<h2>{intro.h2}</h2>}<p>{intro.p}</p></>}
    <PageStructuredData path={path} lang={lang}/>
    {car?<>
      <div className="seo-grid">{(JSON.parse(car.images) as string[]).map((src,i)=><Image key={src} src={src} width={720} height={450} sizes="(max-width: 700px) 100vw, 50vw" priority={i===0} alt={`${car.name} — ${i+1} | RentacarDost`}/>)}</div>
      <p><strong>{t.available}</strong> · {car.daily} AZN (≈ ${usd(car.daily)}) / {t.daily}</p>
      <p>{car.seats} · {car.transmission}</p>
      <a className="seo-button" href={waHref(`${t.request}: ${car.name}`)}>{t.request}</a>
      <h2>{t.cars}</h2><div className="seo-grid">{list.filter(c=>c.id!==car.id&&c.category===car.category).slice(0,4).map(c=><Link key={c.id} href={href(`/cars/${c.slug}`)}>{c.name}</Link>)}</div>
    </>:path==="/faq"?null:path==="/contact"?<address><p style={{whiteSpace:"pre-line"}}>{settings.address||ADDRESS[lang]}</p><a href={MAP_URL}>{MAP_LABEL[lang]}</a><a href={`tel:${PHONE_TEL}`}>{PHONE_DISPLAY}</a>{settings.hours&&<p>{settings.hours}</p>}</address>:<div className="seo-grid">{list.map(c=><article key={c.id}><Link href={href(`/cars/${c.slug}`)}><Image src={JSON.parse(c.images)[0]||"/icon-512.png"} width={600} height={375} alt={`${c.name} — RentacarDost`} sizes="(max-width: 700px) 100vw, 33vw"/><h2>{c.name}</h2></Link><p>{t.available} · {c.daily} AZN (≈ ${usd(c.daily)}) / {t.daily}</p></article>)}</div>}
    <p>{CONDITIONS[lang]}</p>
    <h2>{t.faq}</h2>{faqs.map(f=><details key={f.q} open={path==="/faq"}><summary>{f.q}</summary><p>{f.a}</p></details>)}
    <StructuredData value={{"@context":"https://schema.org","@type":"FAQPage",mainEntity:faqs.map(f=>({"@type":"Question",name:f.q,acceptedAnswer:{"@type":"Answer",text:f.a}}))}}/>
    <nav>{services.map(s=><Link key={s} href={href(`/services/${s}`)}>{s==="airport"?t.airport:t.baku}</Link>)}{categories.map(c=><Link key={c} href={href(`/categories/${c.toLowerCase()}`)}>{c}</Link>)}</nav>
  </main>;
}
