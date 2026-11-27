import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

/* ============================================================
   CUSTOMER NOTIFICATIONS (reservation status events).

   GET  — events newer than user.notificationsSeenAt:
          • CANCELLED  (admin cancelled — reason included)
          • ACTIVE     (admin confirmed the booking)
          • COMPLETED  (rental finished)
          Returns { count, events } — count drives the navbar bell
          badge, events drive the top slide-down toast.
   POST — mark all current events as seen (bell click, resv tab
          visit, toast click): notificationsSeenAt = now.

   No updatedAt column is needed: each status transition already
   stamps its own timestamp (confirmedAt / completedAt), which is
   exactly what "event happened at" means here.
   ============================================================ */
export async function handleGET() {
  await ensureSeeded();
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });

  const since = me.notificationsSeenAt ?? me.createdAt;

  const rows = await db.reservation.findMany({
    where: {
      userId: me.id,
      OR: [
        { status: "CANCELLED", completedAt: { gt: since } },
        { status: "ACTIVE", confirmedAt: { gt: since } },
        { status: "COMPLETED", completedAt: { gt: since } },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { car: { select: { name: true } } },
  });

  const events = rows.map((r) => {
    const at =
      r.status === "ACTIVE"
        ? (r.confirmedAt ?? r.createdAt)
        : (r.completedAt ?? r.createdAt);
    return {
      id: r.id,
      type: r.status as "CANCELLED" | "ACTIVE" | "COMPLETED",
      carName: r.car.name,
      code: r.code,
      reason: r.status === "CANCELLED" ? r.cancelReason : null,
      at: at.toISOString(),
    };
  });
  /* newest event first */
  events.sort((a, b) => (a.at < b.at ? 1 : -1));

  return NextResponse.json({ count: events.length, events });
}

export async function handlePOST() {
  const me = await getSessionUser();
  if (!me) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });
  await db.user.update({
    where: { id: me.id },
    data: { notificationsSeenAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}



