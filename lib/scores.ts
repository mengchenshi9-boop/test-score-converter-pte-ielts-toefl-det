// The concordance data behind every conversion, read off the publishers' own
// published comparisons. The pivot is the IELTS band: every pair on the site
// is the composition of two published tables, and the result slip names both
// publishers and the date the tables were checked.
//
// All three tables re-verified against the publishers' pages on 2026-12-03:
// - Pearson plc, PTE Academic ↔ IELTS concordance (July 2025 update),
//   pearsonpte.com/pte-academic/scoring/ — the published minimum per band:
//   PTE 24 = IELTS 4.5, 31 = 5.0, 39 = 5.5, 47 = 6.0, 55 = 6.5, 63 = 7.0,
//   71 = 7.5, 79 = 8.0, 86 = 8.5, 90 = 9.0. The superseded 2021 ranges are
//   gone; Pearson publishes no minimum at all below IELTS 4.5 / PTE 24.
// - ETS, TOEFL iBT ↔ IELTS score comparison,
//   ets.org/toefl/score-users/ibt/compare-scores.html — ETS compares IELTS
//   bands to the TOEFL total on the current 1–6 scale (9.0, 8.5 and 8.0 all
//   read TOEFL 6; 7.5 = 5.5; 7.0 = 5; 6.5 = 4.5; 6.0 = 4; 5.5 = 3.5;
//   5.0 = 2.5; 4.5 = 2; 4.0 = 1.5) and publishes the comparable 0–120 range
//   of every 1–6 total (6 = 114+, 5.5 = 107+, 5 = 95+, 4.5 = 86+, 4 = 72+,
//   3.5 = 58+, 3 = 44+, 2.5 = 34+, 2 = 24+, 1.5 = 12+). The 0–120 rows below
//   compose those two tables, so a 0–120 score always reads through the
//   current scale. TOEFL iBT left the 0–120 scale on 21 Jan 2026 and reports
//   the comparable 0–120 value during a two-year transition, so 0–120 stays
//   the labelled legacy scale, never current. ETS also states it has not
//   conducted a score concordance study with the Duolingo English Test.
// - Duolingo, overall score comparison chart, englishtest.duolingo.com/scores
//   — measured row by row from the rendered chart on 2026-12-03 (22 DET tick
//   rows, 160 down by 5 to 60, then one 10–55 bucket; each IELTS label spans
//   whole tick rows): IELTS 8.5–9 = DET 160, 8.0 = 150–155, 7.5 = 140–145,
//   7.0 = 130–135, 6.5 = 120–125, 6.0 = 105–115, 5.5 = 95–100, 5.0 = 80–90,
//   4.5 = 65–75, 4.0 = 60, and DET 10–55 is one "below IELTS 4" bucket. Real
//   DET scores are multiples of 5, so every mapped DET value lands in a row.

export type TestId = "pte" | "ielts" | "toefl" | "det";

/** One row of a published comparison: what an IELTS band equals on this test. */
export interface BandRow {
  band: number; // the IELTS band the row stands for
  low: number; // lowest score on this test's scale that carries the band
  high: number; // highest
}

export interface TestScale {
  id: TestId;
  name: string; // the published name a visitor knows
  min: number;
  max: number;
  decimals: number; // how an equivalent prints: 1 for IELTS, 0 elsewhere
  granularity: number; // smallest step a real score takes (half-bands, 5s)
  tableStartsAt: number; // below this the published table has no row at all
  publisher: string;
  sourceUrl: string;
  sourceLinkLabel: string; // visible words on the slip's source link
  scaleTag?: string; // printed after the range in the dropdowns ("pre-2026 scale")
  recheck: boolean; // true when this table could not be re-verified this round
}

export const CHECKED_ON = "2026-12-03";

