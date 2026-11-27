import { LanguageProvider } from "@/lib/i18n";
import { Navbar } from "@/components/rentacardost/navbar";
import { AuthPage } from "@/components/rentacardost/auth-forms";
import { WhatsAppFab } from "@/components/rentacardost/whatsapp-fab";

export const metadata = { robots: { index: false, follow: false }, title: "Qeydiyyat — RentacarDost RENT A CAR" };

export default function RegisterPage() {
  return (
    <LanguageProvider>
      <div className="flex min-h-screen flex-col bg-obsidian text-paper">
        <Navbar />
        <main className="flex-1">
          <AuthPage mode="register" />
        </main>
        <WhatsAppFab />
      </div>
    </LanguageProvider>
  );
}
