// Independent recomputation of the converter's answers on the deployed site.
// The tool must agree with the concordance rows the page itself displays,
// stay monotone across each published table, snap IELTS to half bands, and
// round-trip through the snapped band within one band's width. Scores the
// publishers' tables do not cover must be refused honestly, never invented:
// Pearson's July 2025 concordance starts at PTE 24 (band 4.5), and
// Duolingo's chart, which covers DET 10–160, has per-score rows only down to
// DET 60 (IELTS 4.0) — 10–55 is its one "below IELTS 4" bucket — so a
// below-floor input answers with the refusal, and this script counts a
// refusal as a refusal, not as a number.
// verify_live runs this with SHIPSITE_URL set to the deployed origin.
import { chromium } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/+$/, "");
let failed = 0;
const line = (name, good, value, unit, detail) => {
  if (!good) failed++;
  console.log("MEASURE " + JSON.stringify({ name, ok: !!good, value, unit, detail }));
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(BASE + "/", { waitUntil: "networkidle" });

// Run one conversion and read the settled state. ok=false = the tool refused
// (below the published table), out = the message it showed.
async function conv(source, score, target) {
  await page.selectOption('#converter select[data-tool-input="source-test"]', source);
  await page.fill('#converter input[data-tool-input="score"]', String(score));
  await page.selectOption('#converter select[data-tool-input="target-test"]', target);
  await page.click("#converter button.primary");
  await page.waitForFunction(
    () => ["success", "error"].includes(document.querySelector("#converter")?.getAttribute("data-state") || ""),
    null,
    { timeout: 10000 },
  );
  return page.evaluate(() => {
    const state = document.querySelector("#converter").getAttribute("data-state");
    const out = (document.querySelector("[data-tool-output]")?.textContent || "").replace(/\s+/g, " ").trim();
    const num = state === "success" ? parseFloat((out.match(/-?\d+(?:\.\d+)?/) || ["NaN"])[0]) : null;
    return { ok: state === "success", value: num, out };
  });
}

// 1. The tool agrees with the Pearson rows the page itself displays.
const rows = await page.evaluate(() =>
  [...document.querySelectorAll(".concord-table tbody tr")].map((tr) => {
    const tds = [...tr.querySelectorAll("td")];
    return {
      band: parseFloat(tds[0].textContent),
      span: tds[1].textContent.trim().split(/[–-]/).map((n) => parseInt(n, 10)),
    };
  }),
);
line("excerpt rows readable on the page", rows.length >= 4, rows.length, "rows", "the displayed Pearson excerpt");
for (const r of rows) {
  const mid = Math.round((r.span[0] + r.span[1]) / 2);
  const got = await conv("pte", mid, "ielts");
  line(`tool agrees with displayed row ${r.span[0]}-${r.span[1]}`, got.ok && got.value === r.band, got.value, "IELTS", `row band ${r.band}`);
}

// 2. Honest refusal below Pearson's July 2025 table (PTE 24), then monotone
//    across it.
for (const p of [12, 18, 23]) {
  const r = await conv("pte", p, "ielts");
  line(`pte ${p} refused below the table (floor 24)`, !r.ok && r.out.includes("24"), r.ok ? r.value : "refused", "", r.out.slice(0, 60));
}
let prev = -1;
let mono = true;
let snapOk = true;
let inRange = true;
for (let p = 24; p <= 90; p += 2) {
  const g = await conv("pte", p, "ielts");
  if (!g.ok || g.value === null) {
    mono = false;
    inRange = false;
    continue;
  }
  if (g.value < prev) mono = false;
  if (Math.abs(g.value * 2 - Math.round(g.value * 2)) > 1e-9) snapOk = false;
  if (g.value < 0 || g.value > 9) inRange = false;
  prev = g.value;
}
line("pte to ielts monotone over 24..90", mono, prev, "IELTS", "the table's covered range, inputs every 2 points");
line("ielts results snap to half bands", snapOk, 0.5, "band", "every result a multiple of 0.5");
line("ielts results within 0..9", inRange, 9, "band", "");

// 3. Round trip through the snapped band drifts at most one band's width —
//    the return leg reads the band's published minimum, and the widest
//    published PTE band spans 8 points (IELTS 8.0 = PTE 79-85).
let rtMax = 0;
for (const p of [43, 50, 57, 63, 68, 72, 79, 84, 89]) {
  const b = await conv("pte", p, "ielts");
  if (!b.ok) {
    rtMax = 99;
    break;
  }
  const back = await conv("ielts", b.value.toFixed(1), "pte");
  rtMax = Math.max(rtMax, back.ok ? Math.abs(back.value - p) : 99);
}
line("pte to ielts to pte round trip", rtMax <= 8, Math.round(rtMax * 10) / 10, "PTE points", "max drift, bound 8 = widest published band");

// 4. The reverse direction is monotone and inside the PTE range; the table's
//    own floor (band 4.5) is refused, not invented.
const r40 = await conv("ielts", "4.0", "pte");
line("ielts 4.0 refused below Pearson's floor", !r40.ok && r40.out.length > 0, r40.ok ? r40.value : "refused", "", r40.out.slice(0, 60));
let prevB = -1;
let rmono = true;
let rin = true;
for (let b = 4.5; b <= 9.001; b += 0.5) {
  const g = await conv("ielts", b.toFixed(1), "pte");
  if (!g.ok || g.value === null) {
    rmono = false;
    rin = false;
    continue;
  }
  if (g.value < prevB) rmono = false;
  if (g.value < 10 || g.value > 90) rin = false;
  prevB = g.value;
}
line("ielts to pte monotone over 4.5..9.0", rmono, prevB, "PTE", "");
line("pte results within 10..90", rin, 90, "PTE", "");

// 5. The other scales: whole numbers inside their published ranges, monotone;
//    PTE 42 sits in band 5.5, so it converts onto Duolingo's published row
//    for 5.5 (DET 95-100) — the floor that used to refuse it was wrong.
const t = [];
for (const p of [42, 45, 58, 70, 79, 86]) t.push(await conv("pte", p, "toefl"));
line(
  "pte to toefl monotone within 0..120",
  t.every((v) => v.ok) &&
    t.every((v, i) => v.value >= 0 && v.value <= 120 && Number.isInteger(v.value) && (i === 0 || v.value >= t[i - 1].value)),
  Math.max(...t.filter((v) => v.ok).map((v) => v.value)),
  "TOEFL",
  t.map((v) => (v.ok ? v.value : "refused")).join(","),
);
const d = [];
for (const p of [45, 58, 70, 79, 86]) d.push(await conv("pte", p, "det"));
line(
  "pte to det monotone within 10..160",
  d.every((v) => v.ok) &&
    d.every((v, i) => v.value >= 10 && v.value <= 160 && Number.isInteger(v.value) && (i === 0 || v.value >= d[i - 1].value)),
  Math.max(...d.filter((v) => v.ok).map((v) => v.value)),
  "DET",
  d.map((v) => (v.ok ? v.value : "refused")).join(","),
);
const d42 = await conv("pte", 42, "det");
line(
  "pte 42 (band 5.5) converts onto Duolingo's published row (95-100)",
  d42.ok && d42.value === 95,
  d42.ok ? d42.value : "refused",
  "DET",
  d42.out.slice(0, 60),
);

// Duolingo's chart buckets DET 10–55 as "below IELTS 4": no per-score rows,
// so those inputs refuse honestly while 60–160 all map.
for (const v of [15, 40, 55]) {
  const r = await conv("det", v, "ielts");
  line(`det ${v} (below band 4.0) refused`, !r.ok && r.out.length > 0, r.ok ? r.value : "refused", "", r.out.slice(0, 60));
}
let prevD = -1;
let dmono = true;
for (let v = 60; v <= 160; v += 5) {
  const g = await conv("det", v, "ielts");
  if (!g.ok || g.value === null) {
    dmono = false;
    continue;
  }
  if (g.value < prevD) dmono = false;
  prevD = g.value;
}
line("det to ielts monotone over 60..160", dmono, prevD, "IELTS", "the chart's per-score rows, inputs every 5 points");

await browser.close();
console.log(failed === 0 ? "MEASURE-ALL ok" : "MEASURE-ALL failed " + failed);
process.exit(failed === 0 ? 0 : 1);
