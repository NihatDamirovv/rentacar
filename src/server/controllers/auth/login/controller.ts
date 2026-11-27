import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { createSession, normalizePhone, verifyPassword, sleep, hashPassword } from "@/lib/auth";

import { loginGate,loginResult } from "@/lib/security";

export async function handlePOST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);
  const phone = normalizePhone(String(body?.phone ?? ""));
  const password = String(body?.password ?? "");

  if (phone.length>20 || Buffer.byteLength(password)>72) return NextResponse.json({error:"bad_credentials"},{status:401});
  if (!await loginGate("customer:"+phone)) return NextResponse.json({error:"temporarily_locked"},{status:429});
  if (!phone || !password) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const user = await db.user.findUnique({ where: { phone } });
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  await loginResult("customer:"+phone,!!ok);
  if (!ok || !user) {
    await sleep(600);
    return NextResponse.json({ error: "bad_credentials" }, { status: 401 });
  }

  if(Number(user.passwordHash.split("$")[2])<12) await db.user.update({where:{id:user.id},data:{passwordHash:await hashPassword(password)}});
  await createSession(user.id, false);
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      surname: user.surname,
      phone: user.phone,
      promoCode: user.promoCode,
      points: user.points,
      lastSpinAt: user.lastSpinAt,
      createdAt: user.createdAt,
    },
  });
}


