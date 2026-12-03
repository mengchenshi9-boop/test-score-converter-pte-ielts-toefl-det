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
import { track, type EventProps } from "@/lib/track";

// The converter ships idle: an empty score field, no prefilled number, and no
// slip before the visitor presses Convert (owner decision, run_f9d91acf-a0e —
// a server-rendered success slip presented a result the visitor never asked
// for, and it broke the site's own checks that read the initial state).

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

// The funnel's attempt id: generated once per page load, carried by every
// task_* event (owner-accounts, Events). Short failure codes for task_error.
function makeId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function failCode(f: ConversionFail): string {
  if (f.reason === "range") return "out_of_range";
  if (f.reason === "below-table") return "below_table";
  if (f.reason === "same") return "same_test";
  return "bad_format";
}

function FailView({ f, t }: { f: ConversionFail; t: UiStrings }) {
  const message =
    f.reason === "format"
      ? t.errFormat
      : f.reason === "range"
        ? formatMessage(t.errRange, { name: f.name, min: f.min, max: f.max })
        : f.reason === "same"
          ? t.errSameTest
          : formatMessage(t.errBelowTable, { name: f.name, floor: f.floor });
  return (
    <div className="slip">
      <p className="equiv-title">{t.slipTitle}</p>
      <p className="hint equiv-hold">{t.errPendingEquivalent}</p>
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

export default function ScoreConverter({
  t,
  initialSource = "pte",
  initialTarget = "ielts",
}: {
  t: UiStrings;
  /** Each test page seeds the pair its visitors arrive with; / keeps pte→ielts. */
  initialSource?: TestId;
  initialTarget?: TestId;
}) {
  const [sourceTest, setSourceTest] = useState<TestId>(initialSource);
  const [score, setScore] = useState<string>("");
  const [targetTest, setTargetTest] = useState<TestId>(initialTarget);
  // The slip always answers the inputs on screen: every change recomputes in
  // place — whatever convert() returns, a result or its own rejection, is the
  // terminal state shown. Only an empty score field has no answer; the slip
  // stands down then, which is the state a fresh page ships in.
  type Answer = { r: Conversion; source: TestId; score: string; target: TestId };
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [nudged, setNudged] = useState(false);
  // Owner requests B1/B2/B29: a press must be visible. A short processing
  // state — busy button, live status line — runs while the slip is composed,
  // then the answer replaces it. A live edit cancels it.
  const [processing, setProcessing] = useState(false);
  const busyTimerRef = useRef<number | null>(null);
  // A select move that leaves the typed score unusable stands the slip down
  // to this quiet hint beside the selects; only a typed or submitted failure
  // is terminal. A scale move never lands the card in its error state.
  const [standdown, setStanddown] = useState<ConversionFail | null>(null);
  const scoreRef = useRef<HTMLInputElement>(null);

  // What the visitor last touched: typing a score, or moving a select.
  const lastInputRef = useRef<"score" | "select">("score");
  // The funnel: attempt id per page load; tool_job waits, armed by a terminal
  // answer, for the visitor's next action (owner-accounts, Events).
  const attemptIdRef = useRef("");
  if (attemptIdRef.current === "") attemptIdRef.current = makeId();
  const startedRef = useRef(false);
  const awaitingRef = useRef<{ outcome: "ok" | "error"; reason?: string; ms: number } | null>(null);

  const typed = score.trim().length > 0;
  const samePair = sourceTest === targetTest;
  const state: "idle" | "processing" | "success" | "error" = processing
    ? "processing"
    : answer === null
      ? "idle"
      : answer.r.ok
        ? "success"
        : "error";

  // Both slots keep exactly what the visitor picked, including a same-test
  // pair: the card stands down to the guidance line instead of silently
  // rewriting a select around them (owner decision, run_f9d91acf-a0e — the
  // old swap read the visitor's score against a test they never chose).
  function chooseSource(next: TestId) {
    lastInputRef.current = "select";
    fireJob("adjust");
    setSourceTest(next);
  }
  function chooseTarget(next: TestId) {
    lastInputRef.current = "select";
    fireJob("adjust");
    setTargetTest(next);
  }

  // The funnel's tool_job: once per job, at the first thing the visitor does
  // after a result or a failure (owner-accounts, Events).
  function fireJob(next: "adjust" | "retry" | "another" | "leave") {
    const job = awaitingRef.current;
    if (!job) return;
    awaitingRef.current = null;
    const props: EventProps = { next, outcome: job.outcome, ms: job.ms, lane: "device" };
    if (job.reason) props.reason = job.reason;
    track("tool_job", props);
  }

  function run() {
    fireJob("retry");
    // Read the field, not the state: browser autofill or a fast programmatic
    // fill can put a score in the box without a React event, and the visitor
    // pressed Convert on what they see — that is what converts.
    const raw = (scoreRef.current?.value ?? score).trim();
    if (raw.length === 0) {
      setNudged(true);
      scoreRef.current?.focus();
      return;
    }
    setNudged(false);
    if (samePair) {
      // Nothing to convert: the guidance line beside the selects is the
      // answer, and the attempt ends in task_error, never a success slip.
      setAnswer(null);
      track("task_start", startedRef.current ? { attempt_id: attemptIdRef.current, retry: true } : { attempt_id: attemptIdRef.current });
      startedRef.current = true;
      track("task_error", { attempt_id: attemptIdRef.current, reason: "same_test" });
      return;
    }
    // The site's own events: task_start (retry on later attempts), then
    // task_complete or task_error, and tool_job armed for the next action.
    track("task_start", startedRef.current ? { attempt_id: attemptIdRef.current, retry: true } : { attempt_id: attemptIdRef.current });
    startedRef.current = true;
    // Owner requests B1/B2/B29: the press shows a busy button and a status
    // line while the published tables are read, then the slip lands. A third
    // of a second reads as deliberate work without delaying the result.
    const t0 = performance.now();
    setProcessing(true);
    if (busyTimerRef.current) window.clearTimeout(busyTimerRef.current);
    busyTimerRef.current = window.setTimeout(() => {
      busyTimerRef.current = null;
      const r = convert(sourceTest, raw, targetTest);
      setProcessing(false);
      setAnswer({ r, source: sourceTest, score: raw, target: targetTest });
      const ms = Math.round(performance.now() - t0);
      if (r.ok) {
        track("task_complete", { attempt_id: attemptIdRef.current });
        awaitingRef.current = { outcome: "ok", ms };
      } else {
        track("task_error", { attempt_id: attemptIdRef.current, reason: failCode(r) });
        awaitingRef.current = { outcome: "error", reason: failCode(r), ms };
      }
    }, 340);
  }

  // After the first paint the answer follows the inputs. Typing is terminal —
  // an out-of-range score must land on "Enter a score between 10 and 90", not
  // on a card that waits forever — but a scale move (a select change) only
  // ever lands on a still-good answer: a move that leaves the typed score
  // unusable stands the slip down to the quiet hint beside the selects, never
  // into the error state. Empty the score and the slip stands down: no input,
  // no answer. The same pair stands down too, with its own guidance line.
  useEffect(() => {
    // A live edit outruns a pressed job: cancel the pending one — the
    // recomputed answer below is the one on screen (no stuck busy state).
    if (busyTimerRef.current) {
      window.clearTimeout(busyTimerRef.current);
      busyTimerRef.current = null;
      setProcessing(false);
    }
    if (samePair || score.trim().length === 0) {
      setAnswer(null);
      setStanddown(null);
      return;
    }
    const t0 = performance.now();
    const r = convert(sourceTest, score, targetTest);
    if (!r.ok && lastInputRef.current === "select") {
      setAnswer(null);
      setStanddown(r);
      return;
    }
    setStanddown(null);
    setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest });
    const ms = Math.round(performance.now() - t0);
    awaitingRef.current = r.ok ? { outcome: "ok", ms } : { outcome: "error", reason: failCode(r), ms };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceTest, score, targetTest, samePair]);

  // A page left after a result or a failure reports that job's tool_job.
  useEffect(() => {
    const onHide = () => fireJob("leave");
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
            // type="text", not "number": a number input's ARIA role is
            // spinbutton, which a generic runner looking for the score
            // textbox cannot find or type into. inputMode="decimal" keeps
            // the mobile numeric keypad. Uncontrolled (no value prop): a
            // score typed before hydration must survive React's first
            // render; run() reads the field, not state.
            type="text"
            inputMode="decimal"
            placeholder={t.scorePlaceholder}
            aria-invalid={nudged || undefined}
            aria-label={t.scoreAria}
            onChange={(event) => {
              lastInputRef.current = "score";
              fireJob("another");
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
      {samePair ? (
        <p className="field-hint" data-tool-hint="same-test">{t.errSameTest}</p>
      ) : standdown ? (
        <p className="field-hint" data-tool-hint="standdown">
          {standdown.reason === "format"
            ? t.errFormat
            : standdown.reason === "range"
              ? formatMessage(t.errRange, { name: standdown.name, min: standdown.min, max: standdown.max })
              : formatMessage(t.errBelowTable, { name: standdown.name, floor: standdown.floor })}
        </p>
      ) : null}
      <div className="tool-foot capability-actions">
        <button
          type="submit"
          className="primary"
          data-jtbd-action="convert-score"
          aria-disabled={processing || undefined}
          data-idle={!typed || undefined}
          aria-busy={processing || undefined}
          onFocus={() => {
            // A score typed before hydration lives in the field only; sync it
            // so the label, the dimming and the guard all see it.
            const field = (scoreRef.current?.value ?? "").trim();
            if (field && field !== score) setScore(field);
          }}
          onClick={(event) => {
            // Guard on the field's own value, not on state: a score can be in
            // the input before React knows about it (pre-hydration typing).
            const field = (scoreRef.current?.value ?? "").trim();
            if (!field) {
              event.preventDefault();
              setNudged(true);
              scoreRef.current?.focus();
            }
          }}
        >
          {processing ? t.convertBusy : typed ? t.convertReady : t.convertPending}
        </button>
        <p className="hint">{t.slipPrivacy}</p>
      </div>
      <div data-tool-output aria-live="polite">
        {processing ? (
          <p className="working" role="status">
            {t.convertWorking}
          </p>
        ) : answer === null ? (
          nudged && !typed ? (
            <>
              <p className="err" role="status">
                {t.errEmpty}
              </p>
              {/* Owner request B24 (orq_rjo14skpp2): alongside the error the
                 result area keeps its quiet line, so a visitor still sees
                 where the result will land; never a pre-filled result (the
                 converter ships idle; memory, run_f9d91acf). */}
              <p className="result-hint">{t.resultIdleHint}</p>
            </>
          ) : (
            // Owner request B24: the result area keeps a quiet line at idle,
            // so it never reads as vanished — without ever pre-filling a
            // result (the converter ships idle; memory, run_f9d91acf).
            <p className="result-hint">{t.resultIdleHint}</p>
          )
        ) : answer.r.ok ? (
          <SlipView r={answer.r} t={t} />
        ) : (
          <FailView f={answer.r} t={t} />
        )}
      </div>
    </form>
  );
}
