"use client";

import { useLang } from "@/lib/i18n";
import { waHref } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

export function WhatsAppFab() {
  const { t } = useLang();

  return (
    <a
      href={waHref(t.wa.generic())}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.fab.aria}
      title={t.fab.aria}
      className="fixed end-5 z-40 flex h-12 w-12 items-center justify-center border border-steel/60 bg-wa text-obsidian shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition-colors duration-200 hover:bg-wa-deep"
      style={{
        transitionTimingFunction: "linear",
        /* sits above the iOS home indicator in fullscreen standalone */
        bottom: "calc(1.25rem + env(safe-area-inset-bottom))",
      }}
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
