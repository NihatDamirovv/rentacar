import { db } from "./db";
import { FLEET } from "./fleet-data";

/* ============================================================
   LAZY SEED — runs once on the first API hit after any cold
   start (dev, standalone, zip extraction). Cheap afterwards:
   a cached in-process flag short-circuits every later call.
   Seeds: 43 cars from fleet-data, the wheel (6 segments,
   3 empty + 3 prizes), 2 market items, the admin credentials.
   ============================================================ */

export const PROMO_POINTS = 10;

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = doSeed().catch((e) => {
      seedPromise = null; // allow retry after a transient failure
      throw e;
    });
  }
  return seedPromise;
}

async function doSeed(): Promise<void> {
  const flag = await db.setting.findUnique({ where: { key: "seeded_v1" } });
  if (flag) return;

  /* --- cars --- */
  const cars = FLEET.map((c, i) => ({
    slug: c.id,
    name: c.name,
    make: c.make,
    model: c.model,
    category: c.category,
    tags: JSON.stringify(c.tags),
    daily: c.daily,
    weekly: c.weekly,
    monthly: c.monthly,
    status: c.status,
    seats: c.seats,
    doors: c.doors,
    transmission: c.transmission,
    ac: c.ac,
    images: JSON.stringify(c.images),
    sortOrder: i,
    active: true,
  }));
  for (const car of cars) {
    await db.car.upsert({ where: { slug: car.slug }, create: car, update: {} });
  }

  /* --- wheel --- */
  await db.wheelConfig.upsert({
    where: { id: "main" },
    create: { id: "main", enabled: true, periodHours: 168, codeValidHours: 24 },
    update: {},
  });
  const existingPrizes = await db.wheelPrize.count();
  if (existingPrizes === 0) {
    await db.wheelPrize.createMany({
      data: [
        { label: "20% ENDİRİM", isEmpty: false, discountPercent: 20, weight: 18, color: "#232323", sortOrder: 0, active: true },
        { label: "BOŞ", isEmpty: true, weight: 22, color: "#0A0A0A", sortOrder: 1, active: true },
        { label: "PULSUZ CAMRY 1 GÜNLÜK", isEmpty: false, freeCarSlug: "toyota-camry", freeDays: 1, weight: 6, color: "#232323", sortOrder: 2, active: true },
        { label: "BOŞ", isEmpty: true, weight: 22, color: "#0A0A0A", sortOrder: 3, active: true },
        { label: "50% ENDİRİM", isEmpty: false, discountPercent: 50, weight: 8, color: "#232323", sortOrder: 4, active: true },
        { label: "BOŞ", isEmpty: true, weight: 24, color: "#0A0A0A", sortOrder: 5, active: true },
      ],
    });
  }

  /* --- market --- */
  const existingItems = await db.marketItem.count();
  if (existingItems === 0) {
    await db.marketItem.createMany({
      data: [
        {
          title: "İstənilən maşına 15% ENDİRİM",
          description: "Bütün park üzrə 15% endirim — bir dəfəlik istifadə.",
          pointsCost: 50,
          rewardType: "DISCOUNT",
          discountPercent: 15,
          sortOrder: 0,
          active: true,
        },
        {
          title: "Mustang 1 GÜNLÜK PULSUZ",
          description: "Ford Mustang 2023 — 1 gün pulsuz icarə.",
          pointsCost: 200,
          rewardType: "FREE_CAR",
          freeCarSlug: "ford-mustang-2023-12",
          freeDays: 1,
          sortOrder: 1,
          active: true,
        },
      ],
    });
  }

  // Administrator provisioning is an explicit private CLI operation.

  await db.setting.upsert({
    where: { key: "seeded_v1" },
    create: { key: "seeded_v1", value: new Date().toISOString() },
    update: {},
  });
}
