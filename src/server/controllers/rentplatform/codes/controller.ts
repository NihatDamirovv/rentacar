import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { isAdmin } from "@/lib/auth";

/* ============================================================
   ADMIN CODES — the single ledger for every reward code (wheel
   wins AND market redemptions).
   GET ?tab=active|used|expired  — filtered list
   GET ?verify=CODE               — the "KODU YOXLA" check: full
                                    record incl. owner, source,
                                    reward, remaining validity
   Active codes whose time has passed are flipped to EXPIRED
   lazily on every list/verify so nothing is ever lost.
   ============================================================ */
export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();

  const url = new URL(req.url);
  const verify = url.searchParams.get("verify");

  /* lazy expiry sweep */
  await db.code.updateMany({
    where: { status: "ACTIVE", expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED" },
  });

  if (verify) {
    const code = verify.trim().toUpperCase();
    const c = await db.code.findUnique({
      where: { code },
      include: { user: { select: { name: true, surname: true, phone: true } } },
    });
    if (!c) return NextResponse.json({ found: false });
    return NextResponse.json({
      found: true,
      code: {
        code: c.code,
        owner: `${c.user.name} ${c.user.surname}`,
        ownerPhone: c.user.phone,
        source: c.source,
        rewardLabel: c.rewardLabel,
        rewardType: c.rewardType,
        discountPercent: c.discountPercent,
        freeCarSlug: c.freeCarSlug,
        freeDays: c.freeDays,
        status: c.status,
        expiresAt: c.expiresAt.toISOString(),
        usedAt: c.usedAt?.toISOString() ?? null,
        usedByReservationId: c.usedByReservationId,
        createdAt: c.createdAt.toISOString(),
      },
    });
  }

  const tab = url.searchParams.get("tab") ?? "active";
  const status =
    tab === "used" ? "USED" : tab === "expired" ? "EXPIRED" : "ACTIVE";

  const list = await db.code.findMany({
    where: { status },
    orderBy: status === "ACTIVE" ? { expiresAt: "asc" } : { createdAt: "desc" },
    take: 300,
    include: { user: { select: { name: true, surname: true, phone: true } } },
  });

  return NextResponse.json({
    codes: list.map((c) => ({
      id: c.id, code: c.code,
      owner: `${c.user.name} ${c.user.surname}`,
      ownerPhone: c.user.phone,
      source: c.source, rewardLabel: c.rewardLabel,
      status: c.status,
      expiresAt: c.expiresAt.toISOString(),
      usedAt: c.usedAt?.toISOString() ?? null,
      usedByReservationId: c.usedByReservationId,
      createdAt: c.createdAt.toISOString(),
    })),
  });
}


