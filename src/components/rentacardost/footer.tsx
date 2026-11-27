"use client";

import { Phone } from "lucide-react";
import { useLang } from "@/lib/i18n";
import { waHref, PHONE_TEL, PHONE_DISPLAY } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

export function Footer({businessAddress,businessHours}:{businessAddress?:string;businessHours?:string}) {
  const { t,lang } = useLang();
  const local = (path:string) => `${lang==='az'?'':'/'+lang}${path}`;

  const FLEET_LINKS = [
    { label: t.footer.fleetLinks[0], href: local("/cars") },
    { label: t.footer.fleetLinks[1], href: local("/cars") },
    { label: t.footer.fleetLinks[2], href: local("/cars") },
    { label: t.footer.fleetLinks[3], href: local("/cars") },
  ];

  const COMPANY_LINKS = [
    { label: t.nav.how, href: local("/how-it-works") },
    { label: t.nav.quality, href: local("/quality") },
    { label: t.nav.contact, href: local("/contact") },
  ];

  return (
    <footer id="contact" className="scroll-mt-16 bg-obsidian">
      <div className="mx-auto max-w-[1600px] px-5 sm:px-8 lg:ps-10">
        {/* Main grid */}
        <div className="grid grid-cols-1 gap-10 border-b border-steel py-14 md:grid-cols-12 lg:gap-6">
          {/* Brand */}
          <div className="md:col-span-5 lg:col-span-4">
            <p className="font-display text-2xl leading-tight tracking-wide text-paper">
              RentacarDost
              <br />
              RENT A CAR
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-fog">
              {t.footer.tagline}
            </p>
            <p className="mt-4 max-w-[300px] font-sans text-[13px] leading-relaxed text-ash">
              {t.footer.desc}
            </p>
          </div>

          {/* Fleet links */}
          <div className="md:col-span-3 lg:col-span-2">
            <p className="label-mono">{t.footer.fleetTitle}</p>
            <ul className="mt-4 space-y-3">
              {FLEET_LINKS.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="font-sans text-[13px] text-ash transition-colors duration-200 hover:text-paper"
                    style={{ transitionTimingFunction: "linear" }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Company links */}
          <div className="md:col-span-4 lg:col-span-2">
            <p className="label-mono">{t.footer.companyTitle}</p>
            <ul className="mt-4 space-y-3">
              {COMPANY_LINKS.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    className="font-sans text-[13px] text-ash transition-colors duration-200 hover:text-paper"
                    style={{ transitionTimingFunction: "linear" }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href={waHref(t.wa.generic())}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 font-sans text-[13px] text-paper transition-colors duration-200"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 text-wa" />
                  {t.footer.whatsapp}
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4 lg:col-span-2">
            <p className="label-mono">{t.footer.contactTitle}</p>
            <address className="mt-4 space-y-3 font-sans text-[13px] not-italic leading-relaxed text-ash">
              <p style={{ whiteSpace: "pre-line" }}>{businessAddress ? `${businessAddress}\nBakı, Azərbaycan` : t.footer.address}</p>
              <p>
                <a
                  href={`tel:${PHONE_TEL}`}
                  dir="ltr"
                  className="flex items-center gap-2 text-paper transition-colors duration-200 hover:text-paper"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.5} />
                  {PHONE_DISPLAY}
                </a>
              </p>
            </address>
          </div>

          {/* Operations */}
          <div className="md:col-span-12 lg:col-span-2">
            <p className="label-mono">{t.footer.operationsTitle}</p>
            <ul className="mt-4 space-y-3 font-mono text-[11.5px] tracking-[0.08em] text-ash">
              {(businessHours ? [{k:t.footer.operationsTitle,v:businessHours}] : t.footer.ops).map((op) => (
                <li key={op.k} className="flex justify-between border-b border-gunmetal pb-2">
                  <span className="text-fog">{op.k}</span>
                  <span className="text-paper">{op.v}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar — extra bottom padding keeps the copyright clear
            of the iOS home indicator when launched fullscreen standalone */}
        <div
          className="flex flex-col items-start justify-between gap-3 py-6 sm:flex-row sm:items-center"
          style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-fog">
            {t.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
