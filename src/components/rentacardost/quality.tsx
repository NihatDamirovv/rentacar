"use client";

import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import { waHref } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

/* ============================================================
   QUALITY — bold statements about the standard of the service.
   No rules, no deposits, no small print: every cell underlines
   one quality promise (insurance, 250 km/day, delivery,
   cleanliness, professionalism, support).
   ============================================================ */

export function Quality({asPage=false}:{asPage?:boolean}={}) {
  const Heading = asPage ? "h1" : "h2";
  const { t } = useLang();

  return (
    <section id="quality" className="scroll-mt-16 border-b border-steel bg-obsidian">
      <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:py-28 lg:ps-10">
        {/* Header */}
        <div className="grid grid-cols-12 items-end gap-6">
          <div className="col-span-12 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, z: -50, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <p className="section-tag flex items-center gap-3">
                <span className="h-px w-10 bg-steel" />
                {t.quality.tag}
              </p>
              <Heading className="mt-4 font-display text-5xl leading-[0.95] tracking-[0.01em] text-paper sm:text-6xl lg:text-7xl">
                {t.quality.titleL1}
                {" "}<br />
                <span className="text-fog">{t.quality.titleL2}</span>
              </Heading>
            </motion.div>
          </div>
          <div className="col-span-12 lg:col-span-5">
            <motion.p
              initial={{ opacity: 0, z: -40, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.1 }}
              className="max-w-[440px] font-sans text-[14px] leading-relaxed text-ash lg:ms-auto"
            >
              {t.quality.sub}
            </motion.p>
          </div>
        </div>

        {/* Quality statements */}
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.quality.items.map((item, i) => (
            <motion.div
              key={item.k}
              initial={{ opacity: 0, z: -60, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, ease: EASE, delay: 0.06 * (i % 3) }}
              className="group border border-steel bg-charcoal p-8 transition-colors duration-300 hover:border-iron sm:p-10"
              style={{ transitionTimingFunction: "cubic-bezier(0.04,0.62,0.23,0.98)" }}
            >
              <p className="label-mono">{item.k}</p>
              <p className="mt-3 break-words font-display text-4xl leading-none text-paper transition-colors duration-300 group-hover:text-tickup lg:text-5xl">
                {item.v}
              </p>
              <p className="mt-5 max-w-[300px] font-sans text-[13.5px] leading-relaxed text-ash">
                {item.note}
              </p>
            </motion.div>
          ))}
        </div>

        {/* CTA band */}
        <motion.div
          initial={{ opacity: 0, z: -40, transformPerspective: 900 }}
          whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, ease: EASE }}
          className="mt-14 flex flex-col items-start justify-between gap-6 border border-steel bg-paper p-8 text-obsidian sm:flex-row sm:items-center sm:p-10"
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.28em] text-gunmetal">
              {t.quality.ctaTag}
            </p>
            <p className="mt-2 font-display text-3xl leading-none sm:text-4xl">
              {t.quality.ctaTitle}
            </p>
          </div>
          <a
            href={waHref(t.wa.generic())}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-16 shrink-0 items-center gap-3 bg-obsidian px-8 font-head text-[13px] font-bold uppercase tracking-[0.2em] text-paper transition-colors duration-200 hover:bg-wa hover:text-obsidian"
            style={{ transitionTimingFunction: "linear" }}
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t.quality.ctaBtn}
          </a>
        </motion.div>
      </div>
    </section>
  );
}
