import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";
import { newRewardCode, retryUnique, addHours } from "@/lib/codes";
import { randomInt } from "crypto";
import { decideSpin, WheelError } from "@/lib/wheel-math";

/* ============================================================
   SPIN — the whole outcome is decided HERE, server-side, inside
   one transaction. The client only animates to the returned
   segment index; it cannot influence the prize. Guards:
   • logged-in users only
   • wheel must be enabled
   • eligibility re-checked INSIDE the transaction (lastSpinAt +
     the current period) so double-clicks / parallel requests can
     never earn two prizes — the second one sees the fresh
     lastSpinAt and aborts.
   Winning creates the reward Code (validity from config) inside
   the same transaction.
   ============================================================ */
export async function handlePOST(_req: NextRequest) {
  await ensureSeeded();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "not_logged_in" }, { status: 401 });

  try {
    const result = await db.$transaction(async (tx) => {
      const cfg = await tx.wheelConfig.findUnique({ where: { id: "main" } });
      if (!cfg || !cfg.enabled)
        throw Object.assign(new Error("wheel_disabled"), { code: "wheel_disabled" });

      const fresh = await tx.user.findUnique({
        where: { id: user.id },
        select: { lastSpinAt: true },
      });
      if (fresh?.lastSpinAt) {
        const next = fresh.lastSpinAt.getTime() + cfg.periodHours * 3600_000;
        if (next > Date.now())
          throw Object.assign(new Error("too_soon"), { code: "too_soon" });
      }

      const prizes = await tx.wheelPrize.findMany({
        where: { active: true, archived: false, configId: "main" },
        orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      });
      if (prizes.length === 0)
        throw Object.assign(new Error("no_prizes"), { code: "no_prizes" });

      if(!fresh)throw Object.assign(new Error("not_logged_in"),{code:"not_logged_in"});
      const rule=await tx.wheelUserRule.findUnique({where:{userId:user.id}});
      const decision=decideSpin(prizes,rule,randomInt);
      const {picked,index}=decision;
      const now = new Date();
      const locked=await tx.user.updateMany({
        where: { id: user.id, lastSpinAt: fresh.lastSpinAt },
        data: { lastSpinAt: now },
      });
      if(locked.count!==1)throw Object.assign(new Error("too_soon"),{code:"too_soon"});
      if(rule?.enabled)await tx.wheelUserRule.update({where:{userId:user.id},data:{updatedAt:new Date(Math.max(Date.now(),+rule.updatedAt+1)),progress:decision.progress!,awards:{increment:decision.guaranteed?1:0}}});

      let codeId: string | null = null;
      let codeValue: string | null = null;
      let expiresAt: string | null = null;

      if (!picked.isEmpty) {
        const c = await retryUnique(() =>
          tx.code.create({
            data: {
              code: newRewardCode(),
              userId: user.id,
              source: "WHEEL",
              prizeId: picked.id,
              rewardType: picked.discountPercent
                ? "DISCOUNT"
                : "FREE_CAR",
              rewardLabel: picked.label,
              discountPercent: picked.discountPercent,
              freeCarSlug: picked.freeCarSlug,
              freeDays: picked.freeDays,
              status: "ACTIVE",
              expiresAt: addHours(now, cfg.codeValidHours),
            },
          }),
        );
        codeId = c.id;
        codeValue = c.code;
        expiresAt = c.expiresAt.toISOString();
      }

      const spin = await tx.spin.create({
        data: {
          userId: user.id,
          prizeId: picked.id,
          prizeLabel: picked.label,
          decisionSource: decision.source,
          ruleInterval: rule?.enabled ? rule.everyN : null,
          won: !picked.isEmpty,
          codeId,
        },
      });

      await tx.auditLog.create({data:{actor:user.id,action:"wheel.spin",entityId:spin.id,after:JSON.stringify({prizeId:picked.id,source:decision.source,progress:decision.progress,codeId})}});
      return {
        prizes: prizes.map(p=>({id:p.id,label:p.label,isEmpty:p.isEmpty,color:p.color,image:p.image})),
        index,
        prizeId: picked.id,
        label: picked.label,
        won: !picked.isEmpty,
        code: codeValue,
        expiresAt,
      };
    });

    return NextResponse.json(result);
  } catch (e) {
    if(e instanceof WheelError)return NextResponse.json({error:"wheel_configuration_invalid"},{status:409});
    const code = (e as { code?: string })?.code;
    if(code==="P2034")return NextResponse.json({error:"too_soon"},{status:429});
    if (code === "too_soon") return NextResponse.json({ error: "too_soon" }, { status: 429 });
    if (code === "wheel_disabled") return NextResponse.json({ error: "wheel_disabled" }, { status: 403 });
    console.error("spin error", e);
    return NextResponse.json({ error: "spin_failed" }, { status: 500 });
  }
}


