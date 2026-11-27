/* Institutional motion constants — hard stops only, no springs */
export const EASE = [0.04, 0.62, 0.23, 0.98] as const;
export const EASE_CSS = "cubic-bezier(0.04, 0.62, 0.23, 0.98)";
export const DUR = 0.55;

export const snapFade = {
  initial: { opacity: 0, z: -70, transformPerspective: 900 },
  whileInView: { opacity: 1, z: 0, transformPerspective: 900 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: DUR, ease: EASE },
} as const;

export const snapFadeFast = {
  initial: { opacity: 0, z: -40, transformPerspective: 900 },
  whileInView: { opacity: 1, z: 0, transformPerspective: 900 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.4, ease: EASE },
} as const;
