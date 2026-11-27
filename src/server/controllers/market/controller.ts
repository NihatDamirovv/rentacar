import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

/* Public market catalog (labels + costs, no internals). If the caller
   is logged in, their points balance rides along so the UI can
   enable/disable redeem buttons. */
export async function handleGET() {
  await ensureSeeded();
  const items = await db.marketItem.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true, title: true, description: true, pointsCost: true,
      rewardType: true, discountPercent: true, freeCarSlug: true,
      freeDays: true, image: true,
    },
  });
  const user = await getSessionUser();
  return NextResponse.json({ items, points: user?.points ?? 0, loggedIn: !!user });
}


