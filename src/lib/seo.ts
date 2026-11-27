import type { Metadata } from "next";
import { db } from "./db";
import { ensureSeeded } from "./seed";
import { PHONE_TEL } from "./whatsapp";
import { ADDRESS, GEO, MAP_URL } from "./seo-content";

export const locales = ["az", "ru", "en", "ur", "ar", "tr"] as const;
export const rtlLocales: readonly string[] = ["ur", "ar"];
export type Locale = typeof locales[number];
export const categories = ["SUV", "SEDAN", "LUX", "OFFROAD", "COUPE", "ECONOM"];
export const services = ["airport", "baku"];
export function siteUrl() {
  const raw = process.env.SITE_URL;
  if (!raw && process.env.NODE_ENV === "production") throw new Error("SITE_URL is required");
  return new URL(raw || "http://localhost:3000").origin;
}
export function localizedPath(path: string, lang: Locale) {
  return lang === "az" ? path : `/${lang}${path === "/" ? "" : path}`;
}
export const copy = {
  az: { home: "Avtomobil icarəsi Bakı — RentacarDost | Rent a Car Baku", car: "{name} icarəyə verilir — Bakı | RentacarDost", description: "Bakıda depozitsiz avtomobil icarəsi: gündəlik, həftəlik, aylıq tariflər, istənilən ölkənin vəsiqəsi, hava limanına çatdırılma. RentacarDost.", available: "Boşdur", cars: "Avtomobillər", fleetTitle: "Bakıda icarə avtomobilləri — avtopark", daily: "gün", airport: "Heydər Əliyev Aeroportunda avtomobil icarəsi", baku: "Bakıda avtomobil kirayəsi", contact: "Əlaqə", request: "Rezervasiya sorğusu", faq: "Tez-tez verilən suallar", q: "Rezervasiya necə təsdiqlənir?", a: "Sorğunuz operatora göndərilir. Tarixlər, təhvil yeri və yekun şərtlər operatorla razılaşdırıldıqdan sonra rezervasiya təsdiqlənir." },
  en: { home: "Car rental Baku — RentacarDost | Rent a Car Baku", car: "Rent {name} in Baku | RentacarDost", description: "Car rental in Baku with no deposit: daily, weekly and monthly rates, any country's driving licence, airport delivery and full insurance.", available: "Available", cars: "Cars", fleetTitle: "Rental cars in Baku — our fleet", daily: "day", airport: "Car rental at Heydar Aliyev Airport", baku: "Car rental in Baku", contact: "Contact", request: "Request a reservation", faq: "Frequently asked questions", q: "How is a reservation confirmed?", a: "Your request is sent to an operator. The operator confirms your reservation after agreeing the dates, collection location and final terms with you." },
  ru: { home: "Аренда автомобилей в Баку — RentacarDost", car: "Аренда {name} в Баку | RentacarDost", description: "Аренда авто в Баку без залога: посуточно, на неделю и месяц, права любой страны, доставка в аэропорт, полная страховка.", available: "Свободна", cars: "Автомобили", fleetTitle: "Автомобили напрокат в Баку — автопарк", daily: "день", airport: "Аренда авто в аэропорту Гейдар Алиев", baku: "Прокат автомобилей в Баку", contact: "Контакты", request: "Заявка на бронирование", faq: "Частые вопросы", q: "Как подтверждается бронирование?", a: "Заявка отправляется оператору. Бронирование подтверждается после согласования дат, места получения и окончательных условий." },
  ar: { home: "تأجير سيارات في باكو — RentacarDost | Rent a Car Baku", car: "تأجير {name} في باكو | RentacarDost", description: "تأجير سيارات في باكو بدون عربون: أسعار يومية وأسبوعية وشهرية، رخصة قيادة من أي دولة، توصيل إلى المطار وتأمين شامل.", available: "متاحة", cars: "السيارات", fleetTitle: "سيارات للإيجار في باكو — أسطولنا", daily: "يوم", airport: "تأجير سيارات في مطار حيدر علييف", baku: "تأجير سيارات في باكو", contact: "اتصل بنا", request: "طلب حجز", faq: "الأسئلة الشائعة", q: "كيف يتم تأكيد الحجز؟", a: "يُرسل طلبك إلى موظف الحجز. يتم تأكيد الحجز بعد الاتفاق معك على التواريخ ومكان الاستلام والشروط النهائية." },
  tr: { home: "Bakü'de araç kiralama — RentacarDost | Rent a Car Baku", car: "Bakü'de {name} kiralama | RentacarDost", description: "Bakü'de depozitosuz araç kiralama: günlük, haftalık ve aylık fiyatlar, her ülkenin ehliyeti, havalimanına teslim ve tam sigorta.", available: "Müsait", cars: "Araçlar", fleetTitle: "Bakü'de kiralık araçlar — filomuz", daily: "gün", airport: "Haydar Aliyev Havalimanı'nda araç kiralama", baku: "Bakü'de araç kiralama", contact: "İletişim", request: "Rezervasyon talebi", faq: "Sıkça sorulan sorular", q: "Rezervasyon nasıl onaylanır?", a: "Talebiniz operatöre iletilir. Tarihler, teslim yeri ve nihai şartlar sizinle netleştirildikten sonra rezervasyon onaylanır." },
  ur: { home: "باکو میں کار کرایہ — RentacarDost", car: "باکو میں {name} کرایہ پر | RentacarDost", description: "باکو میں بغیر ڈپازٹ کار کرایہ: روزانہ، ہفتہ وار اور ماہانہ نرخ، کسی بھی ملک کا لائسنس، ایئرپورٹ ڈیلیوری اور مکمل انشورنس۔", available: "دستیاب ہے", cars: "گاڑیاں", fleetTitle: "باکو میں کرایہ کی گاڑیاں", daily: "دن", airport: "حیدر علیوف ایئرپورٹ پر کار کرایہ", baku: "باکو میں کار کرایہ", contact: "رابطہ", request: "بکنگ کی درخواست", faq: "اکثر پوچھے گئے سوالات", q: "بکنگ کی تصدیق کیسے ہوتی ہے؟", a: "آپ کی درخواست آپریٹر کو بھیجی جاتی ہے۔ تاریخوں، گاڑی وصول کرنے کی جگہ اور حتمی شرائط پر اتفاق کے بعد بکنگ کی تصدیق ہوتی ہے۔" },
};

