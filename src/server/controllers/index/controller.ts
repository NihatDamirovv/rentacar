import { NextResponse } from "next/server";

export async function handleGET() {
  return NextResponse.json({ ok: true, service: "rentacardost" });
}

