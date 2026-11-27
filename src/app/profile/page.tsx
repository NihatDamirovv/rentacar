import { LanguageProvider } from "@/lib/i18n";
import { Navbar } from "@/components/rentacardost/navbar";
import { ProfileApp } from "@/components/rentacardost/profile-app";
import { WhatsAppFab } from "@/components/rentacardost/whatsapp-fab";

export const metadata = { robots: { index: false, follow: false }, title: "Şəxsi Kabinet — RentacarDost RENT A CAR" };

export default function ProfilePage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-obsidian text-paper">
        <Navbar />
        <main className="flex-1">
          <ProfileApp />
        </main>
        <WhatsAppFab />
      </div>
    </LanguageProvider>
  );
}
