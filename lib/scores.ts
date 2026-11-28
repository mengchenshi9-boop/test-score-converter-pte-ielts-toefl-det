// The concordance data behind every conversion, read off the publishers' own
// published comparisons. The pivot is the IELTS band: every pair on the site
// is the composition of two published tables, and the result slip names both
// publishers and the date the tables were checked.
//
// Checked against the publishers' pages on 2026-11-28:
// - Pearson plc, PTE Academic ↔ IELTS concordance report (2021), pearsonpte.com
// - ETS, TOEFL iBT ↔ IELTS score comparison, ets.org — not re-verified against
//   the original this round; results carry the honest pending-re-check line
// - Duolingo, DET score comparison chart, englishtest.duolingo.com — same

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
  recheck: boolean; // true when this table could not be re-verified this round
}

export const CHECKED_ON = "2026-11-28";

export const SCALES: Record<TestId, TestScale> = {
  pte: {
    id: "pte",
    name: "PTE Academic",
    min: 10,
    max: 90,
    decimals: 0,
    granularity: 1,
    tableStartsAt: 42,
    publisher: "Pearson plc",
    sourceUrl: "https://www.pearsonpte.com/",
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
    tableStartsAt: 31,
    publisher: "ETS",
    sourceUrl: "https://www.ets.org/toefl.html",
    sourceLinkLabel: "ets.org",
    recheck: true,
  },
  det: {
    id: "det",
    name: "Duolingo English Test",
    min: 10,
    max: 160,
    decimals: 0,
    granularity: 5,
    tableStartsAt: 90,
    publisher: "Duolingo",
    sourceUrl: "https://englishtest.duolingo.com/",
    sourceLinkLabel: "englishtest.duolingo.com",
    recheck: true,
  },
};

export const TEST_ORDER: TestId[] = ["pte", "ielts", "toefl", "det"];

/**
 * IELTS band → range on the test's scale. Target conversions return the
 * published band's low end: the number a visitor checks a minimum requirement
 * against, the conservative side of the table.
 */
export const BANDS: Record<TestId, BandRow[]> = {
  // Pearson plc concordance report (2021), pearsonpte.com
  pte: [
    { band: 9.0, low: 89, high: 90 },
    { band: 8.5, low: 84, high: 88 },
    { band: 8.0, low: 78, high: 83 },
    { band: 7.5, low: 73, high: 77 },
    { band: 7.0, low: 65, high: 72 },
    { band: 6.5, low: 58, high: 64 },
    { band: 6.0, low: 50, high: 57 },
    { band: 5.5, low: 47, high: 48 },
    { band: 5.0, low: 43, high: 45 },
    { band: 4.5, low: 42, high: 43 },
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
  // ETS score comparison, ets.org
  toefl: [
    { band: 9.0, low: 118, high: 120 },
    { band: 8.5, low: 115, high: 117 },
    { band: 8.0, low: 110, high: 114 },
    { band: 7.5, low: 102, high: 109 },
    { band: 7.0, low: 94, high: 101 },
    { band: 6.5, low: 79, high: 93 },
    { band: 6.0, low: 60, high: 78 },
    { band: 5.5, low: 46, high: 59 },
    { band: 5.0, low: 35, high: 45 },
    { band: 4.5, low: 32, high: 34 },
    { band: 4.0, low: 31, high: 31 },
  ],
  // Duolingo comparison chart, englishtest.duolingo.com
  det: [
    { band: 9.0, low: 160, high: 160 },
    { band: 8.5, low: 155, high: 159 },
    { band: 8.0, low: 140, high: 150 },
    { band: 7.5, low: 130, high: 135 },
    { band: 7.0, low: 120, high: 125 },
    { band: 6.5, low: 110, high: 115 },
    { band: 6.0, low: 100, high: 105 },
    { band: 5.5, low: 95, high: 99 },
    { band: 5.0, low: 90, high: 94 },
  ],
};

export type ConversionFailReason = "format" | "range" | "below-table";

export interface ConversionFail {
  ok: false;
  reason: ConversionFailReason;
  /** Values the ui-string template fills in ({name}, {min}, {max}, {floor}). */
  name: string;
  min: number;
  max: number;
  floor: number;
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
    if (row.low <= value && (!best || row.low > best.low)) best = row;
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

  const parsed = Number.parseFloat(rawScore.trim().replace(",", "."));
  if (!Number.isFinite(parsed)) {
    return fail("format", source);
  }
  if (parsed < source.min || parsed > source.max) {
    return fail("range", source);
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
      return fail("below-table", source);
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
      return fail("below-table", target);
    }
    value = targetBand.low;
  }

  const display = target.decimals > 0 ? value.toFixed(1) : String(Math.round(value));

  const sources: ConversionOk["sources"] = [];
  for (const scale of [source, target]) {
    if (!sources.some((entry) => entry.publisher === scale.publisher)) {
      sources.push({
        publisher: scale.publisher,
        url: scale.sourceUrl,
        label: scale.sourceLinkLabel,
      });
    }
  }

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
