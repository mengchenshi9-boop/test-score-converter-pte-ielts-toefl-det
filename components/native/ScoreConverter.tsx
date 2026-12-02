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

// Every input opens filled with the first acceptance sample's values, so the
// opening example runs on the first click of the button.
// SSR ships the converter idle: empty score input, no answer, no slip in the
// markup (QA B31/B32). The example inputs live in the acceptance samples.

function fmtValue(value: number, decimals: number): string {
  return decimals > 0 ? value.toFixed(1) : String(Math.round(value));
}

function percent(value: number, min: number, max: number): number {
  const span = max - min;
  const pct = ((value - min) / span) * 100;
  return Math.min(100, Math.max(0, pct));
}

// The plan's tool-event props (prd.md §5): which two scales, which direction —
// never the score itself, never the answer text, no visitor identity.
function directionProps(source: TestId, target: TestId): EventProps {
  return { from_test: source, to_test: target, direction: `${source}_${target}` };
}

// A legal score: a number on the source scale's own published range. The plan
// fires task_start at the moment the visitor's typing or editing lands on one.
function isLegalScore(raw: string, test: TestId): boolean {
  const value = Number(raw);
  return (
    raw.trim() !== "" &&
    Number.isFinite(value) &&
    value >= SCALES[test].min &&
    value <= SCALES[test].max
  );
}

// The engine's own rejection, as the funnel's short reason code.
function refusalReason(f: ConversionFail): string {
  return f.reason === "format" ? "format" : f.reason === "range" ? "out_of_range" : "below_table";
}

// The slip's band sentence, shared by the slip and the copied result text.
function bandSentenceFor(r: ConversionOk, t: UiStrings): string {
  return r.source.id === "ielts"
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
      });
}

