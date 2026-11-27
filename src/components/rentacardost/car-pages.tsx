import { notFound } from 'next/navigation';
import { LanguageProvider } from '@/lib/i18n';
import { fleet,seoSettings,copy, type Locale } from '@/lib/seo';
import { publicCar } from '@/lib/public-car';
import { findCar } from '@/server/cars/service';
import { Navbar } from './navbar';
import { Footer } from './footer';
import { Fleet, CarDetailView } from './fleet';
import { RentModal } from './rent-modal';
import { PageStructuredData } from './seo-pages';
import { HowItWorks } from './how-it-works';
import { Quality } from './quality';
export async function CarPages({path,lang}:{path:string;lang:Locale}) {
 const parts=path.split('/').filter(Boolean);
 if(parts[0]!=='cars'||parts.length>2)notFound();
 const car=parts[1]?await findCar(parts[1]):null;
 if(parts[1]&&!car)notFound();
 const settings=await seoSettings();
 return <LanguageProvider initialLang={lang}><Navbar/><main className="min-h-screen bg-obsidian pt-16 text-paper">{car?<CarDetailView car={car}/>:<Fleet asPage initialCars={(await fleet()).map(publicCar)}/>}<PageStructuredData path={path} lang={lang}/></main><Footer businessAddress={settings.address} businessHours={settings.hours}/><RentModal/></LanguageProvider>;
}
export async function InfoPage({path,lang}:{path:string;lang:Locale}) {
 const settings=await seoSettings();
 return <LanguageProvider initialLang={lang}><Navbar/><main className="min-h-[50vh] bg-obsidian pt-16 text-paper">{path==='/how-it-works'?<HowItWorks asPage/>:path==='/quality'?<Quality asPage/>:<h1 className="mx-auto max-w-[1600px] px-6 py-14 text-4xl">{copy[lang].contact}</h1>}<PageStructuredData path={path} lang={lang}/></main><Footer businessAddress={settings.address} businessHours={settings.hours}/></LanguageProvider>;
}
