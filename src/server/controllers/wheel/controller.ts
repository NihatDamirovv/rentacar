import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

/* Public wheel state — config + active prize segments (labels only,
   NEVER probabilities) + the caller's eligibility window. The
   next-spin timestamp is derived live from lastSpinAt + the CURRENT
   period, so admin period changes apply to everyone instantly. */
export async function handleGET() {
  await ensureSeeded();
  const cfg = await db.wheelConfig.findUnique({ where: { id: "main" } });
  if (!cfg) return NextResponse.json({ enabled: false });

  const prizes = await db.wheelPrize.findMany({
    where: { active: true, archived: false, configId: "main" },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { id: true, label: true, isEmpty: true, color: true, image: true },
  });

  const user = await getSessionUser();
  let nextSpinAt: string | null = null;
  let canSpin = false;
  if (user?.lastSpinAt) {
    const next = new Date(
      user.lastSpinAt.getTime() + cfg.periodHours * 3600_000,
    );
    nextSpinAt = next.toISOString();
    canSpin = cfg.enabled && next.getTime() <= Date.now();
  } else {
    canSpin = cfg.enabled && !!user;
  }

  return NextResponse.json({
    enabled: cfg.enabled,
    periodHours: cfg.periodHours,
    prizes,
    loggedIn: !!user,
    nextSpinAt,
    canSpin,
  });
}


