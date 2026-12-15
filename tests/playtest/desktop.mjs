// Desktop playtest persona: 1440x900, keyboard+mouse, real UI only.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright-core";

const root = existsSync("out/web/index.html") ? "out/web" : ".";
const port = 8161, out = "out/playtest/desktop";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".txt": "text/plain", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".wasm": "application/wasm", ".ts": "text/plain" };
const loader = await readFile(join(root, "index.html"), "utf8");
const cre = /<script type="application\/json" id="starhermit-config">([^<]+)<\/script>/;
const config = JSON.parse(loader.match(cre)[1]);
const engineScript = loader.match(/<script type="module" src="([^"]+)"/)[1];
const diag = loader.replace(cre, `<script type="module">import { start } from ${JSON.stringify(engineScript)};await start({...${JSON.stringify(config)},package:new URL("./",location.href),canvas:document.querySelector("canvas"),runtime:{dev:true}});</script>`);
const server = createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/_qa") { res.writeHead(200, { "content-type": "text/html" }); return res.end(diag); }
    if (p === "/") p = "/index.html";
    const n = normalize(p).replace(/^([/\\])+/, "");
    if (n.startsWith("tests/") || n.split("/").some((s) => s.startsWith("."))) { res.writeHead(404); return res.end(); }
    const d = await readFile(join(root, n));
    res.writeHead(200, { "content-type": MIME[extname(n)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(d);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required", ...(process.env.CHROME_EXTRA_ARGS ? JSON.parse(process.env.CHROME_EXTRA_ARGS) : [])] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US" });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror " + e.message));
page.on("console", (m) => { if (m.type() === "error" && !/adapter|GL Driver/.test(m.text())) errs.push("console " + m.text().slice(0, 200)); });
let n = 0;
const shot = async (tag = "") => { n++; for (let k = 0; k < 3; k++) { try { await page.screenshot({ path: `${out}/${String(n).padStart(2, "0")}.png`, timeout: 40000 }); break; } catch { console.log("shot retry"); } } console.log("shot", n, tag); };
const buttons = async () => page.evaluate(() => [...document.querySelectorAll("[role=button],button")].map((e) => (e.getAttribute("aria-label") || e.innerText || "").trim()).filter(Boolean));
const log = async (t) => console.log(t, JSON.stringify((await buttons()).slice(0, 60)));
const click = async (re, t = 4000) => {
  const loc = page.getByRole("button", { name: re }).first();
  try { await loc.click({ timeout: t }); await page.waitForTimeout(500); console.log("click", re); return true; }
  catch { console.log("miss", re); return false; }
};
setTimeout(() => { console.log("watchdog"); process.exit(0); }, 500000).unref();
const wait = (ms) => page.waitForTimeout(ms);

try {
  await page.goto(`http://127.0.0.1:${port}/?webgl2=1`, { waitUntil: "load", timeout: 90000 });
  await wait(15000); await shot("boot"); await log("boot");
  console.log("TEXT", (await page.evaluate(() => document.body.innerText)).slice(0, 700));
  await page.mouse.click(921, 770); await wait(2500); await shot("welcome");
  await log("main");
  await click(/^Contracts & rumours$/); await shot("contracts"); await log("contracts");
  await click(/Wood You Kindly/); await click(/Accept/); await shot("accepted");
  await page.mouse.click(921, 770); await wait(1500);
  await click(/mossjaw/i); await click(/^Sail here$/); await shot("sail");
  for (let i = 0; i < 6; i++) { await wait(6000); await shot("sailing " + i); }
  await log("sailing");
  await click(/^Aboard ship$/); await wait(3000); await shot("aboard"); await log("aboard");
  await page.keyboard.press("c"); await wait(1500); await shot("crew-orders"); await log("crew");
  await page.keyboard.press("Escape");
  await click(/^Longboat$/); await wait(1500); await shot("longboat"); await log("longboat");
  await page.keyboard.press("h"); await page.keyboard.down("w"); await wait(4000); await page.keyboard.up("w"); await shot("helm");
  await click(/^Sea chart$/); await shot("chart"); await log("chart");
} catch (e) { console.log("ERR", e.message); await shot("error"); }
console.log("ERRORS", errs.slice(0, 15));
await browser.close(); server.close();
