import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded, PROMO_POINTS } from "@/lib/seed";
import { isAdmin, adminActor, normalizePhone, validPhone, validName } from "@/lib/auth";
import { bakuDate, addDays, newReservationCode, retryUnique } from "@/lib/codes";

/* ============================================================
   ADMIN RESERVATIONS
   GET    — filtered list (PENDING / ACTIVE / archive) with all
             car/user/promo/discount data + extension history
   POST   — manual reservation (phone / WhatsApp customers)
   PATCH  — lifecycle actions:
             confirm   PENDING → ACTIVE  (promo code
                       owner earns points exactly once, inside the
                       same transaction)
             complete  ACTIVE → COMPLETED
             cancel    any → CANCELLED (promo
                       points clawed back; consumed discount code
                       re-activated for its remaining validity)
             extend    ACTIVE → returnAt += days (logged as an
                       admin Extension)
   ============================================================ */

function serialize(r: {
  id: string; code: string; userId: string | null; name: string; surname: string;
  phone: string; pickupAt: Date; returnAt: Date; days: number; delivery: boolean;
  totalPrice: number | null; promoCodeUsed: string | null;
  promoPointsAwarded: boolean; discountCode: string | null; status: string;
  source: string; notes: string | null; cancelReason: string | null;
  createdAt: Date; confirmedAt: Date | null;
  completedAt: Date | null; car: { slug: string; name: string; images: string };
  extensions: Array<{ id: string; oldReturnAt: Date; newReturnAt: Date; days: number; priceAdded: number; byAdmin: boolean; byUserId: string | null; createdAt: Date }>;
}) {
  return {
    id: r.id, code: r.code, userId: r.userId, name: r.name, surname: r.surname,
    phone: r.phone, pickupAt: r.pickupAt.toISOString(), returnAt: r.returnAt.toISOString(),
    days: r.days, delivery: r.delivery, totalPrice: r.totalPrice,
    promoCodeUsed: r.promoCodeUsed, promoPointsAwarded: r.promoPointsAwarded,
    discountCode: r.discountCode, status: r.status, source: r.source,
    notes: r.notes, cancelReason: r.cancelReason, createdAt: r.createdAt.toISOString(),
    confirmedAt: r.confirmedAt?.toISOString() ?? null,
    completedAt: r.completedAt?.toISOString() ?? null,
    carSlug: r.car.slug, carName: r.car.name,
    carImage: JSON.parse(r.car.images)[0] ?? null,
    extensions: r.extensions.map((e) => ({
      id: e.id, oldReturnAt: e.oldReturnAt.toISOString(),
      newReturnAt: e.newReturnAt.toISOString(), days: e.days,
      priceAdded: e.priceAdded, byAdmin: e.byAdmin, byUserId: e.byUserId,
      createdAt: e.createdAt.toISOString(),
    })),
  };
}

export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();

  const url = new URL(req.url);
  const status = url.searchParams.get("status") ?? "PENDING"; // PENDING | ACTIVE | ARCHIVE
  const sort = url.searchParams.get("sort") ?? "pickup_asc"; // pickup_asc | return_asc | created_desc
  const q = (url.searchParams.get("q") ?? "").trim().slice(0,100).toLowerCase();
  const page=Math.max(0,Math.min(100000,parseInt(url.searchParams.get("page")||"0",10)||0));

  const where: Record<string, unknown> =
    status === "ARCHIVE"
      ? { status: { in: ["COMPLETED", "CANCELLED"] } }
      : { status };

  if (q) {
    where.OR = [
      { name: { contains: q } }, { surname: { contains: q } },
      { phone: { contains: q } }, { code: { contains: q } },
      { car: { name: { contains: q } } },
    ];
  }

  const orderBy =
    sort === "return_asc"
      ? { returnAt: "asc" as const }
      : sort === "created_desc"
        ? { createdAt: "desc" as const }
        : { pickupAt: "asc" as const };

  /* default sort = "closest pickup first, top to bottom" per spec */
  const list = await db.reservation.findMany({
    where,
    orderBy,
    take: 100,
    skip: page*100,
    include: {
      car: { select: { slug: true, name: true, images: true } },
      extensions: { orderBy: { createdAt: "asc" } },
    },
  });

  const total=await db.reservation.count({where});
  return NextResponse.json({ reservations: list.map(serialize),page,total,hasMore:(page+1)*100<total });
}

