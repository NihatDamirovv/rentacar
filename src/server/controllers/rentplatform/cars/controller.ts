import { validCarInput } from '@/server/cars/validation';
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { isAdmin, adminActor } from "@/lib/auth";

/* ============================================================
   ADMIN CARS — list / create / update / delete.
   Fields mirror exactly what the site cards render:
   name, make/model, category + tags (EKONOM/SUV/LUX/...),
   daily/weekly/monthly prices, seats/doors/gearbox/AC,
   status (available | rented), images (paths or /api/media URLs).
   ============================================================ */

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || `car-${Date.now()}`
  );
}

const CATS = ["SUV", "SEDAN", "LUX", "OFFROAD", "COUPE", "ECONOM"];

function parseCarBody(body: Record<string, unknown>) {
  const name = String(body.name ?? "").trim();
  const make = String(body.make ?? "").trim();
  const model = String(body.model ?? "").trim();
  const category = CATS.includes(String(body.category)) ? String(body.category) : "SUV";
  const tags = Array.isArray(body.tags)
    ? (body.tags as unknown[]).map(String).filter((t) => CATS.includes(t))
    : [];
  if (!tags.includes(category)) tags.unshift(category);

  const daily = Number(body.daily ?? 0);
  const weekly = body.weekly == null || body.weekly === "" ? null : Number(body.weekly);
  const monthly = body.monthly == null || body.monthly === "" ? null : Number(body.monthly);
  const seats = Number(body.seats ?? 5);
  const doors = Number(body.doors ?? 4);
  const transmission = String(body.transmission ?? "AUTOMATIC").trim();
  const ac = body.ac !== false;
  const status = String(body.status) === "rented" ? "rented" : "available";
  const images = Array.isArray(body.images) ? (body.images as unknown[]).map(String).filter(Boolean) : [];
  const active = body.active !== false;
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 1000;

  return {
    name, make: make || name.split(" ")[0] || "—", model: model || name,
    category, tags: JSON.stringify([...new Set(tags)]),
    daily: Math.max(0, Math.round(daily)),
    weekly: weekly == null ? null : Math.max(0, Math.round(weekly)),
    monthly: monthly == null ? null : Math.max(0, Math.round(monthly)),
    seats: Math.max(1, Math.min(20, Math.round(seats))),
    doors: Math.max(1, Math.min(8, Math.round(doors))),
    transmission, ac, status,
    images: JSON.stringify(images.slice(0, 12)), active, sortOrder,
  };
}

export async function handleGET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  await ensureSeeded();
  const cars = await db.car.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({
    cars: cars.map((c) => ({
      ...c,
      tags: JSON.parse(c.tags),
      images: JSON.parse(c.images),
    })),
  });
}

export async function handlePOST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if(!validCarInput(body)) return NextResponse.json({error:"invalid_car"},{status:400});
  const data = parseCarBody(body);
  if (!data.name) return NextResponse.json({ error: "name_required" }, { status: 400 });
  if (data.daily <= 0) return NextResponse.json({ error: "price_required" }, { status: 400 });

  const baseSlug = slugify(data.name);
  let slug = baseSlug;
  for (let i = 2; (await db.car.findUnique({ where: { slug } })); i++) {
    slug = `${baseSlug}-${i}`;
  }

  const actor=await adminActor();
  const car = await db.$transaction(async tx=>{
    const created=await tx.car.create({data:{...data,slug}});
    await tx.auditLog.create({data:{actor,action:"car.created.manual",entityId:created.id,after:created.status}});
    return created;
  });
  return NextResponse.json({ car: { ...car, tags: JSON.parse(car.tags), images: JSON.parse(car.images) } });
}

export async function handlePATCH(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "id_required" }, { status: 400 });
  const existing = await db.car.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const actor = await adminActor();
  /* status-only quick patch (the "BOŞDA / MÜŞTƏRİDƏ" toggle) */
  if (body?.statusOnly) {
    if(!["available","rented"].includes(body.status))return NextResponse.json({error:"invalid_status"},{status:400});
    const status = String(body.status) === "rented" ? "rented" : "available";
    const car = await updateAudited(id, { status }, actor);
    return NextResponse.json({ car: { ...car, tags: JSON.parse(car.tags), images: JSON.parse(car.images) } });
  }

  if(!validCarInput(body)) return NextResponse.json({error:"invalid_car"},{status:400});
  const data = {...parseCarBody(body),status:body.status===undefined?existing.status:String(body.status)};
  if (!data.name) return NextResponse.json({ error: "name_required" }, { status: 400 });
  const car = await updateAudited(id, data, actor);
  return NextResponse.json({ car: { ...car, tags: JSON.parse(car.tags), images: JSON.parse(car.images) } });
}

export async function handleDELETE(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const url = new URL(req.url);
  const id = url.searchParams.get("id") ?? "";
  const existing = await db.car.findUnique({
    where: { id },
    include: { reservations: { select: { id: true }, take: 1 } },
  });
  if (!existing) return NextResponse.json({ error: "not_found" }, { status: 404 });

  /* cars referenced by reservations are kept in history — just hide them */
  if (existing.reservations.length > 0) {
    await db.car.update({ where: { id }, data: { active: false } });
    return NextResponse.json({ ok: true, hidden: true });
  }
  await db.car.delete({ where: { id } });
  return NextResponse.json({ ok: true, hidden: false });
}

async function updateAudited(id: string, data: Parameters<typeof db.car.update>[0]["data"], actor: string) {
 return db.$transaction(async tx => {
  const previous = await tx.car.findUniqueOrThrow({where:{id}});
  const car = await tx.car.update({where:{id},data});
  if(previous.status !== car.status) await tx.auditLog.create({data:{actor,action:"car.status.manual",entityId:id,before:previous.status,after:car.status}});
  return car;
 });
}





