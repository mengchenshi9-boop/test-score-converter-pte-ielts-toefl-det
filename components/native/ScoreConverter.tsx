"use client";

// The converter: three controls, one brass button, and the score slip the
// answer arrives on. Everything is computed in this page from lib/scores'
// published tables — nothing is sent anywhere. The DOM hooks (data-tool-input,
// data-jtbd-action, data-tool-output, data-state) are the contract QA drives.
//
// Ported from the plan step's greyscale prototype (state, snapping, the
// range and below-table error paths); the visual design is the score slip.

import { useEffect, useRef, useState } from "react";
import {
  CHECKED_ON,
  SCALES,
  TEST_ORDER,
  convert,
  recheckedScales,
  type Conversion,
  type ConversionFail,
  type ConversionOk,
  type TestId,
} from "@/lib/scores";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { track } from "@/lib/track";

// Every input opens filled with the first acceptance sample's values, so the
// opening example runs on the first click of the button.
const OPENING = { source: "pte", score: "79", target: "ielts" } as const;

function fmtValue(value: number, decimals: number): string {
  return decimals > 0 ? value.toFixed(1) : String(Math.round(value));
}

function percent(value: number, min: number, max: number): number {
  const span = max - min;
  const pct = ((value - min) / span) * 100;
  return Math.min(100, Math.max(0, pct));
}

function RulerScale({
  caption,
  min,
  max,
  low,
  high,
  value,
  decimals,
}: {
  caption: string;
  min: number;
  max: number;
  low: number;
  high: number;
  value: number;
  decimals: number;
}) {
  const left = percent(low, min, max);
  const width = Math.max(1.5, percent(high, min, max) - left);
  return (
    <div className="ruler">
      <p className="ruler-cap">{caption}</p>
      <div className="bar" aria-hidden="true">
        <span className="band" style={{ left: `${left}%`, width: `${width}%` }} />
        <span className="pin" style={{ left: `${percent(value, min, max)}%` }} />
      </div>
      <div className="scale" aria-hidden="true">
        <span>{fmtValue(min, decimals)}</span>
        <span>{fmtValue(max, decimals)}</span>
      </div>
    </div>
  );
}

function SlipView({ r, t }: { r: ConversionOk; t: UiStrings }) {
  const rechecked = recheckedScales(r);
  return (
    <div className="slip">
      <p className="slip-title">{t.slipTitle}</p>
      <div className="equiv">
        <span className="num">{r.display}</span>
        <span className="of">{formatMessage(t.slipEquivalent, { name: r.target.name })}</span>
      </div>
      <p className="band-line">
        {formatMessage(t.slipSourceBand, {
          score: fmtValue(r.sourceValue, r.source.decimals),
          name: r.source.name,
          band: r.pivotBand.toFixed(1),
          low: fmtValue(r.sourceBand.low, r.source.decimals),
          high: fmtValue(r.sourceBand.high, r.source.decimals),
        })}
      </p>
      <div className="rulers" style={{ marginTop: 18 }}>
        <RulerScale
          caption={formatMessage(t.slipRulerCaption, { name: r.source.name, min: r.source.min, max: r.source.max })}
          min={r.source.min}
          max={r.source.max}
          low={r.sourceBand.low}
          high={r.sourceBand.high}
          value={r.sourceValue}
          decimals={r.source.decimals}
        />
        <RulerScale
          caption={formatMessage(t.slipRulerCaption, { name: r.target.name, min: r.target.min, max: r.target.max })}
          min={r.target.min}
          max={r.target.max}
          low={r.targetBand.low}
          high={r.targetBand.high}
          value={r.value}
          decimals={r.target.decimals}
        />
      </div>
      {r.rounded ? <p className="hint" style={{ marginTop: 10 }}>{t.slipRounded}</p> : null}
      <p className="source">
        {t.slipSourceLabel}:{" "}
        {r.sources.map((source, index) => (
          <span key={source.url}>
            {index > 0 ? " · " : ""}
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.label}
            </a>
          </span>
        ))}
        {" · "}
        {formatMessage(t.slipChecked, { date: CHECKED_ON })}
      </p>
      {rechecked.length > 0 ? (
        <div className="recheck">
          <span className="flag">
            {rechecked.length === 1
              ? formatMessage(t.slipRecheckTagOne, { name: rechecked[0].name })
              : formatMessage(t.slipRecheckTagMany, {
                  names: rechecked.map((scale) => scale.name).join(" and "),
                })}
          </span>
          <p className="recheck-note">{t.slipRecheckNote}</p>
        </div>
      ) : null}
    </div>
  );
}

function FailView({ f, t }: { f: ConversionFail; t: UiStrings }) {
  const message =
    f.reason === "format"
      ? t.errFormat
      : f.reason === "range"
        ? formatMessage(t.errRange, { name: f.name, min: f.min, max: f.max })
        : formatMessage(t.errBelowTable, { name: f.name, floor: f.floor });
  return (
    <div className="slip">
      <p className="err" role="alert">
        {message}
      </p>
    </div>
  );
}

