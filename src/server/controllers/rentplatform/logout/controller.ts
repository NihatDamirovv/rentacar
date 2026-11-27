import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function handlePOST() {
  await destroySession();
  return NextResponse.json({ ok: true });
}


