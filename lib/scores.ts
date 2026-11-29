// The concordance data behind every conversion, read off the publishers' own
// published comparisons. The pivot is the IELTS band: every pair on the site
// is the composition of two published tables, and the result slip names both
// publishers and the date the tables were checked.
//
// Checked against the publishers' pages on 2026-11-29:
// - Pearson plc, "Concordance study summary – PTE Academic July 2025"
//   (pearsonpte.com PDF; study carried out 2024 on the updated PTE Academic,
//   sample 1,522, published July 2025). Overall table, contiguous from PTE 24:
//   4.5 = 24–30, 5.0 = 31–38, 5.5 = 39–46, 6.0 = 47–54, 6.5 = 55–62,
//   7.0 = 63–70, 7.5 = 71–78, 8.0 = 79–85, 8.5 = 86–89, 9.0 = 90.
//   This replaces the 2021 concordance (which started at PTE 30 and put
//   IELTS 7.0 at 65–72): a PTE 78 was told 8.0 there and is 7.5 here.
// - ETS, TOEFL iBT score scale update, read 2026-11-29 from
//   ets.org/toefl/institutions/ibt/score-scale-update.html and the linked
//   research report. TOEFL iBT left the 0–120 scale on 21 Jan 2026 and now
//   scores 1–6 in 0.5 steps; reports print the comparable 0–120 value for a
//   two-year transition, so 0–120 is kept here as the labelled legacy scale
//   ("pre-2026 scale"), never as current. ETS publishes the 1–6 scale against
//   the printed 0–120 value (6 = 114+, 5.5 = 107+, 5 = 95+, 4.5 = 86+,
//   4 = 72+, 3.5 = 58+, 3 = 44+, 2.5 = 34+, 2 = 24+, 1.5 = 12+, 1 = 0+) and,
//   in the research report's Table B1, IELTS band ↔ TOEFL 1–6 overall
//   (9/8.5/8 = 6, 7.5 = 5.5, 7 = 5, 6.5 = 4.5, 6 = 4, 5.5 = 3.5, 5 = 2.5,
//   4.5 = 2, 4 = 1.5). Composing those two tables gives the 0–120 rows below;
//   ETS's own prose examples agree ("90 is now equivalent to 4.5", "a 5 works
//   well for institutions that previously required 100").
// - Duolingo, overall score comparison chart,
//   englishtest.duolingo.com/test_takers/scores — re-read row by row on
//   2026-11-29 (live page + screenshot): IELTS 8.5–9 = DET 160, 8.0 = 150–155,
//   7.5 = 140–145, 7.0 = 130–135, 6.5 = 120–125, 6.0 = 105–115,
//   5.5 = 95–100, 5.0 = 80–90, 4.5 = 65–75, 4.0 = 60, and "0–4" = DET 10–55.
//   The chart covers every DET score 10–160, so no DET score is refused; the
//   bottom row spans IELTS bands 0 up to 4.0.

export type TestId = "pte" | "ielts" | "toefl" | "det";

/** One row of a published comparison: what an IELTS band equals on this test. */
export interface BandRow {
  band: number; // the IELTS band the row stands for
  low: number; // lowest score on this test's scale that carries the band
  high: number; // highest
  /** Bands this row answers for when its published label spans several (Duolingo's "0–4"). */
  bands?: [number, number];
  /** Prints in place of the number when the publisher labels a range ("< 4.0"). */
  display?: string;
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

export const CHECKED_ON = "2026-11-29";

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
    sourceUrl:
      "https://www.pearsonpte.com/content/dam/ELL/pte/pearsonpte/pdfs/Concordance-study-summary-pte-academic-july-2025.pdf",
    sourceLinkLabel: "Pearson concordance, July 2025 (PDF)",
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
    sourceUrl: "https://www.ets.org/toefl/institutions/ibt/score-scale-update.html",
    sourceLinkLabel: "ets.org, 2026 score scale update",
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
    tableStartsAt: 10,
    publisher: "Duolingo",
    sourceUrl: "https://englishtest.duolingo.com/test_takers/scores",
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
  // Pearson plc, PTE Academic ↔ IELTS concordance study summary (July 2025).
  // Contiguous from 24 to 90 — no invented rows, no overlaps.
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
  // The 3.5 row is Duolingo's "0–4": below band 4.0, printed as "< 4.0".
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
    { band: 3.5, low: 0, high: 3.5, bands: [0, 3.5], display: "< 4.0" },
  ],
  // ETS 2026 score scale update: IELTS band ↔ TOEFL 1–6 overall (Table B1)
  // composed with the 1–6 ↔ printed 0–120 value. IELTS 8.0, 8.5 and 9.0 all
  // share the published band 6 range (114–120); a TOEFL source there takes
  // the lowest band (8.0), the conservative read. Table B1 gives no IELTS
  // row for TOEFL band 3 (44–57): those scores are refused as ETS's own gap.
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
  // Duolingo overall score comparison chart, englishtest.duolingo.com —
  // re-read row by row on 2026-11-29. The chart's top label spans IELTS
  // 8.5–9 at 160; both rows carry it, and a DET 160 source takes the lower
  // band (8.5), the conservative read. The bottom label "0–4" spans DET
  // 10–55 and answers for every band below 4.0; a source in it converts
  // through band 3.5 and prints "< 4.0" on an IELTS target.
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
    { band: 3.5, low: 10, high: 55, bands: [0, 3.5] },
  ],
};

export type ConversionFailReason = "format" | "range" | "below-table" | "gap";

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
    // value <= row.high: a score above a row's top must not fall through to
    // the row below — ETS's band 3 (TOEFL 44–57) has no IELTS row, and
    // convert() refuses it as the publisher's own gap rather than reading
    // band 5.0's interval. >= keeps the lowest band when two published rows
    // share a boundary (Duolingo's chart: DET 160 is IELTS 8.5–9) — the
    // conservative read.
    if (row.low <= value && value <= row.high && (!best || row.low >= best.low)) best = row;
  }
  return best;
}

function bandForPivot(scaleId: TestId, band: number): BandRow | null {
  const rows = BANDS[scaleId];
  const exact = rows.find((row) => Math.abs(row.band - band) < 0.001);
  if (exact) return exact;
  // A row whose published label spans several bands (Duolingo's "0–4")
  // answers for every band inside its span.
  return rows.find((row) => row.bands && band >= row.bands[0] && band <= row.bands[1]) ?? null;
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
  const sourceBand = bandForScore(sourceId, sourceValue);
  if (sourceId === "ielts") {
    pivot = sourceValue;
  } else {
    if (!sourceBand || sourceValue < source.tableStartsAt) {
      // TOEFL's band 3 (44–57) sits inside the scale but above the table's
      // floor: ETS's Table B1 gives it no IELTS row, so it refuses as its
      // own gap instead of falling through to the row below.
      return sourceValue >= source.tableStartsAt
        ? fail("gap", target, { ...failContext, min: 44, max: 57 })
        : fail("below-table", source, failContext);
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
      return fail("below-table", target, failContext);
    }
    value = targetBand.low;
  }

  // The published label prints in place of the number when the row carries
  // one ("< 4.0": Duolingo's chart puts every IELTS band below 4 in DET 10–55
  // and Pearson's table has no row under 4.5).
  const display = targetBand?.display ?? (target.decimals > 0 ? value.toFixed(1) : String(Math.round(value)));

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
