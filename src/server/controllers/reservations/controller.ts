import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser, normalizePhone, validPhone, validName } from "@/lib/auth";
import { bakuDate, addDays, newReservationCode, retryUnique } from "@/lib/codes";

const DELIVERY_FEE = 20;

/* ============================================================
   CREATE SITE RESERVATION (guest or logged-in).
   Flow: validate car/dates/guest identity → block date overlaps
   against PENDING + ACTIVE reservations of the same car →
   optional promo code (another user's code — the OWNER earns
   points only when an ADMIN CONFIRMS the reservation) → optional
   discount code (must be logged in; only its OWNER can spend it;
   consumed atomically here, restored if admin cancels).
   ============================================================ */
export async function handlePOST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);

  const carSlug = String(body?.carId ?? "");
  const dateStr = String(body?.date ?? "");
  const hour = Number(body?.hour ?? 12);
  const days = Number(body?.days ?? 0);
  const delivery = !!body?.delivery;

  const name = String(body?.name ?? "").trim();
  const surname = String(body?.surname ?? "").trim();
  const phone = normalizePhone(String(body?.phone ?? ""));

  const promoCode = String(body?.promoCode ?? "").trim().toUpperCase();
  const discountCode = String(body?.discountCode ?? "").trim().toUpperCase();

  const me = await getSessionUser();
  const rName = me ? me.name : name;
  const rSurname = me ? me.surname : surname;
  const rPhone = me ? me.phone : phone;

  /* --- validation --- */
  if (!carSlug || carSlug.length > 100 || promoCode.length > 40 || discountCode.length > 40) return NextResponse.json({ error: "missing_car" }, { status: 400 });
  if (!Number.isInteger(hour) || hour < 0 || hour > 23)
    return NextResponse.json({ error: "invalid_hour" }, { status: 400 });
  if (!Number.isInteger(days) || days < 1 || days > 30)
    return NextResponse.json({ error: "invalid_days" }, { status: 400 });

  const pickupAt = bakuDate(dateStr, hour);
  if (Number.isNaN(pickupAt.getTime()))
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  if (pickupAt.getTime() < Date.now() - 3600_000)
    return NextResponse.json({ error: "date_past" }, { status: 400 });
  const returnAt = addDays(pickupAt, days);

  if (!validName(rName) || !validName(rSurname))
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  if (!validPhone(rPhone))
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

  const car = await db.car.findUnique({ where: { slug: carSlug } });
  if (!car || !car.active)
    return NextResponse.json({ error: "car_not_found" }, { status: 404 });

  /* --- overlap guard --- */
  const overlapping = await db.reservation.findFirst({
    where: {
      carId: car.id,
      status: { in: ["PENDING", "ACTIVE"] },
      pickupAt: { lt: returnAt },
      returnAt: { gt: pickupAt },
    },
  });
  if (overlapping)
    return NextResponse.json({ error: "car_busy" }, { status: 409 });

  /* --- promo code (optional) --- */
  let promoOwner: { id: string } | null = null;
  if (promoCode) {
    const owner = await db.user.findUnique({
      where: { promoCode },
      select: { id: true },
    });
    if (!owner)
      return NextResponse.json({ error: "promo_not_found" }, { status: 400 });
    if (me && owner.id === me.id)
      return NextResponse.json({ error: "promo_own" }, { status: 400 });
    promoOwner = owner;
  }

  /* --- discount code (optional, owner-only) --- */
  let discountRecord: {
    id: string; code: string; rewardType: string;
    discountPercent: number | null; freeCarSlug: string | null; freeDays: number | null;
  } | null = null;
  if (discountCode) {
    if (!me)
      return NextResponse.json({ error: "discount_login" }, { status: 401 });
    const c = await db.code.findUnique({ where: { code: discountCode } });
    if (!c || c.userId !== me.id)
      return NextResponse.json({ error: "discount_not_found" }, { status: 400 });
    if (c.status === "USED")
      return NextResponse.json({ error: "discount_used" }, { status: 400 });
    if (c.status !== "ACTIVE" || c.expiresAt < new Date())
      return NextResponse.json({ error: "discount_expired" }, { status: 400 });
    /* a FREE_CAR prize is only valid for the car it was won on */
    if (c.rewardType === "FREE_CAR" && c.freeCarSlug && c.freeCarSlug !== car.slug)
      return NextResponse.json({ error: "wrong_car" }, { status: 400 });
    discountRecord = c;
  }

  /* --- price preview --- */
  let subtotal = car.daily * days;
  let total = subtotal + (delivery ? DELIVERY_FEE : 0);
  if (discountRecord?.rewardType === "DISCOUNT") {
    total = Math.round(subtotal * (1 - (discountRecord.discountPercent ?? 0) / 100)) + (delivery ? DELIVERY_FEE : 0);
  } else if (discountRecord?.rewardType === "FREE_CAR") {
    /* freeDays days are on the house — extra days are charged at
       the normal daily rate (e.g. won 1 free day, rents 3 days →
       pays for 2) */
    const free = Math.max(0, discountRecord.freeDays ?? 1);
    const paidDays = Math.max(0, days - free);
    total = paidDays * car.daily + (delivery ? DELIVERY_FEE : 0);
  }

  try {
    const reservation = await db.$transaction(async (tx) => {
      /* re-check overlap inside the transaction (race safety) */
      const again = await tx.reservation.findFirst({
        where: {
          carId: car.id,
          status: { in: ["PENDING", "ACTIVE"] },
          pickupAt: { lt: returnAt },
          returnAt: { gt: pickupAt },
        },
      });
      if (again) throw Object.assign(new Error("car_busy"), { code: "car_busy" });

      /* create first, then consume the discount code atomically with
         usedByReservationId — so an admin CANCEL can hand it back */
      const created = await retryUnique(() =>
        tx.reservation.create({
          data: {
            code: newReservationCode(),
            userId: me?.id ?? null,
            carId: car.id,
            name: rName,
            surname: rSurname,
            phone: rPhone,
            pickupAt,
            returnAt,
            days,
            delivery,
            totalPrice: total,
            promoCodeUsed: promoCode || null,
            discountCode: discountRecord?.code ?? null,
            status: "PENDING",
            source: "SITE",
          },
        }),
      );

      if (discountRecord) {
        const locked = await tx.code.updateMany({
          where: { id: discountRecord.id, status: "ACTIVE", expiresAt: { gt: new Date() } },
          data: {
            status: "USED",
            usedAt: new Date(),
            usedByReservationId: created.id,
          },
        });
        if (locked.count !== 1)
          throw Object.assign(new Error("discount_conflict"), { code: "discount_conflict" });
      }

      await tx.auditLog.create({data:{actor:me?.id||"guest",action:"reservation.created",entityId:created.id,after:created.status}});
      return created;
    });

    return NextResponse.json({
      ok: true,
      code: reservation.code,
      totalPrice: total,
      pointsForOwner: promoOwner ? 10 : 0,
    });
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "discount_conflict") return NextResponse.json({error:"discount_conflict"},{status:409});
    if (code === "car_busy") return NextResponse.json({ error: "car_busy" }, { status: 409 });
    console.error("reservation error", e);
    return NextResponse.json({ error: "reservation_failed" }, { status: 500 });
  }
}

/* My reservations (profile page) */
export async function handleGET() {
  await ensureSeeded();
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });

  const reservations = await db.reservation.findMany({
    where: { userId: me.id },
    orderBy: { pickupAt: "asc" },
    take: 100,
  });

  const cars = await db.car.findMany({
    where: { id: { in: reservations.map((r) => r.carId) } },
    select: { id: true, slug: true, name: true, daily: true, images: true },
  });
  const carById = new Map(cars.map((c) => [c.id, c]));

  return NextResponse.json({
    reservations: reservations.map((r) => ({
      id: r.id,
      code: r.code,
      status: r.status,
      source: r.source,
      cancelReason: r.cancelReason,
      carName: carById.get(r.carId)?.name ?? "—",
      carImage: JSON.parse(carById.get(r.carId)?.images ?? "[]")[0] ?? null,
      pickupAt: r.pickupAt.toISOString(),
      returnAt: r.returnAt.toISOString(),
      days: r.days,
      totalPrice: r.totalPrice,
      delivery: r.delivery,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}



