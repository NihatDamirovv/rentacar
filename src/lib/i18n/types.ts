export type Lang = "en" | "az" | "ru" | "ur" | "ar" | "tr";

export interface RentMsgParams {
  car: string;
  days: number;
  date: string;
  /** Delivery request line — empty string when delivery is off */
  delivery: string;
  total: string;
}

/** A typographic phase pinned to a camera keyframe while scrolling */
export interface ScrollPhase {
  tag: string;
  titleL1: string;
  titleL2: string;
  sub: string;
  cells: Array<{ k: string; v: string }>;
}

export interface Dict {
  brandTag: string;
  nav: {
    fleet: string;
    quality: string;
    how: string;
    contact: string;
    book: string;
    close: string;
  };
  scroll: {
    loading: string;
    scrollCue: string;
    p0: {
      tag: string;
      titleL1: string;
      titleL2: string;
      titleL3: string;
      sub: string;
      ctaRent: string;
      ctaFleet: string;
      stats: Array<{ k: string; v: string }>;
    };
    /** 01 — pinned to the side-profile keyframe */
    p1: ScrollPhase;
    /** 02 — pinned to the rear 3/4 keyframe */
    p2: ScrollPhase;
    /** 03 — pinned to the high top-down keyframe */
    p3: ScrollPhase;
    /** Finale — the CTA rides above the car; the giant RentacarDost
        outline backdrop (not localized) stays behind it */
    p4: {
      /** Localized mono line above the CTA */
      tag: string;
      cta: string;
    };
  };
  fleet: {
    tag: string;
    titleL1: string;
    titleL2: string;
    sub: string;
    filters: {
      all: string;
      sedan: string;
      suv: string;
      lux: string;
      offroad: string;
      coupe: string;
      econom: string;
    };
    sortLabel: string;
    sort: {
      featured: string;
      priceAsc: string;
      priceDesc: string;
    };
    count: (n: number, total: number) => string;
    rentNow: string;
    /** Card status flag — free right now */
    statusAvailable: string;
    /** Card status flag — currently with a customer */
    statusRented: string;
    /** Rented badge — when the car is next free (date = "09.09") */
    busyUntil: (date: string) => string;
    priceDaily: string;
    priceWeekly: string;
    priceMonthly: string;
    perDay: string;
    specs: {
      seats: string;
      doors: string;
      gearbox: string;
      ac: string;
      acYes: string;
      acNo: string;
    };
    /** Daily mileage included — 250 km on every car */
    dailyKm: string;
    fullInsurance: string;
    imgAlt: (name: string) => string;
    classes: {
      SUV: string;
      SEDAN: string;
      LUX: string;
      OFFROAD: string;
      COUPE: string;
      ECONOM: string;
    };
  };
  modal: {
    title: string;
    carLabel: string;
    duration: string;
    daysUnit: string;
    quick: number[];
    date: string;
    deliveryTitle: string;
    deliveryLabel: string;
    /** Shown only when the delivery option is on */
    deliveryNotice: string;
    deliveryRow: (fee: string) => string;
    total: string;
    totalNote: string;
    /** Delivery line injected into the WhatsApp message */
    deliveryMsg: string;
    send: string;
    orCall: string;
    close: string;
    preview: string;
    calc: (price: string, days: number) => string;
    decAria: string;
    incAria: string;
  };
  wa: {
    rentMessage: (p: RentMsgParams) => string;
    generic: () => string;
  };
  how: {
    tag: string;
    titleL1: string;
    titleL2: string;
    sub: string;
    steps: Array<{ n: string; title: string; body: string; details: string[] }>;
  };
  quality: {
    tag: string;
    titleL1: string;
    titleL2: string;
    sub: string;
    items: Array<{ k: string; v: string; note: string }>;
    ctaTag: string;
    ctaTitle: string;
    ctaBtn: string;
  };
  footer: {
    tagline: string;
    desc: string;
    fleetTitle: string;
    fleetLinks: string[];
    companyTitle: string;
    contactTitle: string;
    address: string;
    operationsTitle: string;
    ops: Array<{ k: string; v: string }>;
    copyright: string;
    whatsapp: string;
  };
  fab: {
    aria: string;
  };
  install: {
    /** mono chip on the install banner — "APP" */
    tag: string;
    /** banner headline — desktop variant */
    titleDesktop: string;
    /** banner headline — phone variant */
    titleMobile: string;
    /** banner support line — desktop variant */
    bodyDesktop: string;
    /** banner support line — phone variant */
    bodyMobile: string;
    /** primary button label — desktop */
    actionDesktop: string;
    /** primary button label — phone */
    actionMobile: string;
    /** iOS manual-install sheet title */
    iosTitle: string;
    /** iOS share-sheet steps (3) */
    iosSteps: [string, string, string];
    /** iOS sheet footnote */
    iosNote: string;
    /** dismiss control label / aria */
    dismiss: string;
  };
  /* ===== admin console install banner (separate RentacarDost ADMIN app) ===== */
  installAdmin: {
    /** mono chip on the admin install banner */
    tag: string;
    /** banner headline — desktop variant */
    titleDesktop: string;
    /** banner headline — phone variant */
    titleMobile: string;
    /** banner support line — desktop variant */
    bodyDesktop: string;
    /** banner support line — phone variant */
    bodyMobile: string;
    /** primary button label — desktop */
    actionDesktop: string;
    /** primary button label — phone */
    actionMobile: string;
    /** iOS manual-install sheet title */
    iosSheetTitle: string;
    /** iOS share-sheet steps (3) */
    iosSteps: [string, string, string];
    /** iOS sheet footnote */
    iosNote: string;
    /** fallback (no install API) sheet title */
    fallbackSheetTitle: string;
    /** fallback manual-install steps (3) — browser menu route */
    fallbackSteps: [string, string, string];
    /** fallback sheet footnote */
    fallbackNote: string;
    /** dismiss control label / aria */
    dismiss: string;
  };
  /* ===== customer account / loyalty system ===== */
  auth: {
    loginNav: string;
    profileNav: string;
    loginTitle: string;
    loginSub: string;
    registerTitle: string;
    registerSub: string;
    name: string;
    surname: string;
    phone: string;
    phoneHint: string;
    password: string;
    passwordHint: string;
    loginBtn: string;
    registerBtn: string;
    toRegister: string;
    toLogin: string;
    welcomeTitle: string;
    promoIntro: string;
    welcomeSpin: string;
    logout: string;
    submitting: string;
  };
  profile: {
    title: string;
    pointsLabel: string;
    promoLabel: string;
    promoHint: string;
    copy: string;
    copied: string;
    tabWheel: string;
    tabMarket: string;
    tabCodes: string;
    tabResv: string;
    backToFleet: string;
    account: string;
  };
  wheel: {
    title: string;
    sub: string;
    spin: string;
    nextIn: string;
    won: string;
    empty: string;
    yourCode: string;
    validFor: string;
    copyCode: string;
    history: string;
    noHistory: string;
    loginFirst: string;
    disabled: string;
  };
  market: {
    title: string;
    sub: string;
    redeem: string;
    cost: string;
    redeemedTitle: string;
    redeemedBody: string;
    notEnough: string;
    loginFirst: string;
    loadError: string;
    retry: string;
  };
  codes: {
    title: string;
    empty: string;
    statusActive: string;
    statusUsed: string;
    use: string;
    statusExpired: string;
    expiresIn: string;
    sourceWheel: string;
    sourceMarket: string;
    usedAt: string;
  };
  resv: {
    title: string;
    statusPending: string;
    statusActive: string;
    statusCompleted: string;
    statusCancelled: string;
    cancelReason: string;
    pickup: string;
    return: string;
    car: string;
    total: string;
    codeLabel: string;
    daysUnit: string;
    delivery: string;
    timeLeft: string;
    overdue: string;
    none: string;
  };
  siteResv: {
    method: string;
    viaWhatsapp: string;
    viaSite: string;
    siteHint: string;
    yourInfo: string;
    name: string;
    surname: string;
    phone: string;
    hour: string;
    promoOptional: string;
    promoHint: string;
    discountOptional: string;
    discountHint: string;
    loginHint: string;
    autoFilled: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successBody: string;
    successCode: string;
    ok: string;
  };
  wheelToast: {
    tag: string;
    title: string;
    body: string;
    cta: string;
    dismiss: string;
  };
  notify: {
    bell: string;
    tag: string;
    cancelled: string;
    confirmed: string;
    completed: string;
    view: string;
    close: string;
    /* the two standard admin cancellation presets, localized —
       custom free-text reasons pass through as written */
    reason1: string;
    reason2: string;
  };
  freeCar: {
    tag: string;
    title: string;
    prizeLabel: string;
    date: string;
    hour: string;
    days: string;
    freeDays: string;
    extraDays: string;
    extraNote: string;
    total: string;
    submit: string;
    submitting: string;
    successTitle: string;
    codeLabel: string;
    pendingNote: string;
  };
  apiErrors: Record<string, string>;
}
