#!/usr/bin/env node
/* IndexNow: tells Bing, Yandex, Seznam, Naver (and ChatGPT search, which uses Bing)
   that pages changed, so they are re-crawled within hours instead of weeks.
   Usage (after a deploy or after adding cars):
     node scripts/indexnow.mjs                 # submits every URL in the live sitemap
     node scripts/indexnow.mjs /cars/bmw-x5    # submits only the given paths
   The key file public/<KEY>.txt proves ownership of the site. */
const SITE = (process.env.SITE_URL || "https://rentacardost.az").replace(/\/$/, "");
const KEY = "5c3e2f58eaf57cfa43e8b8d92ca3b657";
const host = new URL(SITE).host;

let urls = process.argv.slice(2).map(p => (p.startsWith("http") ? p : SITE + p));
if (!urls.length) {
  const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
  urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
}
urls = urls.filter(u => new URL(u).host === host);
for (let i = 0; i < urls.length; i += 10000) {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
  });
  console.log(`IndexNow: ${urls.slice(i, i + 10000).length} URL -> HTTP ${res.status}`);
  if (res.status >= 400) process.exitCode = 1;
}
