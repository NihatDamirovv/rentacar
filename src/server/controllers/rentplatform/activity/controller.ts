import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

/* ============================================================
   ADMIN ACTIVITY POLL — powers the notification sounds and the
   live section reloads.

   GET /api/rentplatform/activity?since=<ISO>
   Returns counts of events AFTER the given timestamp:
     • newReservations — reservations created (site/manual/wa)
     • newWheelWins   — winning spins that issued a prize code
     • newUsers       — customers registered
   The admin app keeps its own "last seen" timestamp (localStorage,
   per admin browser) and plays a distinct chime per counter.
   ============================================================ */
export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const url = new URL(req.url);
  const sinceParam = url.searchParams.get("since");
  const since = sinceParam ? new Date(sinceParam) : new Date(0);
  const sinceDate = Number.isNaN(since.getTime()) ? new Date(0) : since;

  const [newReservations, newWheelWins, newUsers] = await Promise.all([
    db.reservation.count({ where: { createdAt: { gt: sinceDate } } }),
    db.spin.count({
      where: {
        won: true,
        codeId: { not: null },
        createdAt: { gt: sinceDate },
      },
    }),
    db.user.count({ where: { createdAt: { gt: sinceDate } } }),
  ]);

  return NextResponse.json({ newReservations, newWheelWins, newUsers });
}


