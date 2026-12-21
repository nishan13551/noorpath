// Draws the link-preview picture for every surah (public/og/{id}.jpg, 1200×630)
// with Chromium, which shapes Arabic and Bangla properly. Run: node scripts/og-images.mjs [ids…]
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const chapters = JSON.parse(readFileSync(new URL("../data/chapters.json", import.meta.url)));
const source = readFileSync(new URL("../lib/content.ts", import.meta.url), "utf8");
const names = Object.fromEntries([...source.matchAll(/^\s+(\d+): "([^"]+)",$/gm)].map(([, id, name]) => [id, name]));
const digits = (n) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
const ids = process.argv.slice(2).map(Number);
const wanted = ids.length ? chapters.filter((c) => ids.includes(c.id)) : chapters;

const page = (c) => `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri+Quran&family=Hind+Siliguri:wght@500;700&display=block">
<style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;font-family:"Hind Siliguri",sans-serif;color:#fff;
background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 64 64'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='.10' stroke-width='1.2'%3E%3Cpath d='M32 8l7 17 17 7-17 7-7 17-7-17-17-7 17-7z'/%3E%3Cpath d='M14 14h36v36H14z' transform='rotate(45 32 32)'/%3E%3C/g%3E%3C/svg%3E") 0 0/96px 96px,linear-gradient(150deg,#0f4c81,#0b6b74 70%,#0a5a62)}
.frame{position:absolute;inset:28px;border:2px solid rgba(159,224,218,.45);border-radius:28px}
.wrap{position:absolute;inset:0;padding:70px 90px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;justify-content:space-between;align-items:center;font-size:30px;font-weight:700;color:#cfe9f7}
.brand{display:flex;align-items:center;gap:14px}
.dot{width:22px;height:22px;transform:rotate(45deg);background:#7fd1cc;border-radius:4px}
.num{font-size:26px;font-weight:500;color:#9fe0da}
.mid{display:flex;justify-content:space-between;align-items:center;gap:40px}
.ar{font-family:"Amiri Quran",serif;font-size:${c.ar.length > 8 ? 120 : 150}px;line-height:1.6;direction:rtl;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.25)}
.bn{max-width:640px}.bn h1{font-size:${(names[c.id] || c.bn).length > 16 ? 56 : 72}px;line-height:1.25;font-weight:700}
.bn p{font-size:34px;color:#cfe9f7;font-weight:500;margin-top:6px}
.bottom{display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:500;color:#e8f6f5}
.pill{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:10px 26px}
</style></head><body><div class="frame"></div><div class="wrap">
<div class="top"><span class="brand"><span class="dot"></span>নূরপাঠ · Noorpath</span><span class="num">সূরা ${digits(c.id)} · ${digits(c.count)} আয়াত</span></div>
<div class="mid"><div class="bn"><h1>${names[c.id] || c.bn}</h1><p>Surah ${c.en}</p></div><div class="ar">${c.ar}</div></div>
<div class="bottom"><span class="pill">▶ তিলাওয়াত শুনুন · বাংলা অর্থসহ পড়ুন</span><span>surah-nishan.vercel.app</span></div>
</div></body></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of wanted) {
  await tab.setContent(page(c), { waitUntil: "networkidle" });
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: `public/og/${c.id}.jpg`, type: "jpeg", quality: 78 });
  process.stdout.write(`${c.id} `);
}
await browser.close();
console.log("done");
