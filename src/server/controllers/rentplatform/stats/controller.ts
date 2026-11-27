import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { isAdmin } from "@/lib/auth";

/* ============================================================
   ADMIN STATS. Optional query params power the section-tab
   notification badges ("new since last viewed"):
     • sinceResv — ISO timestamp → newResv = PENDING reservations
                   created after it (badge on REZERVLƏR)
     • sinceUsers — ISO timestamp → newUsers = users registered
                   after it (badge on İSTİFADƏÇİLƏR)
   The admin app keeps per-browser "last viewed" stamps in
   localStorage and passes them here; clicking a tab re-stamps,
   which clears that badge.
   ============================================================ */
export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();

  const url = new URL(req.url);
  const parseDate = (v: string | null) => {
    if (!v) return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const sinceResv = parseDate(url.searchParams.get("sinceResv"));
  const sinceUsers = parseDate(url.searchParams.get("sinceUsers"));

  const [
    cars,
    pending,
    active,
    completed,
    cancelled,
    users,
    spins,
    activeCodes,
    newResv,
    newUsers,
  ] = await Promise.all([
    db.car.count({ where: { active: true } }),
    db.reservation.count({ where: { status: "PENDING" } }),
    db.reservation.count({ where: { status: "ACTIVE" } }),
    db.reservation.count({ where: { status: "COMPLETED" } }),
    db.reservation.count({ where: { status: "CANCELLED" } }),
    db.user.count(),
    db.spin.count(),
    db.code.count({ where: { status: "ACTIVE" } }),
    sinceResv
      ? db.reservation.count({
          where: { status: "PENDING", createdAt: { gt: sinceResv } },
        })
      : Promise.resolve(0),
    sinceUsers
      ? db.user.count({ where: { createdAt: { gt: sinceUsers } } })
      : Promise.resolve(0),
  ]);

  return NextResponse.json({
    cars,
    pending,
    active,
    completed,
    cancelled,
    users,
    spins,
    activeCodes,
    newResv,
    newUsers,
  });
}


