import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { isAdmin } from "@/lib/auth";

/* ============================================================
   ADMIN USERS — list with points / promo code / spin stats, and
   a per-user detail view (?id=): spin history, reward codes,
   own reservations and every reservation that USED their promo
   code (kim tərəfindən istifadə olunub — the full referral trail).
   ============================================================ */
export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();

  if (id) {
    const user = await db.user.findUnique({ where: { id } });
    if (!user) return NextResponse.json({ error: "not_found" }, { status: 404 });

    const [spins, codes, ownReservations, promoUsages] = await Promise.all([
      db.spin.findMany({
        where: { userId: id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.code.findMany({
        where: { userId: id },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.reservation.findMany({
        where: { userId: id },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { car: { select: { name: true } } },
      }),
      db.reservation.findMany({
        where: { promoCodeUsed: user.promoCode },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { car: { select: { name: true } } },
      }),
    ]);

    return NextResponse.json({
      user: {
        id: user.id, name: user.name, surname: user.surname, phone: user.phone,
        promoCode: user.promoCode, points: user.points,
        lastSpinAt: user.lastSpinAt?.toISOString() ?? null,
        createdAt: user.createdAt.toISOString(),
      },
      spins: spins.map((s) => ({
        id: s.id, prizeLabel: s.prizeLabel, won: s.won,
        createdAt: s.createdAt.toISOString(),
      })),
      codes: codes.map((c) => ({
        id: c.id, code: c.code, source: c.source, rewardLabel: c.rewardLabel,
        status: c.status, expiresAt: c.expiresAt.toISOString(),
        usedAt: c.usedAt?.toISOString() ?? null,
        createdAt: c.createdAt.toISOString(),
      })),
      ownReservations: ownReservations.map((r) => ({
        id: r.id, code: r.code, status: r.status, carName: r.car.name,
        pickupAt: r.pickupAt.toISOString(), returnAt: r.returnAt.toISOString(),
        totalPrice: r.totalPrice, createdAt: r.createdAt.toISOString(),
      })),
      promoUsages: promoUsages.map((r) => ({
        id: r.id, code: r.code, status: r.status, carName: r.car.name,
        byName: `${r.name} ${r.surname}`, byPhone: r.phone,
        promoPointsAwarded: r.promoPointsAwarded,
        pickupAt: r.pickupAt.toISOString(),
        createdAt: r.createdAt.toISOString(),
      })),
    });
  }

  const users = await db.user.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } }, { surname: { contains: q } },
            { phone: { contains: q } }, { promoCode: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const spinCounts = await db.spin.groupBy({
    by: ["userId"],
    _count: { _all: true },
  });
  const spinMap = new Map(spinCounts.map((s) => [s.userId, s._count._all]));

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id, name: u.name, surname: u.surname, phone: u.phone,
      promoCode: u.promoCode, points: u.points,
      spins: spinMap.get(u.id) ?? 0,
      lastSpinAt: u.lastSpinAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
    })),
  });
}