export default function ScoreConverter({ t }: { t: UiStrings }) {
  const [sourceTest, setSourceTest] = useState<TestId>(OPENING.source);
  const [score, setScore] = useState<string>(OPENING.score);
  const [targetTest, setTargetTest] = useState<TestId>(OPENING.target);
  // The answer is tied to the exact inputs it was computed from. After the
  // first run it follows the inputs; empty any input and the slip stands down,
  // so a stale slip can never present itself as the current answer.
  type Answer = { r: Conversion; source: TestId; score: string; target: TestId };
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [hasRun, setHasRun] = useState(false);
  const [nudged, setNudged] = useState(false);
  const scoreRef = useRef<HTMLInputElement>(null);

  const typed = score.trim().length > 0;
  const state: "idle" | "success" | "error" =
    answer === null ? "idle" : answer.r.ok ? "success" : "error";

  // The two scales are always different: picking the one already in the
  // other slot swaps them, so no dead "PTE → PTE" choice ever sits there.
  function chooseSource(next: TestId) {
    if (next === targetTest) setTargetTest(next === "ielts" ? "pte" : "ielts");
    setSourceTest(next);
  }
  function chooseTarget(next: TestId) {
    if (next === sourceTest) setSourceTest(next === "ielts" ? "pte" : "ielts");
    setTargetTest(next);
  }

  function run() {
    if (!typed) {
      setNudged(true);
      scoreRef.current?.focus();
      return;
    }
    setNudged(false);
    const r = convert(sourceTest, score, targetTest);
    setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest });
    setHasRun(true);
    // The site's own events: one task_start and, when it lands, one
    // task_complete per conversion.
    track("task_start");
    if (r.ok) track("task_complete");
  }

  // After a run the answer follows the inputs: change a scale or the score
  // and the slip recomputes; empty the score and it stands down. A change
  // that leaves the typed score without a valid answer — out of the new
  // scale's range, or below a table's floor — stands the slip down too:
  // there is no result for these inputs to keep, and the range warning
  // belongs to the next Convert press, not to a select move.
  useEffect(() => {
    if (!hasRun || !typed) {
      setAnswer(null);
      return;
    }
    const r = convert(sourceTest, score, targetTest);
    if (!r.ok) {
      setAnswer(null);
      return;
    }
    setAnswer({
      r,
      source: sourceTest,
      score: score.trim(),
      target: targetTest,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasRun, sourceTest, score, targetTest]);

  return (
    <form
      id="converter"
      className="tool"
      noValidate
      data-capability="score-converter"
      data-operation="tool-spec"
      data-state={state}
      onSubmit={(event) => {
        event.preventDefault();
        run();
      }}
    >
      <div className="row">
        <div className="field">
          <label htmlFor="cv-source">{t.sourceTestLabel}</label>
          <select
            id="cv-source"
            data-tool-input="source-test"
            aria-label={t.sourceTestAria}
            value={sourceTest}
            onChange={(event) => chooseSource(event.target.value as TestId)}
          >
            {TEST_ORDER.map((id) => (
              <option key={id} value={id}>
                {SCALES[id].name} ({SCALES[id].min}–{SCALES[id].max})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cv-score">{t.scoreLabel}</label>
          <input
            id="cv-score"
            ref={scoreRef}
            data-tool-input="score"
            type="number"
            inputMode="decimal"
            step="any"
            placeholder={t.scorePlaceholder}
            aria-label={t.scoreAria}
            value={score}
            onChange={(event) => setScore(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="cv-target">{t.targetTestLabel}</label>
          <select
            id="cv-target"
            data-tool-input="target-test"
            aria-label={t.targetTestAria}
            value={targetTest}
            onChange={(event) => chooseTarget(event.target.value as TestId)}
          >
            {TEST_ORDER.map((id) => (
              <option key={id} value={id}>
                {SCALES[id].name} ({SCALES[id].min}–{SCALES[id].max})
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="tool-foot capability-actions">
        <button
          type="submit"
          className="primary"
          data-jtbd-action="convert-score"
          aria-disabled={!typed}
          onClick={(event) => {
            if (!typed) {
              event.preventDefault();
              setNudged(true);
              scoreRef.current?.focus();
            }
          }}
        >
          {typed ? t.convertReady : t.convertPending}
        </button>
        <p className="hint">{t.slipPrivacy}</p>
      </div>
      <div data-tool-output aria-live="polite">
        {answer === null ? (
          nudged && !typed ? (
            <p className="err" role="status">
              {t.errEmpty}
            </p>
          ) : null
        ) : answer.r.ok ? (
          <SlipView r={answer.r} t={t} />
        ) : (
          <FailView f={answer.r} t={t} />
        )}
      </div>
    </form>
  );
}
