import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

/* My reward codes — lazily flips ACTIVE → EXPIRED for any code past
   its expiresAt, then returns active + used + expired history. */
export async function handleGET() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });

  await db.code.updateMany({
    where: { userId: user.id, status: "ACTIVE", expiresAt: { lt: new Date() } },
    data: { status: "EXPIRED" },
  });

  const codes = await db.code.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    codes: codes.map((c) => ({
      id: c.id,
      code: c.code,
      source: c.source,
      rewardLabel: c.rewardLabel,
      rewardType: c.rewardType,
      discountPercent: c.discountPercent,
      freeCarSlug: c.freeCarSlug,
      freeDays: c.freeDays,
      status: c.status,
      expiresAt: c.expiresAt.toISOString(),
      usedAt: c.usedAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    })),
  });
}