export const SCALES: Record<TestId, TestScale> = {
  pte: {
    id: "pte",
    name: "PTE Academic",
    min: 10,
    max: 90,
    decimals: 0,
    granularity: 1,
    tableStartsAt: 24,
    publisher: "Pearson plc",
    sourceUrl: "https://www.pearsonpte.com/pte-academic/scoring/",
    sourceLinkLabel: "pearsonpte.com",
    recheck: false,
  },
  ielts: {
    id: "ielts",
    name: "IELTS Academic",
    min: 0,
    max: 9,
    decimals: 1,
    granularity: 0.5,
    tableStartsAt: 0,
    publisher: "British Council & IDP",
    sourceUrl: "https://ielts.org/",
    sourceLinkLabel: "ielts.org",
    recheck: false,
  },
  toefl: {
    id: "toefl",
    name: "TOEFL iBT",
    min: 0,
    max: 120,
    decimals: 0,
    granularity: 1,
    tableStartsAt: 12,
    publisher: "ETS",
    sourceUrl: "https://www.ets.org/toefl/score-users/ibt/compare-scores.html",
    sourceLinkLabel: "ets.org",
    scaleTag: "pre-2026 scale",
    recheck: false,
  },
  det: {
    id: "det",
    name: "Duolingo English Test",
    min: 10,
    max: 160,
    decimals: 0,
    granularity: 5,
    // Duolingo's chart covers DET 10–160, but its rows below band 4 are one
    // bucket ("below IELTS 4", DET 10–55): no per-score equivalent exists
    // there, so conversions start at the band-4 row, DET 60.
    tableStartsAt: 60,
    publisher: "Duolingo",
    sourceUrl: "https://englishtest.duolingo.com/scores",
    sourceLinkLabel: "englishtest.duolingo.com",
    recheck: false,
  },
};

export const TEST_ORDER: TestId[] = ["pte", "ielts", "toefl", "det"];

/**
 * IELTS band → range on the test's scale. Target conversions return the
 * published band's low end: the number a visitor checks a minimum requirement
 * against, the conservative side of the table.
 */
