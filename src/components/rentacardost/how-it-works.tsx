"use client";

import { motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";

export function HowItWorks({asPage=false}:{asPage?:boolean}={}) {
  const Heading = asPage ? "h1" : "h2";
  const { t } = useLang();

  return (
    <section id="how-it-works" className="scroll-mt-16 border-b border-steel bg-obsidian">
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
                {t.how.tag}
              </p>
              <Heading className="mt-4 font-display text-5xl leading-[0.95] tracking-[0.01em] text-paper sm:text-6xl lg:text-7xl">
                {t.how.titleL1}
                {" "}<br />
                <span className="text-fog">{t.how.titleL2}</span>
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
              {t.how.sub}
            </motion.p>
          </div>
        </div>

        {/* Steps grid */}
        <div className="mt-16 grid grid-cols-1 divide-y divide-steel border border-steel md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
          {t.how.steps.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, z: -60, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, ease: EASE, delay: 0.1 * i }}
              className="group relative bg-obsidian p-8 transition-colors duration-300 hover:bg-charcoal lg:p-10"
              style={{ transitionTimingFunction: "cubic-bezier(0.04,0.62,0.23,0.98)" }}
            >
              <span className="absolute end-6 top-6 font-mono text-[10px] tracking-[0.24em] text-fog">
                {step.n}/03
              </span>
              <p
                className="font-display text-7xl leading-none text-steel transition-colors duration-300 group-hover:text-fog lg:text-8xl"
                style={{ transitionTimingFunction: "linear" }}
              >
                {step.n}
              </p>
              <h3 className="mt-6 font-head text-2xl font-black uppercase tracking-[0.08em] text-paper">
                {step.title}
              </h3>
              <p className="mt-4 font-sans text-[13.5px] leading-relaxed text-ash">
                {step.body}
              </p>
              <ul className="mt-6 border-t border-gunmetal">
                {step.details.map((d) => (
                  <li
                    key={d}
                    className="flex items-center gap-3 border-b border-gunmetal py-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-fog"
                  >
                    <span className="h-1 w-1 shrink-0 bg-iron" />
                    {d}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
