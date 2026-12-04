// The concordance data behind every conversion, read off the publishers' own
// published comparisons. The pivot is the IELTS band: every pair on the site
// is the composition of two published tables, and the result slip names both
// publishers and the date the tables were checked.
//
// Checked against the publishers' pages — the PTE table on 2026-12-04, the
// others on 2026-11-28:
// - Pearson plc, PTE Academic ↔ IELTS comparison, pearsonpte.com — re-read
//   row by row on 2026-12-04 after Pearson's July 2025 update: the chart now
//   prints a minimum PTE score per IELTS band (4.5 → 24, 5.0 → 31, 5.5 → 39,
//   6.0 → 47, 6.5 → 55, 7.0 → 63, 7.5 → 71, 8.0 → 79, 8.5 → 86, 9.0 → 90),
//   so each row below runs from its threshold to the next band's.
// - ETS, TOEFL iBT ↔ IELTS score comparison, ets.org — not re-verified against
//   the original this round; results carry the honest pending-re-check line.
//   TOEFL iBT left the 0–120 scale on 21 Jan 2026: ETS now scores 1–6 in 0.5
//   steps and prints the comparable 0–120 value on score reports for a
//   two-year transition (ets.org/toefl/score-users/ibt/compare-scores.html),
//   so 0–120 is kept here as the labelled legacy scale, never as current.
// - Duolingo, overall score comparison chart,
//   englishtest.duolingo.com/test_takers/scores — re-read row by row on
//   2026-11-28: IELTS 8.5–9 = DET 160, 8.0 = 140–150, 7.5 = 135–139,
//   7.0 = 130–135, 6.5 = 120–125, 6.0 = 105–110, 5.5 = 100–105, 5.0 = 95–99,
//   4.5 = 85–90, 4.0 = 80–85.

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

export const CHECKED_ON = "2026-12-04";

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
    scaleTag: "pre-2026 scale",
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
  // Pearson plc PTE ↔ IELTS comparison (updated July 2025), pearsonpte.com —
  // minimum PTE score per IELTS band; each row ends at the next threshold.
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
  // Duolingo overall score comparison chart, englishtest.duolingo.com —
  // re-read row by row on 2026-11-28. The chart's top label spans IELTS
  // 8.5–9 at 160; both rows carry it, and a DET 160 source takes the lower
  // band (8.5), the conservative read.
  det: [
    { band: 9.0, low: 160, high: 160 },
    { band: 8.5, low: 160, high: 160 },
    { band: 8.0, low: 140, high: 150 },
    { band: 7.5, low: 135, high: 139 },
    { band: 7.0, low: 130, high: 135 },
    { band: 6.5, low: 120, high: 125 },
    { band: 6.0, low: 105, high: 110 },
    { band: 5.5, low: 100, high: 105 },
    { band: 5.0, low: 95, high: 99 },
    { band: 4.5, low: 85, high: 90 },
    { band: 4.0, low: 80, high: 85 },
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
  // Same scale in both slots: the score carries over as-is — the published
  // band it already sits in is its own equivalent. Picking the test the score
  // is already on is answered honestly (owner decision 2026-12-02): no slot
  // is rewritten, no input lost, and the slip reads on one published table.
  if (sourceId === targetId) {
    if (sourceId === "ielts") {
      const band = sourceBand ?? bandForPivot("ielts", sourceValue);
      if (!band) {
        return fail("below-table", source, failContext);
      }
      return {
        ok: true,
        source,
        target,
        sourceValue,
        rounded,
        pivotBand: sourceValue,
        value: sourceValue,
        display: sourceValue.toFixed(1),
        sourceBand: band,
        targetBand: band,
        recheck: source.recheck || target.recheck,
        sources,
      };
    }
    if (!sourceBand || sourceValue < source.tableStartsAt) {
      return fail("below-table", source, failContext);
    }
    return {
      ok: true,
      source,
      target,
      sourceValue,
      rounded,
      pivotBand: sourceBand.band,
      value: sourceValue,
      display: String(Math.round(sourceValue)),
      sourceBand,
      targetBand: sourceBand,
      recheck: source.recheck || target.recheck,
      sources,
    };
  }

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