export const BANDS: Record<TestId, BandRow[]> = {
  // Pearson plc PTE Academic ↔ IELTS concordance, July 2025 update — the
  // published minimum per band (4.5 = 24, 5.0 = 31, 5.5 = 39, 6.0 = 47,
  // 6.5 = 55, 7.0 = 63, 7.5 = 71, 8.0 = 79, 8.5 = 86, 9.0 = 90). Each row
  // fills the gap to the next minimum; below PTE 24 Pearson publishes no
  // minimum at all, so nothing maps there.
  pte: [
    { band: 9.0, low: 90, high: 90 },
    { band: 8.5, low: 86, high: 89 },
    { band: 8.0, low: 79, high: 85 },
    { band: 7.5, low: 71, high: 78 },
    { band: 7.0, low: 63, high: 70 },
    { band: 6.5, low: 55, high: 62 },
    { band: 6.0, low: 47, high: 54 },
    { band: 5.5, low: 39, high: 46 },
    { band: 5.0, low: 31, high: 38 },
    { band: 4.5, low: 24, high: 30 },
  ],
  // A pivot by definition; kept so the ruler can draw the band interval.
  ielts: [
    { band: 9.0, low: 8.75, high: 9.0 },
    { band: 8.5, low: 8.25, high: 8.75 },
    { band: 8.0, low: 7.75, high: 8.25 },
    { band: 7.5, low: 7.25, high: 7.75 },
    { band: 7.0, low: 6.75, high: 7.25 },
    { band: 6.5, low: 6.25, high: 6.75 },
    { band: 6.0, low: 5.75, high: 6.25 },
    { band: 5.5, low: 5.25, high: 5.75 },
    { band: 5.0, low: 4.75, high: 5.25 },
    { band: 4.5, low: 4.25, high: 4.75 },
    { band: 4.0, low: 3.75, high: 4.25 },
  ],
  // ETS score comparison, ets.org/toefl/score-users/ibt/compare-scores.html
  // (read 2026-12-03): IELTS band → TOEFL total on the current 1–6 scale,
  // then that total's comparable 0–120 range. Where the 1–6 table maps
  // several IELTS bands to one total (9.0, 8.5 and 8.0 all read TOEFL 6),
  // the 0–120 rows repeat the range; reading a TOEFL score back through them
  // takes the lowest band the table allows, the conservative read.
  toefl: [
    { band: 9.0, low: 114, high: 120 },
    { band: 8.5, low: 114, high: 120 },
    { band: 8.0, low: 114, high: 120 },
    { band: 7.5, low: 107, high: 113 },
    { band: 7.0, low: 95, high: 106 },
    { band: 6.5, low: 86, high: 94 },
    { band: 6.0, low: 72, high: 85 },
    { band: 5.5, low: 58, high: 71 },
    { band: 5.0, low: 34, high: 43 },
    { band: 4.5, low: 24, high: 33 },
    { band: 4.0, low: 12, high: 23 },
  ],
  // Duolingo overall score comparison chart, englishtest.duolingo.com/scores
  // — measured row by row from the rendered chart on 2026-12-03 (each band
  // label spans whole 5-point DET tick rows). The chart's top label spans
  // IELTS 8.5–9 at 160; both rows carry it, and a DET 160 source takes the
  // lower band (8.5), the conservative read. DET 10–55 is the chart's one
  // "below IELTS 4" bucket: no per-score row exists there, so nothing maps
  // below DET 60.
  det: [
    { band: 9.0, low: 160, high: 160 },
    { band: 8.5, low: 160, high: 160 },
    { band: 8.0, low: 150, high: 155 },
    { band: 7.5, low: 140, high: 145 },
    { band: 7.0, low: 130, high: 135 },
    { band: 6.5, low: 120, high: 125 },
    { band: 6.0, low: 105, high: 115 },
    { band: 5.5, low: 95, high: 100 },
    { band: 5.0, low: 80, high: 90 },
    { band: 4.5, low: 65, high: 75 },
    { band: 4.0, low: 60, high: 60 },
  ],
};

export type ConversionFailReason = "format" | "range" | "below-table" | "same";

export interface ConversionFail {
  ok: false;
  reason: ConversionFailReason;
  /** Values the ui-string template fills in ({name}, {min}, {max}, {floor}). */
  name: string;
  min: number;
  max: number;
  floor: number;
  /** The two tests involved, so an error slip cites them like a result slip. */
  from: TestId;
  to: TestId;
  sources: ConversionOk["sources"];
}

export interface ConversionOk {
  ok: true;
  source: TestScale;
  target: TestScale;
  sourceValue: number; // the score as the published step snaps it
  rounded: boolean; // true when snapping moved the visitor's number
  pivotBand: number; // the IELTS band both tables were read through
  value: number; // the equivalent on the target scale
  display: string; // the equivalent as it prints on the slip
  sourceBand: BandRow; // published interval behind the source score
  targetBand: BandRow; // published interval behind the equivalent
  recheck: boolean; // true when any table in the chain is pending re-check
  sources: { label: string; url: string; publisher: string }[];
}

function bandForScore(scaleId: TestId, value: number): BandRow | null {
  let best: BandRow | null = null;
  for (const row of BANDS[scaleId]) {
    // >= keeps the lowest band when two published rows share a boundary
    // (Duolingo's chart: DET 160 is IELTS 8.5–9) — the conservative read.
    if (row.low <= value && (!best || row.low >= best.low)) best = row;
  }
  return best;
}

function bandForPivot(scaleId: TestId, band: number): BandRow | null {
  return BANDS[scaleId].find((row) => Math.abs(row.band - band) < 0.001) ?? null;
}

/** Snap a score to the step real scores take (half-bands, whole points, 5s). */
function snap(value: number, granularity: number): number {
  const snapped = Math.round(value / granularity) * granularity;
  // Kill float dust (7.3 / 0.5 → 7.300000000000001).
  return Math.round(snapped * 100) / 100;
}