/* ------------------------------------------------------------------ descriptions
   Like the strongest competitors: one short, page-specific sentence with concrete facts
   (price, seats, gearbox, number of cars), kept within ~160 characters for the SERP snippet.
   The selling points below are the site's own (layout/manifest): full insurance,
   250 km/day, delivery to any address. */
const PERKS: Record<Locale, string> = {
  az: "Depozitsiz, tam sığorta, gündə 250 km, istənilən ünvana çatdırılma.",
  en: "No deposit, full insurance, 250 km/day, delivery to any address.",
  ru: "Без залога, полная страховка, 250 км в день, доставка по адресу.",
  ur: "بغیر ڈپازٹ، مکمل انشورنس، روزانہ 250 کلومیٹر، کسی بھی پتے پر ڈیلیوری۔",
  ar: "بدون عربون، تأمين شامل، 250 كم يومياً، توصيل إلى أي عنوان.",
  tr: "Depozitosuz, tam sigorta, günde 250 km, her adrese teslim.",
};
const GEARBOX: Record<Locale, [string, string]> = { az: ["avtomat", "mexanika"], en: ["automatic", "manual"], ru: ["автомат", "механика"], ur: ["آٹومیٹک", "مینوئل"], ar: ["أوتوماتيك", "يدوي"], tr: ["otomatik", "manuel"] };
const SEATS: Record<Locale, string> = { az: "yer", en: "seats", ru: "мест", ur: "نشستیں", ar: "مقاعد", tr: "koltuk" };