/* ---------- manual reservation (phone/WhatsApp customers) ---------- */
export async function handlePOST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));

  const carSlug = String(body?.carId ?? "");
  const dateStr = String(body?.date ?? "");
  const hour = Number(body?.hour ?? 12);
  const days = Number(body?.days ?? 0);
  const name = String(body?.name ?? "").trim();
  const surname = String(body?.surname ?? "").trim();
  const phone = normalizePhone(String(body?.phone ?? ""));
  const source = ["WHATSAPP", "MANUAL"].includes(String(body?.source))
    ? String(body?.source)
    : "MANUAL";
  const notes = String(body?.notes ?? "").trim() || null;
  if((notes?.length||0)>2000) return NextResponse.json({error:"notes_too_long"},{status:400});

  if (!Number.isInteger(days) || days < 1 || days > 90)
    return NextResponse.json({ error: "invalid_days" }, { status: 400 });
  if (!validName(name) || !validName(surname))
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  if (!validPhone(phone))
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });

  const car = await db.car.findUnique({ where: { slug: carSlug } });
  if (!car) return NextResponse.json({ error: "car_not_found" }, { status: 404 });

  const pickupAt = bakuDate(dateStr, hour);
  if (Number.isNaN(pickupAt.getTime()))
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const returnAt = addDays(pickupAt, days);

  const overlapping = await db.reservation.findFirst({
    where: {
      carId: car.id, status: { in: ["PENDING", "ACTIVE"] },
      pickupAt: { lt: returnAt }, returnAt: { gt: pickupAt },
    },
  });
  if (overlapping)
    return NextResponse.json({ error: "car_busy" }, { status: 409 });

  const actor=await adminActor();
  const reservation = await db.$transaction(async tx=>{
   const conflict=await tx.reservation.findFirst({where:{carId:car.id,status:{in:["PENDING","ACTIVE"]},pickupAt:{lt:returnAt},returnAt:{gt:pickupAt}}});
   if(conflict)throw new Error("reservation_conflict");
   const created = await retryUnique(() =>
    tx.reservation.create({
      data: {
        code: newReservationCode(),
        carId: car.id, name, surname, phone, pickupAt, returnAt, days,
        totalPrice: car.daily * days, source, notes,
        status: "PENDING",
      },
    }),
  );
   await tx.auditLog.create({data:{actor,action:"reservation.created.manual",entityId:created.id,after:"PENDING"}});
   return created;
  });
  return NextResponse.json({ ok: true, code: reservation.code });
}

