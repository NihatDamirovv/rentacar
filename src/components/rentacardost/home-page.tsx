import { fleet, seoSettings } from "@/lib/seo";
import { publicCar } from "@/lib/public-car";
import { copy, localizedPath, pageMeta, businessSchema, pageSchema, type Locale } from "@/lib/seo";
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
            <nav className="seo-content"><a href={localizedPath("/cars",locale)}>{copy[locale].cars}</a> · <a href={localizedPath("/services/airport",locale)}>{copy[locale].airport}</a> · <a href={localizedPath("/services/baku",locale)}>{copy[locale].baku}</a></nav>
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

