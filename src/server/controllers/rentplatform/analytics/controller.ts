import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { bakuDay } from "@/lib/analytics";

/* ============================================================
   ADMIN ANALYTICS — GET /api/rentplatform/analytics?days=7|30|90
   Visitors = unique visitors per day (the visitor id rotates daily),
   summed over the period. Views = page views.
   ============================================================ */

const RETENTION_DAYS = 400;
const n = (v: unknown) => Number(v ?? 0);

export async function handleGET(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const daysParam = Number(new URL(req.url).searchParams.get("days") || 30);
  const days = [1, 7, 30, 90, 365].includes(daysParam) ? daysParam : 30;

  const now = new Date();
  const today = bakuDay(now);
  const from = bakuDay(new Date(now.getTime() - (days - 1) * 86_400_000));

  // housekeeping: keep about a year of data
  const cutoff = bakuDay(new Date(now.getTime() - RETENTION_DAYS * 86_400_000));
  await db.pageView.deleteMany({ where: { day: { lt: cutoff } } }).catch(() => {});

  const [perDayRaw, topPagesRaw, refRaw, devRaw, langRaw, todayRaw, onlineRows, totalRaw] = await Promise.all([
    db.$queryRaw<Array<{ day: string; views: bigint; visitors: bigint }>>`
      SELECT day, COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors
      FROM PageView WHERE day >= ${from} GROUP BY day ORDER BY day`,
    db.$queryRaw<Array<{ path: string; views: bigint; visitors: bigint }>>`
      SELECT path, COUNT(*) AS views, COUNT(DISTINCT visitor || day) AS visitors
      FROM PageView WHERE day >= ${from} GROUP BY path ORDER BY views DESC LIMIT 15`,
    db.$queryRaw<Array<{ referrer: string; visitors: bigint }>>`
      SELECT referrer, COUNT(DISTINCT visitor || day) AS visitors
      FROM PageView WHERE day >= ${from} AND referrer IS NOT NULL
      GROUP BY referrer ORDER BY visitors DESC LIMIT 10`,
    db.$queryRaw<Array<{ device: string; visitors: bigint }>>`
      SELECT device, COUNT(DISTINCT visitor || day) AS visitors
      FROM PageView WHERE day >= ${from} GROUP BY device ORDER BY visitors DESC`,
    db.$queryRaw<Array<{ lang: string; visitors: bigint }>>`
      SELECT lang, COUNT(DISTINCT visitor || day) AS visitors
      FROM PageView WHERE day >= ${from} GROUP BY lang ORDER BY visitors DESC`,
    db.$queryRaw<Array<{ views: bigint; visitors: bigint }>>`
      SELECT COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors FROM PageView WHERE day = ${today}`,
    db.pageView.findMany({
      where: { createdAt: { gt: new Date(now.getTime() - 5 * 60_000) } },
      distinct: ["visitor"],
      select: { visitor: true },
    }),
    db.$queryRaw<Array<{ first: string | null }>>`SELECT MIN(day) AS first FROM PageView`,
  ]);

  // fill missing days with zeros so the chart has every day
  const map = new Map(perDayRaw.map((r) => [r.day, r]));
  const perDay: Array<{ day: string; views: number; visitors: number }> = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = bakuDay(new Date(now.getTime() - i * 86_400_000));
    const r = map.get(d);
    perDay.push({ day: d, views: n(r?.views), visitors: n(r?.visitors) });
  }

  return NextResponse.json({
    days,
    trackingSince: totalRaw[0]?.first ?? null,
    online: onlineRows.length,
    today: { views: n(todayRaw[0]?.views), visitors: n(todayRaw[0]?.visitors) },
    period: {
      views: perDay.reduce((a, b) => a + b.views, 0),
      visitors: perDay.reduce((a, b) => a + b.visitors, 0),
    },
    perDay,
    topPages: topPagesRaw.map((r) => ({ path: r.path, views: n(r.views), visitors: n(r.visitors) })),
    referrers: refRaw.map((r) => ({ referrer: r.referrer, visitors: n(r.visitors) })),
    devices: devRaw.map((r) => ({ device: r.device, visitors: n(r.visitors) })),
    languages: langRaw.map((r) => ({ lang: r.lang, visitors: n(r.visitors) })),
  });
}