/** The publisher citations for a conversion: both tests, deduplicated. */
function buildSources(a: TestScale, b: TestScale): ConversionOk["sources"] {
  const list: ConversionOk["sources"] = [];
  for (const scale of [a, b]) {
    if (!list.some((entry) => entry.publisher === scale.publisher)) {
      list.push({
        publisher: scale.publisher,
        url: scale.sourceUrl,
        label: scale.sourceLinkLabel,
      });
    }
  }
  return list;
}

function fail(
  reason: ConversionFailReason,
  scale: TestScale,
  extra?: Partial<ConversionFail>,
): ConversionFail {
  return {
    ok: false,
    reason,
    name: scale.name,
    min: scale.min,
    max: scale.max,
    floor: scale.tableStartsAt,
    from: scale.id,
    to: scale.id,
    sources: [],
    ...extra,
  };
}

export type Conversion = ConversionOk | ConversionFail;

/**
 * Convert one score between published scales, through the IELTS band pivot.
 * Pure: the slip renders whatever this returns, and the acceptance samples
 * (tool-specs.json) pin its outputs.
 */
export function convert(sourceId: TestId, rawScore: string, targetId: TestId): Conversion {
  const source = SCALES[sourceId];
  const target = SCALES[targetId];
  const sources = buildSources(source, target);
  const failContext = { sources, from: source.id, to: target.id };

  // The two slots must hold different tests: converting a score onto its own
  // scale is not a conversion, and silently swapping a slot around (the old
  // behaviour) read the visitor's score against a test they never chose.
  if (sourceId === targetId) {
    return fail("same", source, failContext);
  }
  const parsed = Number.parseFloat(rawScore.trim().replace(",", "."));
  if (!Number.isFinite(parsed)) {
    return fail("format", source, failContext);
  }
  if (parsed < source.min || parsed > source.max) {
    return fail("range", source, failContext);
  }

  const sourceValue = snap(parsed, source.granularity);
  const rounded = Math.abs(sourceValue - parsed) > 0.001;

  // Source score → IELTS band.
  let pivot: number;
  const sourceBand =
    sourceId === "ielts" ? bandForScore("ielts", sourceValue) : bandForScore(sourceId, sourceValue);
  if (sourceId === "ielts") {
    pivot = sourceValue;
  } else {
    if (!sourceBand || sourceValue < source.tableStartsAt) {
      return fail("below-table", source, failContext);
    }
    pivot = sourceBand.band;
  }

  // IELTS band → target equivalent (the published band's low end).
  let value: number;
  const targetBand = bandForPivot(targetId, pivot);
  if (targetId === "ielts") {
    value = pivot;
  } else {
    if (!targetBand) {
      if (sourceId === "ielts") {
        // An IELTS source below the target table's first published row: cite
        // the score's own test and the band that table starts at.
        const first = Math.min(...BANDS[targetId].map((row) => row.band));
        return fail("below-table", source, { ...failContext, floor: first });
      }
      return fail("below-table", target, failContext);
    }
    value = targetBand.low;
  }

  const display = target.decimals > 0 ? value.toFixed(1) : String(Math.round(value));

  return {
    ok: true,
    source,
    target,
    sourceValue,
    rounded,
    pivotBand: pivot,
    value,
    display,
    sourceBand: sourceBand ?? bandForPivot("ielts", pivot)!,
    targetBand: targetBand ?? bandForPivot("ielts", pivot)!,
    recheck: source.recheck || target.recheck,
    sources,
  };
}

/** The scales whose table is pending re-check in this conversion. */
export function recheckedScales(result: ConversionOk): TestScale[] {
  return [result.source, result.target].filter(
    (scale, index, list) => scale.recheck && list.findIndex((s) => s.id === scale.id) === index,
  );
}
