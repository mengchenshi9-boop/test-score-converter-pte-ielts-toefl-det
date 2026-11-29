// Independent recomputation of the converter's answers on the deployed site.
// The tool must agree with the concordance rows the page itself displays,
// stay monotone across each published table, snap IELTS to half bands and
// DET to its published 5-point steps, and round-trip through the snapped
// band within one band's width. Scores the publishers' tables do not cover
// must be refused honestly, never invented — and scores they DO cover must
// convert, never refused:
// - Pearson's July 2025 concordance starts at PTE 24 (band 4.5): PTE 10–23
//   has no published equivalent and is refused; PTE 24–90 all convert.
// - Duolingo's chart covers DET 10–160 end to end: IELTS 8.0 = DET 150–155,
//   6.5 = 120–125, 5.5 = 95–100, 5.0 = 80–90, 4.5 = 65–75, 4.0 = DET 60,
//   and the 0–4 row is DET 10–55 — nothing below DET 10 is refused.
// - ETS's own TOEFL↔IELTS comparison starts at IELTS 4.0 (TOEFL iBT 12 on
//   the printed 0–120 comparable scale); TOEFL 11 and below is refused.
// A refusal counts as a refusal, not as a number.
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

// 2. Honest refusal below Pearson's table, then monotone across it.
//    Pearson's July 2025 table starts at PTE 24 (band 4.5 = PTE 24–30).
for (const p of [15, 20, 23]) {
  const r = await conv("pte", p, "ielts");
  line(`pte ${p} refused below Pearson's floor 24`, !r.ok && r.out.includes("24"), r.ok ? r.value : "refused", "", r.out.slice(0, 60));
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
//    the return leg reads the band's published low end, and the widest
//    published PTE band spans 8 points (July 2025: IELTS 5.0 = PTE 31–38).
let rtMax = 0;
for (const p of [26, 34, 42, 50, 58, 66, 74, 82, 87]) {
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
const r35 = await conv("ielts", "3.5", "pte");
line("ielts 3.5 refused below Pearson's floor", !r35.ok && r35.out.length > 0, r35.ok ? r35.value : "refused", "", r35.out.slice(0, 60));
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

// 5. The other scales: whole numbers inside their published ranges, monotone.
const t = [];
for (const p of [30, 42, 58, 70, 79, 86]) t.push(await conv("pte", p, "toefl"));
line(
  "pte to toefl monotone within 0..120",
  t.every((v) => v.ok) &&
    t.every((v, i) => v.value >= 0 && v.value <= 120 && Number.isInteger(v.value) && (i === 0 || v.value >= t[i - 1].value)),
  Math.max(...t.filter((v) => v.ok).map((v) => v.value)),
  "TOEFL",
  t.map((v) => (v.ok ? v.value : "refused")).join(","),
);
const d = [];
for (const p of [30, 45, 58, 70, 79, 86]) d.push(await conv("pte", p, "det"));
line(
  "pte to det monotone within 10..160",
  d.every((v) => v.ok) &&
    d.every((v, i) => v.value >= 10 && v.value <= 160 && Number.isInteger(v.value) && (i === 0 || v.value >= d[i - 1].value)),
  Math.max(...d.filter((v) => v.ok).map((v) => v.value)),
  "DET",
  d.map((v) => (v.ok ? v.value : "refused")).join(","),
);

// 6. The DET leg follows Duolingo's chart row by row (re-read live 2026-11-29):
//    6.5 = 120–125, 8.0 = 150–155, 8.5–9 = 160, 5.5 = 95–100, 4.5 = 65–75,
//    4.0 = DET 60, and the 0–4 row is DET 10–55 — DET 95 was the tester's
//    live case, DET 118 must snap to 120, not refuse.
const detCases = [
  ["95", 5.5, "chart: 5.5 = 95–100"],
  ["118", 6.5, "snaps to 120; chart: 6.5 = 120–125"],
  ["150", 8, "chart: 8.0 = 150–155"],
  ["160", 8.5, "chart: 8.5–9 = 160, conservative read"],
  ["65", 4.5, "chart: 4.5 = 65–75"],
  ["60", 4, "chart: 4.0 = DET 60"],
];
for (const [score, band, why] of detCases) {
  const g = await conv("det", score, "ielts");
  line(`det ${score} to ielts answers ${band}`, g.ok && g.value === band, g.ok ? g.value : "refused", "IELTS", why);
}
const detOpen = await conv("det", "45", "ielts");
line(
  "det 45 answers the chart's 0–4 row, not a refusal",
  detOpen.ok && detOpen.out.includes("< 4.0"),
  detOpen.ok ? "below 4.0" : "refused",
  "IELTS",
  "chart: 0–4 row = DET 10–55",
);
const detLow = await conv("det", "20", "ielts");
line(
  "det 20 inside the chart's 0–4 row",
  detLow.ok && detLow.out.includes("< 4.0"),
  detLow.ok ? "below 4.0" : "refused",
  "IELTS",
  "the chart covers every DET score down to 10",
);

// 7. The TOEFL leg follows ETS's own comparison, re-checked 2026-11-29:
//    IELTS 7.0 ↔ TOEFL 1–6 band 5 ↔ 0–120 95–106, so TOEFL 100 = 7.0 and
//    TOEFL 90 (band 4.5 on the new scale) = 6.5; the comparison starts at
//    IELTS 4.0 = TOEFL 12, so TOEFL 11 is refused, not invented.
const toeflCases = [
  ["100", 7, "ETS: TOEFL 5 = IELTS 7.0 = 0–120 95–106"],
  ["90", 6.5, "ETS: TOEFL 4.5 = IELTS 6.5 = 0–120 86–94"],
  ["72", 6, "ETS: TOEFL 4 = IELTS 6.0 = 0–120 72–85"],
  ["12", 4, "ETS: TOEFL 1.5 = IELTS 4.0 = 0–120 12–23"],
];
for (const [score, band, why] of toeflCases) {
  const g = await conv("toefl", score, "ielts");
  line(`toefl ${score} to ielts answers ${band}`, g.ok && g.value === band, g.ok ? g.value : "refused", "IELTS", why);
}
const tfLow = await conv("toefl", "11", "ielts");
line("toefl 11 refused below ETS's floor 12", !tfLow.ok && tfLow.out.includes("12"), tfLow.ok ? tfLow.value : "refused", "", tfLow.out.slice(0, 60));
const tfPte = await conv("toefl", "100", "pte");
line("toefl 100 to pte answers 63", tfPte.ok && tfPte.value === 63, tfPte.ok ? tfPte.value : "refused", "PTE", "through IELTS 7.0 = PTE 63–70");

// 8. Round trips on the other legs stay within one half band. (IELTS 9.0 is
//    left off the TOEFL leg: ETS's Table B1 sends IELTS 9.0, 8.5 and 8.0 to
//    the same TOEFL 1–6 band 6, so the return leg reads the lower band.)
let detRt = 0;
for (let b = 4.0; b <= 9.001; b += 0.5) {
  const g = await conv("ielts", b.toFixed(1), "det");
  const back = g.ok ? await conv("det", String(g.value), "ielts") : { ok: false };
  detRt = Math.max(detRt, back.ok ? Math.abs(back.value - b) : 99);
}
line("ielts to det to ielts round trip", detRt <= 0.5, Math.round(detRt * 100) / 100, "IELTS bands", "max drift over 4.0..9.0, bound 0.5");
let tfRt = 0;
for (let b = 4.5; b <= 8.501; b += 0.5) {
  const g = await conv("ielts", b.toFixed(1), "toefl");
  const back = g.ok ? await conv("toefl", String(g.value), "ielts") : { ok: false };
  tfRt = Math.max(tfRt, back.ok ? Math.abs(back.value - b) : 99);
}
line("ielts to toefl to ielts round trip", tfRt <= 0.5, Math.round(tfRt * 100) / 100, "IELTS bands", "max drift over 4.5..8.5, bound 0.5");

await browser.close();
console.log(failed === 0 ? "MEASURE-ALL ok" : "MEASURE-ALL failed " + failed);
process.exit(failed === 0 ? 0 : 1);
