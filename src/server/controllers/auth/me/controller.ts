import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";

export async function handleGET() {
  const user = await getSessionUser();
  return NextResponse.json({ user });
}