/** Cut to `max` characters on a word boundary. */
export function clip(text: string, max = 160) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 30)).replace(/[,.;:\s—-]+$/, "") + "…";
}
export function carDescription(car: { name: string; daily: number; seats: number; transmission: string }, lang: Locale) {
  const gear = GEARBOX[lang][car.transmission === "AUTOMATIC" ? 0 : 1];
  const lead = {
    az: `${car.name} icarəsi Bakıda — ${car.daily} AZN/gün. ${car.seats} ${SEATS.az}, ${gear}.`,
    en: `Rent ${car.name} in Baku from ${car.daily} AZN (≈ $${Math.round(car.daily/1.7)})/day. ${car.seats} ${SEATS.en}, ${gear}.`,
    ru: `Аренда ${car.name} в Баку — ${car.daily} AZN/сутки. ${car.seats} ${SEATS.ru}, ${gear}.`,
    ur: `باکو میں ${car.name} کرایہ پر — ${car.daily} AZN/دن۔ ${car.seats} ${SEATS.ur}، ${gear}۔`,
    ar: `تأجير ${car.name} في باكو — ${car.daily} مانات/يوم (≈ ${Math.round(car.daily/1.7)} دولار). ${car.seats} ${SEATS.ar}، ${gear}.`,
    tr: `Bakü'de ${car.name} kiralama — günlük ${car.daily} AZN (≈ $${Math.round(car.daily/1.7)}). ${car.seats} ${SEATS.tr}, ${gear}.`,
  }[lang];
  return clip(`${lead} ${PERKS[lang]}`);
}
/** Description for list pages (fleet, category, service) built from the cars they show. */
export function listDescription(kind: "fleet" | "category" | "airport" | "baku", lang: Locale, count: number, minDaily: number, label = "") {
  const d = {
    az: {
      fleet: `Bakıda ${count} avtomobil icarəyə: ${minDaily} AZN/gündən. SUV, sedan, lüks və kupe.`,
      category: `${label} sinfi avtomobillərin Bakıda icarəsi: ${count} avtomobil, ${minDaily} AZN/gündən.`,
      airport: `Heydər Əliyev Aeroportunda avtomobil icarəsi: ${count} avtomobil, ${minDaily} AZN/gündən.`,
      baku: `Bakıda avtomobil kirayəsi: ${count} avtomobil, ${minDaily} AZN/gündən, gündəlik və aylıq tariflər.`,
    },
    en: {
      fleet: `${count} rental cars in Baku from ${minDaily} AZN/day: SUV, sedan, luxury and coupe.`,
      category: `${label} car rental in Baku: ${count} cars from ${minDaily} AZN/day.`,
      airport: `Car rental at Heydar Aliyev Airport: ${count} cars from ${minDaily} AZN/day.`,
      baku: `Car rental in Baku: ${count} cars from ${minDaily} AZN/day, daily and monthly rates.`,
    },
    ru: {
      fleet: `${count} автомобилей напрокат в Баку от ${minDaily} AZN/сутки: SUV, седаны, люкс и купе.`,
      category: `Аренда автомобилей класса ${label} в Баку: ${count} авто от ${minDaily} AZN/сутки.`,
      airport: `Аренда авто в аэропорту Гейдар Алиев: ${count} автомобилей от ${minDaily} AZN/сутки.`,
      baku: `Прокат автомобилей в Баку: ${count} авто от ${minDaily} AZN/сутки, посуточно и помесячно.`,
    },
    ur: {
      fleet: `باکو میں ${count} کرایہ کی گاڑیاں، ${minDaily} AZN/دن سے۔`,
      category: `باکو میں ${label} گاڑیاں کرایہ پر: ${count} گاڑیاں، ${minDaily} AZN/دن سے۔`,
      airport: `حیدر علیوف ایئرپورٹ پر کار کرایہ: ${count} گاڑیاں، ${minDaily} AZN/دن سے۔`,
      baku: `باکو میں کار کرایہ: ${count} گاڑیاں، ${minDaily} AZN/دن سے۔`,
    },
    ar: {
      fleet: `${count} سيارة للإيجار في باكو ابتداءً من ${minDaily} مانات يومياً: SUV وسيدان وفاخرة وكوبيه.`,
      category: `تأجير سيارات ${label} في باكو: ${count} سيارة ابتداءً من ${minDaily} مانات يومياً.`,
      airport: `تأجير سيارات في مطار حيدر علييف بباكو: ${count} سيارة ابتداءً من ${minDaily} مانات يومياً.`,
      baku: `تأجير سيارات في باكو: ${count} سيارة ابتداءً من ${minDaily} مانات يومياً، أسعار يومية وشهرية.`,
    },
    tr: {
      fleet: `Bakü'de ${count} kiralık araç, günlük ${minDaily} AZN'den: SUV, sedan, lüks ve coupe.`,
      category: `Bakü'de ${label} araç kiralama: ${count} araç, günlük ${minDaily} AZN'den.`,
      airport: `Haydar Aliyev Havalimanı'nda araç kiralama: ${count} araç, günlük ${minDaily} AZN'den.`,
      baku: `Bakü'de araç kiralama: ${count} araç, günlük ${minDaily} AZN'den; günlük ve aylık fiyatlar.`,
    },
  }[lang][kind];
  return clip(`${d} ${PERKS[lang]}`);
}

