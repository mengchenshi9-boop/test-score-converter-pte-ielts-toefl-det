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

type ConverterOpening = { source: TestId; score: string; target: TestId };

// The home's opening values are the first acceptance sample's, so the opening
// example runs on the first click of the button. A page that answers one
// direction (the TOEFL→IELTS page) passes its own opening instead.
const OPENING: ConverterOpening = { source: "pte", score: "79", target: "ielts" };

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
        {r.source.id === "ielts"
          ? formatMessage(t.slipSourceBandIelts, {
              score: fmtValue(r.sourceValue, r.source.decimals),
              name: r.source.name,
              band: r.pivotBand.toFixed(1),
            })
          : formatMessage(t.slipSourceBand, {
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
      {r.source.id === "toefl" || r.target.id === "toefl" ? (
        <p className="hint" style={{ marginTop: 10 }}>{t.slipToeflLegacy}</p>
      ) : null}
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
      {f.from === "toefl" || f.to === "toefl" ? (
        <p className="hint" style={{ marginTop: 10 }}>{t.slipToeflLegacy}</p>
      ) : null}
      <p className="source">
        {t.slipSourceLabel}:{" "}
        {f.sources.map((source, index) => (
          <span key={source.url}>
            {index > 0 ? " · " : ""}
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.label}
            </a>
          </span>
        ))}
        {f.sources.length > 0 ? " · " : ""}
        {formatMessage(t.slipChecked, { date: CHECKED_ON })}
      </p>
    </div>
  );
}

