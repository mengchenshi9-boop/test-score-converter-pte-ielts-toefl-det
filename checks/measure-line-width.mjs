// Measures rendered prose width in characters per line at 1440px — the
// owner's reading-width rule (body lines stay within 45–75 characters).
// Small print (<14px), the converter's own slip card and table cells are
// not body prose and are skipped. Serves dist/ itself when SHIPSITE_URL
// is not set, so it runs the same way locally and against the deploy.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".txt": "text/plain",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
};

async function serve(root) {
  const server = createServer(async (req, res) => {
    try {
      const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      const candidates = [];
      if (p.endsWith("/")) candidates.push(join(root, normalize(join(p, "index.html"))));
      else candidates.push(join(root, normalize(p)), join(root, normalize(join(p, "index.html"))));
      for (const file of candidates) {
        try {
          const data = await readFile(file);
          res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
          res.end(data);
          return;
        } catch {}
      }
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return server;
}

const ROUTES = ["/", "/ielts-vs-pte-vs-oet-vs-toefl/", "/privacy/", "/terms/", "/contact/", "/bands/", "/how-conversions-work/", "/duolingo-english-test-ielts-equivalent/", "/toefl-to-ielts-conversion/"];

let server = null;
let base = process.env.SHIPSITE_URL;
if (!base) {
  server = await serve("dist");
  base = `http://127.0.0.1:${server.address().port}`;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let allOk = true;
const lines = [];

for (const route of ROUTES) {
  await page.goto(base + route, { waitUntil: "networkidle" });
  const rows = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll("main p, main li, main dd")) {
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 14) continue; // small print and captions are not body prose
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (text.length < 40) continue;
      if (el.closest(".tool, .slip, .equiv, form")) continue; // the tool card is not running prose
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2);
      if (!rects.length) continue;
      const lineBoxes = new Map();
      for (const r of rects) {
        const key = Math.round(r.top / 6);
        lineBoxes.set(key, (lineBoxes.get(key) || 0) + r.width);
      }
      const maxLine = Math.max(...lineBoxes.values());
      const total = rects.reduce((s, r) => s + r.width, 0);
      const charW = total / text.length;
      if (!charW) continue;
      out.push({
        cls: String(el.className).slice(0, 24) || el.tagName.toLowerCase(),
        chars: Math.round(maxLine / charW),
        text: text.slice(0, 40),
      });
    }
    return out;
  });
  const worst = rows.reduce((a, b) => (!a || b.chars > a.chars ? b : a), null);
  const pass = !worst || worst.chars <= 76;
  if (!pass) allOk = false;
  lines.push(
    `MEASURE ${JSON.stringify({
      name: `line-width ${route}`,
      ok: pass,
      value: worst ? worst.chars : 0,
      unit: "chars/line",
      detail: worst ? `widest: ${worst.cls} "${worst.text}"` : "no body prose measured",
    })}`
  );
}

console.log(lines.join("\n"));
console.log(`LINE_WIDTH ${allOk ? "OK" : "FAIL"}`);
await browser.close();
if (server) server.close();
process.exit(allOk ? 0 : 1);