export type SeoConfig = { templates?: Partial<Record<Locale,{title?:string;description?:string}>>; address?:string; hours?:string; latitude?:number; longitude?:number; sameAs?:string[] };
export async function seoSettings() {
  const row = await db.setting.findUnique({where:{key:"seo_config"}});
  return row ? JSON.parse(row.value) as SeoConfig : {hours:"Mo-Su 00:00-23:59",sameAs:[],templates:{}} as SeoConfig; // no address: footer then shows the localized ADDRESS
}
export async function fleet() {
  await ensureSeeded();
  return db.car.findMany({where:{active:true},orderBy:{sortOrder:"asc"}});
}

const OG_LOCALE: Record<Locale, string> = { az: "az_AZ", ru: "ru_RU", en: "en_GB", ur: "ur_PK", ar: "ar_AR", tr: "tr_TR" };
const DEFAULT_OG = { url: "/og-image.jpg", width: 1200, height: 630 };

export async function pageMeta(path:string, lang:Locale, title:string, description:string, image?:string, opts:{type?:"website"|"article"}={}):Promise<Metadata> {
  const row = await db.seoPage.findUnique({where:{path_locale:{path,locale:lang}}});
  const canonical = row?.canonical || `${siteUrl()}${localizedPath(path,lang)}`;
  const t = row?.title || title, d = clip(row?.description || description);
  const img = row?.ogImage ? { url: row.ogImage } : image ? { url: image } : DEFAULT_OG;
  const index = !row?.noindex;
  return { title: t, description: d,
    alternates:{canonical,languages:Object.fromEntries([...locales.map(l=>[l,`${siteUrl()}${localizedPath(path,l)}`]),["x-default",`${siteUrl()}${localizedPath(path,"en")}`]])},
    robots:{index,follow:true,googleBot:{index,follow:true,"max-image-preview":"large","max-snippet":-1,"max-video-preview":-1}},
    openGraph:{title:t,description:d,url:canonical,siteName:"RentacarDost",type:opts.type||"website",locale:OG_LOCALE[lang],alternateLocale:locales.filter(l=>l!==lang).map(l=>OG_LOCALE[l]),images:[{...img,alt:t}]},
    twitter:{card:"summary_large_image",title:t,description:d,images:[img.url]},
  };
}

/* ------------------------------------------------------------------ structured data
   One linked graph per page (schema.org @id references), as on the strongest competitor sites:
   #business (AutoRental) and #website are shared; each page adds a WebPage + BreadcrumbList
   and, where relevant, its main entity (a Car with an Offer). */
