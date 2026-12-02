// Real-path audit of the deployed score converter: this is the site's own
// check and asserts the tool's behaviour matches lib/scores.ts — Pearson's
// July 2025 concordance (minimum thresholds, floor PTE 24 = band 4.5) and
// the publishers' own charts. Run: node checks/measure-conversions.mjs <url>
import { chromium } from "playwright";

const BASE = process.argv[2] || process.env.PREVIEW_URL || "http://127.0.0.1:4173/";
const problems = [];
const note = (n, d) => console.log(`MEASURE ${n}: ${d}`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE, { waitUntil: "networkidle" });

async function conv(source, score, target) {
  await page.selectOption("#cv-source", source);
  await page.fill("#cv-score", String(score));
  await page.selectOption("#cv-target", target);
  await page.click("#converter button.primary");
  await page.waitForTimeout(650); // covers the pressed/busy beat (~300 ms)
  const state = await page.getAttribute("#converter", "data-state");
  const out = ((await page.textContent("[data-tool-output]")) || "").trim();
  const m = out.match(/Your equivalent\s*(\d+(?:\.\d+)?)/);
  if (!["success", "error"].includes(state || ""))
    problems.push(`conv ${source} ${score} -> ${target}: data-state=${state}`);
  return { state: state || "?", out, value: m ? Number(m[1]) : NaN };
}

// 1. The displayed concordance excerpt must match the tool row for row.
const rows = await page.$$eval(".concord-table tbody tr", (trs) =>
  trs.map((tr) => Array.from(tr.querySelectorAll("td")).map((td) => (td.textContent || "").trim()))
);
let checked = 0;
for (const tds of rows) {
  const span = tds[1].split(/[\u2013-]/).map((s) => Number(s.trim()));
  const mid = Math.round((span[0] + span[1]) / 2);
  const r = await conv("pte", mid, "ielts");
  if (r.state !== "success" || !r.out.includes(tds[0]))
    problems.push(`row ${tds[0]} (${tds[1]}, tool given ${mid}): "${r.out.slice(0, 80)}"`);
  checked++;
}
note("concord-excerpt", `${checked} rows compared with the tool`);

// 2. Pearson floor: the July 2025 table starts at PTE 24 (band 4.5).
for (const p of [10, 16, 23]) {
  const r = await conv("pte", p, "ielts");
  if (r.state !== "error" || !r.out.includes("24"))
    problems.push(`pte ${p} below floor: state=${r.state} out="${r.out.slice(0, 90)}"`);
}
note("pearson-floor", "pte 10/16/23 refused; the refusal names 24");

// 3. Monotone pte -> ielts over the whole published range.
let prev = -Infinity;
for (let p = 24; p <= 90; p += 2) {
  const r = await conv("pte", p, "ielts");
  if (r.state !== "success") problems.push(`pte ${p} unexpectedly refused`);
  else {
    if (r.value < prev) problems.push(`pte ${p}: ${r.value} breaks monotonicity (prev ${prev})`);
    if (r.value < 4.5 || r.value > 9) problems.push(`pte ${p}: ${r.value} outside 4.5..9`);
    prev = r.value;
  }
}
note("monotone-ielts", "pte 24..90 maps non-decreasing into 4.5..9.0");

// 4. Round trips drift no more than the widest published row (8 points).
for (const p of [26, 34, 42, 50, 58, 66, 74, 82, 88]) {
  const a = await conv("pte", p, "ielts");
  const b = await conv("ielts", a.value, "pte");
  if (Math.abs(b.value - p) > 8) problems.push(`round trip ${p} -> ${a.value} -> ${b.value} drift > 8`);
}
note("round-trip", "band rounding drift stays within the widest row");

// 5. IELTS 4.0 has no published PTE row: refused, never a fabricated value.
{
  const r = await conv("ielts", 4, "pte");
  if (r.state !== "error" || r.out.length < 8) problems.push(`ielts 4.0: state=${r.state} out="${r.out.slice(0, 60)}"`);
}
note("ielts-4-refused", "band 4.0 has no published PTE row");

// 6. ielts -> pte monotone.
prev = -Infinity;
for (let x = 4.5; x <= 9.01; x += 0.5) {
  const r = await conv("ielts", x, "pte");
  if (r.state !== "success") problems.push(`ielts ${x} unexpectedly refused`);
  else {
    if (r.value < prev) problems.push(`ielts ${x}: ${r.value} breaks monotonicity`);
    if (r.value < 24 || r.value > 90) problems.push(`ielts ${x}: ${r.value} outside 24..90`);
    prev = r.value;
  }
}
note("monotone-pte", "ielts 4.5..9.0 maps non-decreasing into 24..90");

// 7. TOEFL monotone on the comparable printed values.
prev = -Infinity;
for (const p of [30, 42, 45, 58, 70, 79, 86]) {
  const r = await conv("pte", p, "toefl");
  if (r.state !== "success") problems.push(`pte ${p} -> toefl refused`);
  else {
    if (r.value < prev) problems.push(`toefl ${p}: ${r.value} breaks monotonicity`);
    if (r.value < 31 || r.value > 120) problems.push(`toefl ${p}: ${r.value} outside 31..120`);
    prev = r.value;
  }
}
note("monotone-toefl", "sample pte scores map non-decreasing into 31..120");

// 8. DET monotone.
prev = -Infinity;
for (const p of [45, 58, 70, 79, 86]) {
  const r = await conv("pte", p, "det");
  if (r.state !== "success") problems.push(`pte ${p} -> det refused`);
  else {
    if (r.value < prev) problems.push(`det ${p}: ${r.value} breaks monotonicity`);
    if (r.value < 10 || r.value > 160) problems.push(`det ${p}: ${r.value} outside 10..160`);
    prev = r.value;
  }
}
note("monotone-det", "sample pte scores map non-decreasing into 10..160");

// 9. Source floors.
{
  const r = await conv("det", 85, "pte");
  if (r.state !== "error" || !r.out.includes("90"))
    problems.push(`det 85 as source: state=${r.state} out="${r.out.slice(0, 90)}"`);
  const r2 = await conv("pte", 16, "det");
  if (r2.state !== "error") problems.push("pte 16 -> det was not refused");
}
note("source-floors", "det refuses below 90; pte refuses below 24 for any target");

// 10. Same-test swap guard (QA D06): target = source never rewrites the selects.
{
  await page.selectOption("#cv-source", "pte");
  await page.fill("#cv-score", "79");
  await page.selectOption("#cv-target", "pte");
  await page.waitForTimeout(400);
  const src = await page.inputValue("#cv-source");
  if (src !== "pte") problems.push(`same-test swap rewrote #cv-source to ${src}`);
}
note("same-test", "target = source keeps the visitor's test and score");

await browser.close();
if (problems.length) {
  console.log("MEASURE-SUMMARY: FAILED");
  for (const p of problems) console.log("  -", p);
  process.exit(1);
}
console.log("MEASURE-SUMMARY: all ok");
