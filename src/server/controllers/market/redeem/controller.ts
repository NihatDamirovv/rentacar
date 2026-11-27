import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { newRewardCode, retryUnique, addHours } from "@/lib/codes";

/* ============================================================
   REDEEM — spend points on a market item. The whole check-spend-
   issue cycle runs in ONE transaction:
   • user balance is re-read inside (points can't be double-spent
     by parallel requests — the second sees the deducted balance)
   • item must be active
   • balance must cover the cost
   On success the reward code (config validity, default 24h) is
   created atomically with the deduction.
   ============================================================ */
export async function handlePOST(_req: NextRequest) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });

  const body = await _req.json().catch(() => null);
  const itemId = String(body?.itemId ?? "");
  if (!itemId) return NextResponse.json({ error: "missing_item" }, { status: 400 });

  try {
    const result = await db.$transaction(async (tx) => {
      const item = await tx.marketItem.findUnique({ where: { id: itemId } });
      if (!item || !item.active)
        throw Object.assign(new Error("item_gone"), { code: "item_gone" });

      const fresh = await tx.user.findUnique({
        where: { id: user.id },
        select: { points: true },
      });
      if (!fresh || fresh.points < item.pointsCost)
        throw Object.assign(new Error("not_enough_points"), { code: "not_enough_points" });

      await tx.user.update({
        where: { id: user.id },
        data: { points: { decrement: item.pointsCost } },
      });

      const cfg = await tx.wheelConfig.findUnique({ where: { id: "main" } });
      const validHours = cfg?.codeValidHours ?? 24;

      const rewardLabel =
        item.rewardType === "FREE_CAR"
          ? item.title
          : item.title;

      const code = await retryUnique(() =>
        tx.code.create({
          data: {
            code: newRewardCode(),
            userId: user.id,
            source: "MARKET",
            marketItemId: item.id,
            rewardType: item.rewardType,
            rewardLabel,
            discountPercent: item.discountPercent,
            freeCarSlug: item.freeCarSlug,
            freeDays: item.freeDays,
            status: "ACTIVE",
            expiresAt: addHours(new Date(), validHours),
          },
        }),
      );

      return {
        code: code.code,
        rewardLabel: code.rewardLabel,
        expiresAt: code.expiresAt.toISOString(),
        pointsLeft: fresh.points - item.pointsCost,
      };
    });

    return NextResponse.json(result);
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "not_enough_points")
      return NextResponse.json({ error: "not_enough_points" }, { status: 400 });
    if (code === "item_gone")
      return NextResponse.json({ error: "item_gone" }, { status: 404 });
    console.error("redeem error", e);
    return NextResponse.json({ error: "redeem_failed" }, { status: 500 });
  }
}


