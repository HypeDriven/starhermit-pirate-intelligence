import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const root = ".", port = 8151, dir = "out/playtest/phone";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wasm": "application/wasm", ".ts": "text/plain", ".ttf": "font/ttf", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/") p = "/index.html";
    const norm = normalize(p).replace(/^([/\\])+/, "");
    if (norm.split("/").some((s) => s.startsWith("."))) { res.writeHead(404); return res.end(); }
    const data = await readFile(join(root, norm));
    res.writeHead(200, { "content-type": MIME[extname(norm)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(data);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", ...(process.env.CHROME_EXTRA_ARGS ? JSON.parse(process.env.CHROME_EXTRA_ARGS) : [])] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-US" });
const page = await ctx.newPage();
const log = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.push(`${m.type()}: ${m.text()}`); });
page.on("pageerror", (e) => log.push("pageerror: " + e.message));
let n = 0;
const cdp = await ctx.newCDPSession(page);
const shot = async () => { const r = await cdp.send("Page.captureScreenshot", { format: "png" }); await writeFile(`${dir}/${String(n++).padStart(2, "0")}.png`, Buffer.from(r.data, "base64")); };
const buttons = async () => page.evaluate(() => [...document.querySelectorAll("button,[role=button],input,select,a")].filter((e) => e.offsetParent !== null || e.getClientRects().length).map((e) => (e.innerText || e.value || e.getAttribute("aria-label") || e.id || "").trim().replace(/\s+/g, " ").slice(0, 40)));
const tap = async (name, opt = {}) => {
  const src = name instanceof RegExp ? name.source : "^" + String(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
  const r = await page.evaluate((src) => {
    const re = new RegExp(src, "i");
    const els = [...document.querySelectorAll("button,[role=button],a,input,select,label,div,span")].filter((e) => {
      const t = (e.innerText || e.value || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ");
      return re.test(t) && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
    });
    els.sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height);
    const e = els[0]; if (!e) return null;
    e.scrollIntoView({ block: "center" });
    const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }, src);
  if (!r) { console.log("cannot tap", name); return false; }
  await page.touchscreen.tap(r.x, r.y); console.log("tap", name); await page.waitForTimeout(opt.wait ?? 1200); return true;
};
await page.goto(`http://127.0.0.1:${port}/?webgl2=1`, { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(12000);
const txt = async (label, max = 900) => { const t = await page.evaluate(() => document.body.innerText); console.log(`--- ${label}\n${t.replace(/\n+/g, " | ").slice(0, max)}`); };
const step = async (name, label, opt) => { const ok = await tap(name, opt); await shot(); await txt(label || String(name)); return ok; };
const back = async () => { await tap("Back to the sea", { wait: 800 }); };
const wait = async (sec, every = 10) => { for (let t = 0; t < sec; t += every) { await page.waitForTimeout(every * 1000); await shot(); } await txt("status", 500); };
await shot();
await back();
await step("Course", "course"); await step("Sail to Saltwick", "sail saltwick", { wait: 2500 }); await back();
await wait(60);
await step("Trade", "trade at saltwick", { wait: 1500 });
await step(/^Buy 5 spice/); await step(/^Sell 5 spice/); await back();
await step("More", "more", { wait: 1500 }); await back();
await step("Orders", "orders", { wait: 1500 });
await step("Open contracts", "contracts").catch(() => {}); await back();
await step("Course", "course2"); await step("Sail to Mossjaw Cay", "sail mossjaw", { wait: 2500 }); await back();
await wait(90);
await step("Longboat", "longboat", { wait: 1500 });
await step(/gather timber|Launch|Send/i, "launch"); await back();
await wait(60);
await step("Crew", "crew", { wait: 1500 }); await back();
await step("Weather deck", "weather", { wait: 1500 }); await back();
await step("Course", "course3"); await step("Sail to Rattlebone Isle", "sail rattle", { wait: 2500 }); await back();
await wait(120);
await txt("final", 2500);
console.log("LOG", log.slice(0, 20).join("\n"));
await writeFile(`${dir}/log.txt`, log.join("\n"));
await browser.close(); server.close();