export default function ScoreConverter({ t, opening }: { t: UiStrings; opening?: ConverterOpening }) {
  const start = opening ?? OPENING;
  const [sourceTest, setSourceTest] = useState<TestId>(start.source);
  const [score, setScore] = useState<string>(start.score);
  const [targetTest, setTargetTest] = useState<TestId>(start.target);
  // The slip always answers the inputs on screen: the opening defaults are
  // converted before the first paint (pure published data, the same answer on
  // server and client), and every later change recomputes in place — whatever
  // convert() returns, a result or its own rejection, is the terminal state
  // shown. Only an empty score field has no answer; the slip stands down then.
  type Answer = { r: Conversion; source: TestId; score: string; target: TestId };
  const [answer, setAnswer] = useState<Answer | null>(() => {
    const r = convert(start.source, start.score, start.target);
    return { r, source: start.source, score: start.score, target: start.target };
  });
  const [nudged, setNudged] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [busy, setBusy] = useState(false);
  // Whether the visitor has typed a score of their own. While the field still
  // holds the number the page opened with, a scale move that turns it into an
  // out-of-range answer stands the slip down instead of showing the rejection:
  // the visitor has not chosen that number, so the slip waits for their input.
  // Once they have typed, every answer — result or rejection — is terminal.
  const [scoreTouched, setScoreTouched] = useState(false);
  const scoreRef = useRef<HTMLInputElement>(null);
  // The site's own funnel: one in-memory attempt_id per attempt, and one
  // tool_job per job, reported at the visitor's first action after the
  // result or the failure lands. Properties name the outcome and the next
  // step — never the visitor's input.
  const startedRef = useRef(false);
  const attemptRef = useRef("");
  const liveFailRef = useRef(false);
  const jobRef = useRef<{ done: boolean; pending: null | { outcome: "ok" | "error"; ms: number } }>({
    done: false,
    pending: null,
  });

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

  function endJob(outcome: "ok" | "error", ms: number) {
    jobRef.current = { done: false, pending: { outcome, ms } };
  }
  function reportJob(next: string) {
    const job = jobRef.current;
    if (job.done || !job.pending) return;
    jobRef.current = { done: true, pending: job.pending };
    track("tool_job", { next, outcome: job.pending.outcome, ms: job.pending.ms, lane: "browser" });
  }

  function run() {
    if (!typed) {
      setNudged(true);
      scoreRef.current?.focus();
      // The press failed before an attempt could start: the score field is
      // empty. One task_error, and the job ends here too.
      track("task_error", { reason: "empty" });
      endJob("error", 0);
      return;
    }
    if (busy) return;
    setNudged(false);
    setHasRun(true);
    setBusy(true);
    liveFailRef.current = false;
    const attempt = (attemptRef.current = Math.random().toString(16).slice(2, 10));
    // The site's own events: one task_start per attempt (later starts carry
    // retry=true) and, when it lands, one task_complete or task_error with
    // the same attempt_id.
    if (startedRef.current) track("task_start", { attempt_id: attempt, retry: true });
    else {
      startedRef.current = true;
      track("task_start", { attempt_id: attempt });
    }
    // The published tables are read instantly; the working state stays on
    // screen long enough to be seen and read (the owner measured the old
    // silent gap at ~700 ms), and then the slip answers in place.
    const t0 = Date.now();
    window.setTimeout(() => {
      const r = convert(sourceTest, score, targetTest);
      setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest });
      setBusy(false);
      const ms = Date.now() - t0;
      if (r.ok) track("task_complete", { attempt_id: attempt, ms });
      else track("task_error", { attempt_id: attempt, reason: "reason" in r ? String(r.reason) : "rejected" });
      endJob(r.ok ? "ok" : "error", ms);
    }, 900);
  }

  // Report tool_job once per job, at the visitor's first action after the
  // result or the failure: an adjustment in the tool, a retry, or leaving.
  useEffect(() => {
    const onAct = (e: Event) => {
      const el = e.target as HTMLElement | null;
      if (el && typeof el.closest === "function") {
        if (el.closest("button.primary")) reportJob("retry");
        else if (el.closest(".tool")) reportJob("adjust");
        else reportJob("leave");
      } else reportJob("leave");
    };
    const onHide = () => reportJob("leave");
    window.addEventListener("pointerdown", onAct, true);
    window.addEventListener("keydown", onAct, true);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pointerdown", onAct, true);
      window.removeEventListener("keydown", onAct, true);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  // After the first paint the answer follows the inputs: type a score and the
  // slip recomputes in place — into the engine's own rejection as well, which
  // is a terminal state, never a stand-down (an out-of-range score must land
  // on "Enter a score between 10 and 90", not on a card that waits forever).
  // Empty the score and the slip stands down: no input, no answer. And while
  // the field still holds the page's own opening number, a scale move
  // recomputes only into a still-good answer — see scoreTouched above.
  useEffect(() => {
    if (score.trim().length === 0) {
      setAnswer(null);
      return;
    }
    const r = convert(sourceTest, score, targetTest);
    if (!r.ok && !scoreTouched) {
      setAnswer(null);
      return;
    }
    if (!r.ok && !liveFailRef.current) {
      // The visitor typed themselves into the engine's rejection: the core
      // action failed without a press. One task_error for it, and the job
      // ends in error here as well.
      liveFailRef.current = true;
      const failProps: Record<string, string> = {
        reason: "reason" in r ? String(r.reason) : "rejected",
      };
      if (attemptRef.current) failProps.attempt_id = attemptRef.current;
      track("task_error", failProps);
      endJob("error", 0);
    }
    setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceTest, score, targetTest, scoreTouched]);

  return (
    <form
      id="converter"
      className="tool"
      noValidate
      data-capability="score-converter"
      data-operation="tool-spec"
      data-state={state}
      data-live={hasRun ? "true" : "false"}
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
                {SCALES[id].name} ({SCALES[id].min}–{SCALES[id].max}
                {SCALES[id].scaleTag ? `, ${SCALES[id].scaleTag}` : ""})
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
            data-invalid={nudged && !typed ? "true" : undefined}
            aria-invalid={nudged && !typed ? "true" : undefined}
            value={score}
            onChange={(event) => {
              setScoreTouched(true);
              setScore(event.target.value);
            }}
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
                {SCALES[id].name} ({SCALES[id].min}–{SCALES[id].max}
                {SCALES[id].scaleTag ? `, ${SCALES[id].scaleTag}` : ""})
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
          data-busy={busy || undefined}
          aria-busy={busy || undefined}
          aria-disabled={!typed || busy ? true : undefined}
          onClick={(event) => {
            if (!typed || busy) {
              event.preventDefault();
              if (!typed) {
                setNudged(true);
                scoreRef.current?.focus();
              }
            }
          }}
        >
          {busy ? (
            <>
              <span className="busy-spinner" aria-hidden="true" />
              {t.convertWorking}
            </>
          ) : typed ? (
            t.convertReady
          ) : (
            t.convertPending
          )}
        </button>
        {busy ? (
          <p className="tool-status" role="status">
            {t.convertWorking}
          </p>
        ) : null}
        <p className="hint">{t.slipPrivacy}</p>
      </div>
      <div data-tool-output aria-live="polite">
        {answer === null ? (
          <div className="slip slip-wait" data-wait="true">
            <p className={nudged && !typed ? "err" : "hint"} role="status">
              {nudged && !typed ? t.errEmpty : t.slipAwait}
            </p>
          </div>
        ) : answer.r.ok ? (
          <SlipView r={answer.r} t={t} />
        ) : (
          <FailView f={answer.r} t={t} />
        )}
      </div>
    </form>
  );
}