export const businessId = () => `${siteUrl()}/#business`;
export const websiteId = () => `${siteUrl()}/#website`;
function hoursSpec(hours?: string) {
  const m = hours?.match(/^Mo-Su\s+(\d{2}:\d{2})-(\d{2}:\d{2})$/);
  if (!m) return hours ? { openingHours: hours } : {};
  return { openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"], opens: m[1], closes: m[2] } };
}
export async function businessSchema() {
  const s=await seoSettings();
  return {"@context":"https://schema.org","@graph":[
    {"@type":["AutoRental","LocalBusiness"],"@id":businessId(),name:"RentacarDost",alternateName:"RentacarDost Rent a Car",url:siteUrl(),
      logo:`${siteUrl()}/icon-512.png`,image:`${siteUrl()}/og-image.jpg`,telephone:PHONE_TEL,priceRange:"₼₼",
      description:"RentacarDost: Bakıda depozitsiz avtomobil icarəsi — gündəlik, həftəlik və aylıq tariflər, tam sığorta, istənilən ölkənin sürücülük vəsiqəsi, istənilən ünvana çatdırılma.",
      areaServed:{"@type":"City",name:"Bakı",containedInPlace:{"@type":"Country",name:"Azerbaijan"}},
      contactPoint:{"@type":"ContactPoint",telephone:PHONE_TEL,contactType:"reservations",availableLanguage:[...locales]},
      address:{"@type":"PostalAddress",streetAddress:s.address||ADDRESS.az.split("\n")[0],addressLocality:"Bakı",addressCountry:"AZ"},hasMap:MAP_URL,
      ...hoursSpec(s.hours),
      geo:{"@type":"GeoCoordinates",latitude:s.latitude??GEO.latitude,longitude:s.longitude??GEO.longitude},
      ...(s.sameAs?.length?{sameAs:s.sameAs}:{}),
    },
    {"@type":"WebSite","@id":websiteId(),url:siteUrl(),name:"RentacarDost",inLanguage:[...locales],publisher:{"@id":businessId()}},
  ]};
}
/** WebPage + BreadcrumbList for one page. `crumbs` are [name, path] pairs after the home crumb. */
export function pageSchema({path,lang,name,crumbs=[],mainEntity,type="WebPage"}:{path:string;lang:Locale;name:string;crumbs?:[string,string][];mainEntity?:object;type?:string}) {
  const url=`${siteUrl()}${localizedPath(path,lang)}`;
  const items=[["RentacarDost","/"] as [string,string],...crumbs];
  return {"@context":"https://schema.org","@graph":[
    {"@type":type,"@id":`${url}#webpage`,url,name,inLanguage:lang,isPartOf:{"@id":websiteId()},about:{"@id":businessId()},
      ...(path!=="/"?{breadcrumb:{"@id":`${url}#breadcrumb`}}:{}),
      ...(mainEntity?{mainEntity}:{})},
    ...(path!=="/"?[{"@type":"BreadcrumbList","@id":`${url}#breadcrumb`,itemListElement:items.map(([n,p],i)=>({"@type":"ListItem",position:i+1,name:n,item:`${siteUrl()}${localizedPath(p,lang)}`}))}]:[]),
  ]};
}
/** A rentable car as schema.org Car with a daily (and weekly/monthly when set) lease offer. */
export function carEntity(car:{slug:string;name:string;make:string;model:string;daily:number;weekly?:number|null;monthly?:number|null;seats:number;doors:number;transmission:string;images:string|string[];status?:string},lang:Locale,description:string) {
  const url=`${siteUrl()}${localizedPath(`/cars/${car.slug}`,lang)}`;
  const images=(typeof car.images==="string"?JSON.parse(car.images) as string[]:car.images).map(i=>new URL(i,siteUrl()).href);
  const price=(value:number,unitCode:string,unitText:string)=>({"@type":"UnitPriceSpecification",price:value,priceCurrency:"AZN",unitCode,unitText,referenceQuantity:{"@type":"QuantitativeValue",value:1,unitCode}});
  return {"@type":"Car","@id":`${url}#vehicle`,name:car.name,description,url,image:images,sku:car.slug,
    brand:{"@type":"Brand",name:car.make},model:car.model,vehicleSeatingCapacity:car.seats,numberOfDoors:car.doors,
    vehicleTransmission:car.transmission==="AUTOMATIC"?"AutomaticTransmission":"ManualTransmission",
    offers:{"@type":"Offer",url,price:car.daily,priceCurrency:"AZN",businessFunction:"http://purl.org/goodrelations/v1#LeaseOut",
      availability:car.status==="rented"?"https://schema.org/OutOfStock":"https://schema.org/InStock",
      priceSpecification:[price(car.daily,"DAY",copy[lang].daily),...(car.weekly?[price(car.weekly,"WEE","week")]:[]),...(car.monthly?[price(car.monthly,"MON","month")]:[])],
      seller:{"@id":businessId()}}};
}
export function jsonLd(value:unknown) { return JSON.stringify(value).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026"); }
