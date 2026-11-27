import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  createSession,
  hashPassword,
  normalizePhone,
  validName,
  validPhone,
  validPassword,
} from "@/lib/auth";
import { newPromoCode, retryUnique } from "@/lib/codes";

export async function handlePOST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const surname = String(body?.surname ?? "").trim();
  const phone = normalizePhone(String(body?.phone ?? ""));
  const password = String(body?.password ?? "");

  if (!validName(name) || !validName(surname))
    return NextResponse.json({ error: "invalid_name" }, { status: 400 });
  if (!validPhone(phone))
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  if (!validPassword(password))
    return NextResponse.json({ error: "invalid_password" }, { status: 400 });

  const exists = await db.user.findUnique({ where: { phone } });
  if (exists)
    return NextResponse.json({ error: "phone_taken" }, { status: 409 });

  const passwordHash = await hashPassword(password);

  const user = await retryUnique(() =>
    db.user.create({
      data: {
        name,
        surname,
        phone,
        passwordHash,
        promoCode: newPromoCode(),
        points: 0,
      },
      select: {
        id: true, name: true, surname: true, phone: true,
        promoCode: true, points: true, lastSpinAt: true, createdAt: true,
      },
    }),
  );

  await createSession(user.id, false);
  return NextResponse.json({ user });
}