/* ---------- lifecycle actions ---------- */
export async function handlePATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id ?? "");
  const action = String(body?.action ?? "");
  const days = Number(body?.days ?? 0);
  /* cancel reason — preset or custom text, stored and shown to the
     customer in their cabinet */
  const reason = action === "cancel" ? String(body?.reason ?? "").trim().slice(0, 500) || null : null;

  const actor = await adminActor();
  const r = await db.reservation.findUnique({ where: { id }, include: { car: true } });
  if (!r) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (action === "confirm") {
    if (r.status !== "PENDING")
      return NextResponse.json({ error: "not_pending" }, { status: 400 });
    try {
      await db.$transaction(async (tx) => {
        const changed=await tx.reservation.updateMany({where:{id,status:"PENDING"},data:{status:"ACTIVE",confirmedAt:new Date()}});
        if(changed.count!==1) throw new Error("reservation_conflict");
        await tx.auditLog.create({data:{actor,action:"reservation.confirm",entityId:id,before:r.status,after:"ACTIVE"}});
        /* award promo points to the code owner — exactly once */
        if (r.promoCodeUsed && !r.promoPointsAwarded) {
          const owner = await tx.user.findUnique({
            where: { promoCode: r.promoCodeUsed },
            select: { id: true },
          });
          if (owner && owner.id !== r.userId) {
            await tx.user.update({
              where: { id: owner.id },
              data: { points: { increment: PROMO_POINTS } },
            });
            await tx.reservation.update({
              where: { id },
              data: { promoPointsAwarded: true },
            });
          }
        }
      });
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error("confirm error", e);
      return NextResponse.json({ error: "confirm_failed" }, { status: 500 });
    }
  }

  if (action === "complete") {
    if (r.status !== "ACTIVE")
      return NextResponse.json({ error: "not_active" }, { status: 400 });
    await db.$transaction([
      db.reservation.update({
        where: { id, status: "ACTIVE" },
        data: { status: "COMPLETED", completedAt: new Date() },
      }),
      db.auditLog.create({data:{actor,action:"reservation.complete",entityId:id,before:r.status,after:"COMPLETED"}}),
    ]);
    return NextResponse.json({ ok: true });
  }

  if (action === "cancel") {
    if (r.status === "COMPLETED" || r.status === "CANCELLED")
      return NextResponse.json({ error: "already_closed" }, { status: 400 });
    try {
      await db.$transaction(async (tx) => {
        const changed=await tx.reservation.updateMany({where:{id,status:r.status},data:{status:"CANCELLED",completedAt:new Date(),cancelReason:reason}});
        if(changed.count!==1) throw new Error("reservation_conflict");
        await tx.auditLog.create({data:{actor,action:"reservation.cancel",entityId:id,before:r.status,after:"CANCELLED"}});
        /* claw back promo points if they were awarded */
        if (r.promoCodeUsed && r.promoPointsAwarded) {
          const owner = await tx.user.findUnique({
            where: { promoCode: r.promoCodeUsed },
            select: { id: true, points: true },
          });
          if (owner) {
            await tx.user.update({
              where: { id: owner.id },
              data: { points: { decrement: Math.min(owner.points, PROMO_POINTS) } },
            });
          }
        }
        /* give the discount code back for its remaining validity */
        if (r.discountCode) {
          const c = await tx.code.findUnique({ where: { code: r.discountCode } });
          if (c && c.status === "USED" && c.usedByReservationId === r.id) {
            await tx.code.update({
              where: { id: c.id },
              data: {
                status: c.expiresAt > new Date() ? "ACTIVE" : "EXPIRED",
                usedAt: null,
                usedByReservationId: null,
              },
            });
          }
        }
      });
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.error("cancel error", e);
      return NextResponse.json({ error: "cancel_failed" }, { status: 500 });
    }
  }

  if (action === "extend") {
    if (r.status !== "ACTIVE")
      return NextResponse.json({ error: "not_active" }, { status: 400 });
    if (!Number.isInteger(days) || days < 1 || days > 90)
      return NextResponse.json({ error: "invalid_days" }, { status: 400 });
    const newReturnAt = addDays(r.returnAt, days);
    const next = await db.reservation.findFirst({
      where: {
        carId: r.carId, status: { in: ["PENDING", "ACTIVE"] }, id: { not: r.id },
        AND: [{ pickupAt: { gte: r.returnAt } }, { pickupAt: { lt: newReturnAt } }],
      },
    });
    if (next) return NextResponse.json({ error: "car_busy" }, { status: 409 });

    const priceAdded = r.car.daily * days;
    const updated = await db.$transaction(async (tx) => {
      const conflict=await tx.reservation.findFirst({where:{carId:r.carId,id:{not:r.id},status:{in:["PENDING","ACTIVE"]},pickupAt:{lt:newReturnAt},returnAt:{gt:r.pickupAt}}});
      if(conflict)throw new Error("reservation_conflict");
      await tx.auditLog.create({data:{actor,action:"reservation.extend",entityId:id,before:r.returnAt.toISOString(),after:newReturnAt.toISOString()}});
      await tx.extension.create({
        data: {
          reservationId: r.id, oldReturnAt: r.returnAt, newReturnAt,
          days, priceAdded, byAdmin: true,
        },
      });
      return tx.reservation.update({
        where: { id, returnAt: r.returnAt, status: "ACTIVE" },
        data: { returnAt: newReturnAt, totalPrice: (r.totalPrice ?? 0) + priceAdded },
      });
    });
    return NextResponse.json({ ok: true, returnAt: updated.returnAt.toISOString(), priceAdded });
  }

  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}




