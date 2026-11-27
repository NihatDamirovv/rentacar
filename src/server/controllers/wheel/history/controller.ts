import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

/* My spin history (profile wheel tab) */
export async function handleGET() {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ spins: [] });

  const spins = await db.spin.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json({
    spins: spins.map((s) => ({
      id: s.id,
      prizeLabel: s.prizeLabel,
      won: s.won,
      createdAt: s.createdAt.toISOString(),
    })),
  });
}


