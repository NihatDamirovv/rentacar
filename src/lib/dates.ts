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
