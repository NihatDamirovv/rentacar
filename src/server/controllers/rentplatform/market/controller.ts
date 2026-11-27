import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { isAdmin } from "@/lib/auth";

/* ADMIN MARKET — points-shop item CRUD */
export async function handleGET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();
  const items = await db.marketItem.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ items });
}

function parseItem(body: Record<string, unknown>) {
  const title = String(body.title ?? "").trim();
  const description = String(body.description ?? "").trim() || null;
  const pointsCost = Math.max(1, Math.min(1_000_000, Math.round(Number(body.pointsCost ?? 1))));
  const rewardType = String(body.rewardType) === "FREE_CAR" ? "FREE_CAR" : "DISCOUNT";
  const discountPercent = body.discountPercent == null || body.discountPercent === ""
    ? null : Math.max(1, Math.min(95, Math.round(Number(body.discountPercent))));
  const freeCarSlug = body.freeCarSlug ? String(body.freeCarSlug) : null;
  const freeDays = body.freeDays == null || body.freeDays === ""
    ? null : Math.max(1, Math.min(30, Math.round(Number(body.freeDays))));
  const image = body.image ? String(body.image) : null;
  const active = body.active !== false;
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 999;
  return { title, description, pointsCost, rewardType, discountPercent, freeCarSlug, freeDays, image, active, sortOrder };
}

export async function handlePOST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if(!validRewardInput(body))return NextResponse.json({error:"invalid_reward"},{status:400});
  const data = parseItem(body);
  if (!data.title) return NextResponse.json({ error: "title_required" }, { status: 400 });
  if (data.rewardType === "DISCOUNT" && !data.discountPercent)
    return NextResponse.json({ error: "percent_required" }, { status: 400 });
  if (data.rewardType === "FREE_CAR" && !data.freeCarSlug)
    return NextResponse.json({ error: "car_required" }, { status: 400 });
  const item = await db.marketItem.create({ data });
  return NextResponse.json({ item });
}

export async function handlePATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "id_required" }, { status: 400 });
  const existing = await db.marketItem.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (body?.activeOnly) {
    const item = await db.marketItem.update({
      where: { id }, data: { active: body.active !== false },
    });
    return NextResponse.json({ item });
  }

  const data = parseItem(body);
  if (!data.title) return NextResponse.json({ error: "title_required" }, { status: 400 });
  const item = await db.marketItem.update({ where: { id }, data });
  return NextResponse.json({ item });
}

export async function handleDELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const existing = await db.marketItem.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });
  /* items referenced by issued codes are deactivated, not deleted */
  const used = await db.code.findFirst({ where: { marketItemId: id }, select: { id: true } });
  if (used) await db.marketItem.update({ where: { id }, data: { active: false } });
  else await db.marketItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}






function validRewardInput(b:Record<string,unknown>){
 const entries=Array.isArray(b.prizes)?b.prizes:[b];
 if(entries.length>100)return false;
 for(const row of entries){if(!row||typeof row!=="object")return false;const r=row as Record<string,unknown>;
 for(const k of ["weight","discountPercent","freeDays","pointsCost","sortOrder","periodHours","codeValidHours"]){const v=r[k];if(v!=null&&v!==""&&(!Number.isFinite(Number(v))||Number(v)<0||Number(v)>1000000))return false;}
 if(r.image&&!/^\/(cars\/[a-zA-Z0-9._-]+\.(webp|png|jpe?g)|api\/media\/[a-z0-9]+)$/.test(String(r.image)))return false;
 if(r.color&&!/^#[a-fA-F0-9]{6}$/.test(String(r.color)))return false;
 if(String(r.title||r.label||"").length>180)return false;
 }return true;
}
