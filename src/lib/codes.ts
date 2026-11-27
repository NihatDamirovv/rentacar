import { randomInt } from "crypto";

/* ============================================================
   CODES & DATES — generators for every code kind in the system,
   plus Baku-fixed (UTC+4) date parsing/formatting so pickup and
   return times never drift across server/client timezones.
   ============================================================ */

/* unambiguous alphabet — no 0/O/1/I/l */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function randomChars(n: number): string {
  let out = "";
  for (let i = 0; i < n; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** customer referral / promo code — RD-XXXXXX */
export function newPromoCode(): string {
  return `RD-${randomChars(6)}`;
}

/** reward code (wheel win / market redemption) — RDD-XXXXXXXX */
export function newRewardCode(): string {
  return `RDD-${randomChars(8)}`;
}

/** reservation request code — RZV-XXXXXX */
export function newReservationCode(): string {
  return `RZV-${randomChars(6)}`;
}

/** (fake) uniqueness retry loop for DB unique columns */
export async function retryUnique<T>(fn: () => Promise<T>): Promise<T> {
  for (let i = 0; i < 5; i++) {
    try {
      return await fn();
    } catch (e) {
      const msg = String((e as { message?: string })?.message ?? "");
      if (!msg.includes("Unique constraint")) throw e;
    }
  }
  throw new Error("unique-retry-exhausted");
}

/* ---------- Baku time (UTC+4, no DST) ---------- */

const BAKU_OFFSET_MS = 4 * 3600_000;

/** "2026-09-12" + hour(0-23) → Date pinned to Baku wall time */
export function bakuDate(dateStr: string, hour = 12, minute = 0): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !Number.isInteger(hour) || hour < 0 || hour > 23 || !Number.isInteger(minute) || minute < 0 || minute > 59) return new Date(NaN);
  const [y, m, d] = dateStr.split("-").map(Number);
  const check = new Date(Date.UTC(y, m-1, d));
  if(check.getUTCFullYear() !== y || check.getUTCMonth() !== m-1 || check.getUTCDate() !== d) return new Date(NaN);
  if (!y || !m || !d) return new Date(NaN);
  return new Date(Date.UTC(y, m - 1, d, hour, minute) - BAKU_OFFSET_MS);
}

/** Date → "12.09.2026" in Baku wall time */
export function bakuDateOnly(iso: Date | string): string {
  const t = new Date(iso).getTime() + BAKU_OFFSET_MS;
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/** Date → "12.09.2026 14:00" in Baku wall time */
export function bakuDateTime(iso: Date | string): string {
  const t = new Date(iso).getTime() + BAKU_OFFSET_MS;
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${bakuDateOnly(iso)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export const todayISO = (): string => {
  const t = Date.now() + BAKU_OFFSET_MS;
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

export const addDays = (d: Date, days: number): Date =>
  new Date(d.getTime() + days * 86400_000);

export const addHours = (d: Date, hours: number): Date =>
  new Date(d.getTime() + hours * 3600_000);