// The sourced result as plain text — what 「Copy result」 puts on the
// clipboard. This tool's product is the sourced answer, so the plan counts
// copying it as the export.
function resultText(r: ConversionOk, t: UiStrings): string {
  return [
    formatMessage(t.slipCopyLine, {
      from: r.source.name,
      score: fmtValue(r.sourceValue, r.source.decimals),
      to: r.target.name,
      equivalent: r.display,
    }),
    bandSentenceFor(r, t),
    `${t.slipSourceLabel}: ${r.sources.map((source) => source.label).join(" · ")} · ${formatMessage(t.slipChecked, { date: CHECKED_ON })}`,
  ].join("\n");
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API unavailable or refused: the textarea fallback keeps the
    // export working on older browsers too.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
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

function SlipView({
  r,
  t,
  attemptId,
  onExport,
}: {
  r: ConversionOk;
  t: UiStrings;
  attemptId: string | null;
  onExport: () => void;
}) {
  const rechecked = recheckedScales(r);
  const bandSentence = bandSentenceFor(r, t);
  return (
    <div className="slip">
      <p className="slip-title">{t.slipTitle}</p>
      <div className="equiv">
        <span className="num">{r.display}</span>
        <span className="of">{formatMessage(t.slipEquivalent, { name: r.target.name })}</span>
      </div>
      <p className="band-line">{bandSentence}</p>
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
      <CopyResultButton r={r} t={t} attemptId={attemptId} onExport={onExport} />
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

// 「Copy result」: the plan's success-state export. Pressing it copies the
// sourced result text, reports the export event through the one helper, and
// flips the button's own label to 「Copied」 so the press has a visible
// success state (P26).
function CopyResultButton({
  r,
  t,
  attemptId,
  onExport,
}: {
  r: ConversionOk;
  t: UiStrings;
  attemptId: string | null;
  onExport: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );
  return (
    <button
      type="button"
      className="copy-result"
      data-tool-action="copy-result"
      onClick={() => {
        void copyText(resultText(r, t)).then((ok) => {
          if (!ok) return;
          const props: EventProps = { direction: `${r.source.id}_${r.target.id}` };
          if (attemptId) props.attempt_id = attemptId;
          track("export", props);
          onExport();
          setCopied(true);
          if (timerRef.current !== null) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => setCopied(false), 2400);
        });
      }}
    >
      {copied ? t.copied : t.copyResult}
    </button>
  );
}

export default function ScoreConverter({ t }: { t: UiStrings }) {
  const [sourceTest, setSourceTest] = useState<TestId>("pte");
  const [score, setScore] = useState<string>("");
  const [targetTest, setTargetTest] = useState<TestId>("ielts");
  // Press-driven: the slip appears only after the visitor presses Convert
  // score (QA B31/D01). SSR ships the converter idle — empty score input, no
  // answer, no slip in the server HTML — so a first-time visitor can always
  // tell what they asked for from what the page put there. The example inputs
  // live in the acceptance samples, never in the markup.
  type Answer = { r: Conversion; source: TestId; score: string; target: TestId; attemptId: string | null };
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [nudged, setNudged] = useState(false);
  // True for one beat after Convert is pressed, so the press has a visible
  // processing state before the slip commits (P26; owner B1/B2/B25/B29).
  const [busy, setBusy] = useState(false);
  const commitTimer = useRef<number | null>(null);
  // Whether the visitor has typed a score of their own. While the field still
  // holds the number the page opened with, a scale move that turns it into an
  // out-of-range answer stands the slip down instead of showing the rejection:
  // the visitor has not chosen that number, so the slip waits for their input.
  // Once they have typed, every answer — result or rejection — is terminal.
    const scoreRef = useRef<HTMLInputElement>(null);

  // The plan's tool events (prd.md §5), fired through lib/track's one helper
  // at the moment each happens. One visitor-produced conversion is one
  // attempt: an in-memory id (no cookie, no device store) groups its
  // task_start from the task_complete or task_error it lands on. The page's
  // own opening example fires nothing, and no prop ever carries the score.
  const attemptRef = useRef<{ id: string; startedAt: number; completed: boolean; errored: boolean } | null>(null);
  const startsRef = useRef(0);
    // tool_job (owner-accounts.md, "Events"): once per finished attempt, told at
  // the visitor's first action after its result or failure — what they did
  // next, how the job ended and how long it took. It carries no score and
  // nothing else the visitor gave.
  const jobRef = useRef<{
    outcome: "ok" | "error" | "stopped";
    reason?: string;
    ms: number;
    reported: boolean;
  } | null>(null);

  function reportJob(next: "download" | "adjust" | "retry" | "another" | "leave") {
    const job = jobRef.current;
    if (!job || job.reported) return;
    job.reported = true;
    const props: EventProps = { next, outcome: job.outcome, lane: "device" };
    if (job.outcome === "error" && job.reason) props.reason = job.reason;
    if (job.outcome !== "stopped") props.ms = job.ms;
    track("tool_job", props);
  }

  function startAttempt(source: TestId, target: TestId) {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    const attempt = {
      id: Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""),
      startedAt: Date.now(),
      completed: false,
      errored: false,
    };
    attemptRef.current = attempt;
    startsRef.current += 1;
    const props = directionProps(source, target);
    props.attempt_id = attempt.id;
    // The page load's first start fires plainly; starting again on the same
    // page (a new score or a new direction) is marked as a retry.
    if (startsRef.current > 1) props.retry = true;
    track("task_start", props);
  }

  // task_complete: the sourced equivalent is on screen for this attempt
  // (has_source is always true — a refusal is not a completion).
  function completeAttempt(source: TestId, target: TestId) {
    const attempt = attemptRef.current;
    if (!attempt || attempt.completed) return;
    attempt.completed = true;
    const props = directionProps(source, target);
    props.has_source = true;
    props.attempt_id = attempt.id;
    track("task_complete", props);
    // The attempt's job is done: its follow-up action reports it.
    jobRef.current = { outcome: "ok", ms: Date.now() - attempt.startedAt, reported: false };
  }

  // task_error: the attempt landed on the engine's own rejection, once.
  function refuseAttempt(source: TestId, target: TestId, reason: string) {
    const attempt = attemptRef.current;
    if (!attempt || attempt.completed || attempt.errored) return;
    attempt.errored = true;
    const props = directionProps(source, target);
    props.reason = reason;
    props.attempt_id = attempt.id;
    track("task_error", props);
    // A failed job is still a job: its follow-up action reports the same
    // short reason code task_error carried.
    jobRef.current = { outcome: "error", reason, ms: Date.now() - attempt.startedAt, reported: false };
  }

  const typed = score.trim().length > 0;
  const state: "idle" | "success" | "error" =
    answer === null ? "idle" : answer.r.ok ? "success" : "error";

  // Same scale in both slots is a visitor choice: it never rewrites either
  // select (QA B32) — the identity note under the row explains, the entered
  // score stays, and pressing Convert reads an identity answer on the right
  // scale. A direction change on a legal score is the visitor starting that
  // conversion, so it opens the attempt the same way typing does.
  function chooseSource(next: TestId) {
    // A setting change is the finished job's first follow-up action.
    reportJob("adjust");
    // QA B32: a select never rewrites the other select. Picking the same
    // scale on both sides keeps both selections and the typed score; the
    // identity note under the row explains instead.
    setSourceTest(next);
    if (isLegalScore(score, next)) startAttempt(next, targetTest);
  }
  function chooseTarget(next: TestId) {
    // A setting change is the finished job's first follow-up action.
    reportJob("adjust");
    // QA B32: picking target = source must never rewrite the source select
    // or discard the entered score. Both selects keep their values; the
    // identity note under the row explains instead.
    setTargetTest(next);
    if (isLegalScore(score, sourceTest)) startAttempt(sourceTest, next);
  }

  // Unmount: never leave a pending commit timer behind.
  useEffect(() => () => {
    if (commitTimer.current !== null) window.clearTimeout(commitTimer.current);
  }, []);

  // Pressed -> processing -> result (P26; owner B1/B2/B25/B29): the press
  // shows a busy button and a status line for one beat, then the slip
  // commits. The computation is instant; the beat only lets the pressed
  // state paint, it does not delay the result.
  function run() {
    if (!score.trim()) {
      setNudged(true);
      scoreRef.current?.focus();
      return;
    }
    setNudged(false);
    if (!attemptRef.current && isLegalScore(score, sourceTest)) {
      startAttempt(sourceTest, targetTest);
    }
    setBusy(true);
    if (commitTimer.current !== null) window.clearTimeout(commitTimer.current);
    commitTimer.current = window.setTimeout(() => {
      commitTimer.current = null;
      setBusy(false);
      commit();
    }, 300);
  }

  function commit() {
    if (!typed) {
      setNudged(true);
      scoreRef.current?.focus();
      return;
    }
    setNudged(false);
    // A press with the inputs unchanged since the answer on screen is the
    // finished job's first follow-up action: the same input run again.
    reportJob("retry");
    const r = convert(sourceTest, score, targetTest);
    // The input handlers open the attempt the moment the visitor lands on a
    // legal score; the press opens one too if none is live (a safety net),
    // then the answer now on screen closes it: completion, or the refusal.
    if (!attemptRef.current && isLegalScore(score, sourceTest)) startAttempt(sourceTest, targetTest);
    setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest, attemptId: attemptRef.current?.id ?? null });
    if (r.ok) completeAttempt(sourceTest, targetTest);
    else refuseAttempt(sourceTest, targetTest, refusalReason(r));
  }

  // After the first paint the answer follows the inputs: type a score and the
  // slip recomputes in place — into the engine's own rejection as well, which
  // is a terminal state, never a stand-down (an out-of-range score must land
  // on "Enter a score between 10 and 90", not on a card that waits forever).
  // Empty the score and the slip stands down: no input, no answer. And while
  // the field still holds the page's own opening number, a scale move
  // recomputes only into a still-good answer — see scoreTouched above.

  // Leaving before any follow-up action ends the job as 「leave」 (sent with
  // sendBeacon from pagehide); an attempt still open with no result or
  // refusal at all is 「stopped」.
  useEffect(() => {
    const onHide = () => {
      const job = jobRef.current;
      if (job && !job.reported) {
        reportJob("leave");
        return;
      }
      const attempt = attemptRef.current;
      if (attempt && !attempt.completed && !attempt.errored) {
        track("tool_job", { next: "leave", outcome: "stopped", lane: "device" });
      }
    };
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
            type="number"
            inputMode="decimal"
            step="any"
            placeholder={t.scorePlaceholder}
            aria-label={t.scoreAria}
            value={score}
            onChange={(event) => {
              // Typing other input after a finished attempt is that job's
              // first follow-up action: report it, then open the new attempt.
              reportJob("another");
              setScore(event.target.value);
              // task_start: the visitor just typed or edited into a legal
              // score — the plan's start moment, not the button press.
              if (isLegalScore(event.target.value, sourceTest)) startAttempt(sourceTest, targetTest);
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
          aria-disabled={!typed}
          aria-busy={busy || undefined}
          onClick={(event) => {
            if (!typed) {
              event.preventDefault();
              setNudged(true);
              scoreRef.current?.focus();
            }
          }}
        >
          {busy ? t.convertWorking : typed ? t.convertReady : t.convertPending}
        </button>
        <p className="hint">{t.slipPrivacy}</p>
      </div>
      <div data-tool-output aria-live="polite">
            {sourceTest === targetTest ? (
              <p className="same-note" role="status">
                You already have a {SCALES[sourceTest].name} score — pick a different target scale.
              </p>
            ) : null}
            {busy ? (
              <p className="working-line" role="status">{t.convertWorking}</p>
            ) : null}
            {!busy && !answer ? (
              <p className="output-note">Your equivalent appears here once you convert.</p>
            ) : null}
        {answer === null ? (
          nudged && !typed ? (
            <p className="err" role="status">
              {t.errEmpty}
            </p>
          ) : null
        ) : answer.r.ok ? (
          <SlipView r={answer.r} t={t} attemptId={answer.attemptId} onExport={() => reportJob("download")} />
        ) : (
          <FailView f={answer.r} t={t} />
        )}
      </div>
    </form>
  );
}
