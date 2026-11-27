import { cookies } from "next/headers";
import { randomBytes, timingSafeEqual, createHash } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { ensureSeeded } from "./seed";

/* ============================================================
   AUTH — httpOnly cookie sessions for customers AND the admin.
   One `rentacardost_sess` cookie; the Session row carries isAdmin.
   Passwords: bcryptjs. Tokens: 32 random bytes, hex.
   ============================================================ */

export const SESSION_COOKIE = "rentacardost_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  name: string;
  surname: string;
  phone: string;
  promoCode: string;
  points: number;
  lastSpinAt: Date | null;
  notificationsSeenAt: Date | null;
  createdAt: Date;
}

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

/** Constant-ish delay to blunt brute-force on the admin gate */
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function newToken(): string {
  return randomBytes(32).toString("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export async function createSession(userId: string, isAdmin: boolean): Promise<string> {
  const token = newToken();
  const expiresAt = new Date(Date.now() + (isAdmin ? 8 * 3600_000 : SESSION_DAYS * 86400_000));
  const previous = (await cookies()).get(SESSION_COOKIE)?.value;
  if(previous) await db.session.deleteMany({where:{token:tokenHash(previous)}});
  await db.session.create({ data: { token: tokenHash(token), userId, isAdmin, expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production" && (process.env.SITE_URL || "").startsWith("https:"),
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session.deleteMany({ where: { token: tokenHash(token) } });
  }
  jar.delete(SESSION_COOKIE);
}

async function getSession(): Promise<{ userId: string; isAdmin: boolean } | null> {
  await ensureSeeded();
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const s = await db.session.findUnique({ where: { token: tokenHash(token) } });
  if (!s || s.expiresAt < new Date()) return null;
  return { userId: s.userId, isAdmin: s.isAdmin };
}

/** Logged-in customer (never the admin row) */
export async function getSessionUser(): Promise<SessionUser | null> {
  const s = await getSession();
  if (!s || s.isAdmin) return null;
  const u = await db.user.findUnique({
    where: { id: s.userId },
    select: {
      id: true, name: true, surname: true, phone: true,
      promoCode: true, points: true, lastSpinAt: true,
      notificationsSeenAt: true, createdAt: true,
    },
  });
  return u ?? null;
}

export async function isAdmin(): Promise<boolean> {
  const s = await getSession();
  return !!s?.isAdmin;
}

/* ---------- validation helpers ---------- */

export function normalizePhone(raw: string): string {
  return raw.replace(/[^\d+]/g, "");
}

export function validPhone(p: string): boolean {
  const digits = p.replace(/\D/g, "");
  return /^\+?[0-9]{7,15}$/.test(p) && digits.length >= 7 && digits.length <= 15;
}

export function validName(n: string): boolean {
  return n.trim().length >= 2 && n.trim().length <= 40;
}

export function validPassword(p: string): boolean {
  return p.length >= 12 && Buffer.byteLength(p, "utf8") <= 72;
}

export async function adminActor(): Promise<string> {
 const s = await getSession();
 if (!s?.isAdmin) throw new Error("forbidden");
 const username = await db.setting.findUnique({where:{key:"admin_username"}});
 return username?.value || s.userId;
}

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
