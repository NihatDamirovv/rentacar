import { fleet, seoSettings } from "@/lib/seo";
import { publicCar } from "@/lib/public-car";
import { copy, localizedPath, pageMeta, businessSchema, pageSchema, categories, type Locale } from "@/lib/seo";
import { HOME_INTRO, CATEGORY_COPY, CONDITIONS } from "@/lib/seo-content";
import { StructuredData } from "@/components/rentacardost/seo-pages";
import { LanguageProvider } from "@/lib/i18n";
import { Navbar } from "@/components/rentacardost/navbar";
import { ScrollHero } from "@/components/rentacardost/scroll-hero";
import { Fleet } from "@/components/rentacardost/fleet";
import { HowItWorks } from "@/components/rentacardost/how-it-works";
import { Quality } from "@/components/rentacardost/quality";
import { Footer } from "@/components/rentacardost/footer";
import { RentModal } from "@/components/rentacardost/rent-modal";
import { WhatsAppFab } from "@/components/rentacardost/whatsapp-fab";
import { SWRegister } from "@/components/rentacardost/sw-register";
import { InstallPrompt } from "@/components/rentacardost/install-prompt";
import { WheelToast } from "@/components/rentacardost/wheel-toast";

export default async function Home({ locale = "az" }: { locale?: Locale } = {}) {
  const cars=(await fleet()).map(publicCar);
  const business=await seoSettings();
  return (
    <LanguageProvider initialLang={locale}>
      <div className="flex min-h-screen flex-col bg-obsidian text-paper">
        <Navbar />
        <main className="flex-1">
          {/* full-viewport 3D scroll-animation landing */}
          <ScrollHero />
          {/* content flows over the fixed 3D studio */}
          <div className="relative z-10 bg-obsidian">
            <Fleet initialCars={cars}/>
            {/* crawlable intro: the 3D hero is mostly canvas, so the page needs real text for search engines */}
            <section className="seo-content" aria-labelledby="home-intro">
              <h2 id="home-intro">{HOME_INTRO[locale].h2}</h2>
              <p className="text-ash">{HOME_INTRO[locale].p({count:cars.length,min:cars.length?Math.min(...cars.map(c=>c.daily)):0})}</p>
              <p className="text-ash">{CONDITIONS[locale]}</p>
              <nav><a href={localizedPath("/cars",locale)}>{copy[locale].cars}</a><a href={localizedPath("/faq",locale)}>{copy[locale].faq}</a><a href={localizedPath("/services/airport",locale)}>{copy[locale].airport}</a><a href={localizedPath("/services/baku",locale)}>{copy[locale].baku}</a>{categories.map(c=><a key={c} href={localizedPath(`/categories/${c.toLowerCase()}`,locale)}>{CATEGORY_COPY[c][locale].title}</a>)}</nav>
            </section>
            <StructuredData value={await businessSchema()}/>
            <StructuredData value={pageSchema({path:"/",lang:locale,name:copy[locale].home})}/>
            <HowItWorks />
            <Quality />
          </div>
        </main>
        <div className="relative z-10">
          <Footer businessAddress={business.address} businessHours={business.hours}/>
        </div>
        <RentModal />
        <WhatsAppFab />
        <SWRegister />
        <InstallPrompt />
        <WheelToast />
      </div>
    </LanguageProvider>
  );
}

export async function homeMetadata(locale: Locale = "az") { return pageMeta("/",locale,copy[locale].home,copy[locale].description); }

