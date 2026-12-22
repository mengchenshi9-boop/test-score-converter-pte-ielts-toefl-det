"use client";

// The converter: the score input, one brass button, and the score slip the
// answer arrives on. Everything is computed in this page from lib/scores'
// published tables — nothing is sent anywhere. The DOM hooks (data-tool-input,
// data-jtbd-action, data-tool-output, data-state) are the contract QA drives.
//
// States (owner principle P26), each visibly distinct:
//   idle   — empty field, no prefilled sample, no result: the output slot
//            carries the short guidance line in place (never disappears);
//   busy   — the button shows its spinner and working label while the
//            published tables are read (~700 ms), a role=status line names
//            the stage; the result lands the moment the window closes;
//   success / error — the slip or the engine's own rejection.
//
// The two test scales live in a "More options" row below the answer slot:
// the first screen before input is the score field and the button alone
// (owner request orq_rcd918w92r). Picking the test the score is already on
// is answered honestly — an identity slip, never a rewritten select
// (owner decision 2026-12-02).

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
import { attemptId, track, trackWait } from "@/lib/track";

// The published-table read the owner timed at ~700 ms. The busy state spans
// exactly this window; no added wait on top, and the answer lands as soon as
// it closes.
const WORK_MS = 700;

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
  // The slip's own download (owner request orq_ro4eshmkul, P27): a finished
  // conversion can be saved as a text file, and the download itself lands in
  // the site's event log like the conversion behind it — the visitor key
  // travels, the score never does (props name the pair, not the number).
  const [saved, setSaved] = useState(false);

  async function downloadResult() {
    const lines = [
      "Score conversion: " + r.source.name + " to " + r.target.name,
      "Entered score: " + fmtValue(r.sourceValue, r.source.decimals) + " (" + r.source.name + ")",
      "Equivalent: " + r.display,
      "Published band read: " + r.pivotBand.toFixed(1),
      r.sources.map((source) => source.label + ": " + source.url).join("\n"),
      "Tables checked: " + CHECKED_ON,
      "Saved " + new Date().toISOString() + " from the browser; the score is never sent anywhere.",
    ];
    const blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    // Report the export and let the POST land before the click: the download
    // can hand the page over the instant it starts, and an event merely
    // queued then races the unload and loses (QA saw an export go missing
    // that way twice). trackWait keeps the page here until the request is
    // sent (keepalive), at most 1.5s, so an offline visitor still gets the
    // file.
    await trackWait("export", {
      tool: "score-converter",
      direction: r.source.id + "_" + r.target.id,
      attempt_id: attemptId(),
    });
    const link = document.createElement("a");
    link.href = url;
    link.download = "conversion-" + r.source.id + "-to-" + r.target.id + ".txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setSaved(true);
  }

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
      <p className="hint" style={{ marginTop: 10 }}>{t.slipPlanningHint}</p>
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
      <div className="slip-actions">
        <button
          type="button"
          className="slip-download"
          data-tool-action="download-result"
          onClick={downloadResult}
        >
          {saved ? t.slipDownloadSaved : t.slipDownload}
        </button>
      </div>
    </div>
  );
}

function FailView({ f, t }: { f: ConversionFail; t: UiStrings }) {
  const message =
    f.reason === "format"
      ? t.errFormat
      : f.reason === "range"
        ? formatMessage(t.errRange, { name: f.name, min: f.min, max: f.max })
        : f.reason === "gap"
          ? // The publisher's own gap: ETS pairs no IELTS row with TOEFL band 3,
            // so the refusal names the score range the table skips — never the
            // target's floor, which would read as "IELTS scores below 0".
            formatMessage(t.errGap, { name: SCALES[f.from].name, low: f.min, high: f.max })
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

export default function ScoreConverter({ t }: { t: UiStrings }) {
  const [sourceTest, setSourceTest] = useState<TestId>("pte");
  const [score, setScore] = useState("");
  const [targetTest, setTargetTest] = useState<TestId>("ielts");
  // The slip always answers the inputs on screen. It opens standing down:
  // empty field, no prefilled sample, no result before the visitor's own
  // press (owner decision 2026-12-02) — the output slot carries the short
  // guidance line instead, in place.
  type Answer = { r: Conversion; source: TestId; score: string; target: TestId };
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [nudged, setNudged] = useState(false);
  const [busy, setBusy] = useState(false);
  // The return-visit prompt (growth strat-2026-12-07-c1d22972): one quiet
  // line below the result slip, shown only once a press has converted —
  // never on the idle screen, never on a failure, never instead of the slip.
  const [hasConverted, setHasConverted] = useState(false);
  // The trust line's real count (orq_rdaka5a1ji): fetched once on mount from
  // the site's own events log. A missed or failed read simply leaves the
  // count out — the number shown is the recorded one or none at all.
  const [results7d, setResults7d] = useState<number | null>(null);
  const scoreRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);
  // The delayed read takes the inputs as they are when the window closes, so
  // a quick change mid-read is answered, never overwritten by an older press.
  const latest = useRef({ sourceTest, score, targetTest });
  latest.current = { sourceTest, score, targetTest };
  // task_start names the attempt's first start only; a later start in the
  // same page load carries retry:true (the events contract).
  const startedRef = useRef(false);

  const typed = score.trim().length > 0;
  const state: "idle" | "busy" | "success" | "error" =
    busy ? "busy" : answer === null ? "idle" : answer.r.ok ? "success" : "error";

  // The owner's data view (P27): each finished job is reported once, at the
  // visitor's first action after its result or failure landed — adjust (they
  // edit an input), retry (they convert again) or leave (pagehide).
  type Job = { outcome: "ok" | "error"; reason: string; ms: number };
  const pendingJob = useRef<Job | null>(null);

  function emitJob(next: "adjust" | "retry" | "leave") {
    const job = pendingJob.current;
    if (!job) return;
    pendingJob.current = null;
    track("tool_job", {
      tool: "score-converter",
      outcome: job.outcome,
      reason: job.reason,
      ms: job.ms,
      next,
    });
  }

  function adjust() {
    if (answer) emitJob("adjust");
  }

  function failReason(r: ConversionFail): string {
    return r.reason === "format" ? "format" : r.reason === "range" ? "out_of_range" : "below_table";
  }

  function run() {
    if (!typed) {
      setNudged(true);
      scoreRef.current?.focus();
      return;
    }
    setNudged(false);
    emitJob("retry"); // the visitor converts again: the previous job ends here
    if (busy) return; // this press is already being answered
    setBusy(true);
    const { sourceTest: from, targetTest: to } = latest.current;
    // The site's own events: one task_start at the press (a later start in
    // this attempt carries retry:true), one task_complete when the answer
    // lands — the backend record of every visitor-driven conversion (props
    // name the tool, the pair and the attempt, never the score).
    track("task_start", {
      tool: "score-converter",
      from_test: from,
      to_test: to,
      direction: from + "_" + to,
      attempt_id: attemptId(),
      ...(startedRef.current ? { retry: true } : {}),
    });
    startedRef.current = true;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const cur = latest.current;
      const r = convert(cur.sourceTest, cur.score, cur.targetTest);
      setAnswer({ r, source: cur.sourceTest, score: cur.score.trim(), target: cur.targetTest });
      setBusy(false);
      if (!r.ok) {
        // P27: a failed core action leaves a backend record too, with a short
        // reason code of the site's own — never the score itself. A failed
        // attempt ends in task_error, not task_complete.
        track("task_error", {
          reason: failReason(r),
          from_test: cur.sourceTest,
          to_test: cur.targetTest,
          direction: cur.sourceTest + "_" + cur.targetTest,
          attempt_id: attemptId(),
        });
        pendingJob.current = { outcome: "error", reason: failReason(r), ms: WORK_MS };
      } else {
        pendingJob.current = { outcome: "ok", reason: "converted", ms: WORK_MS };
        setHasConverted(true);
        // The answer has landed: the task's backend record, carrying the same
        // attempt_id its task_start did.
        track("task_complete", {
          tool: "score-converter",
          from_test: cur.sourceTest,
          to_test: cur.targetTest,
          direction: cur.sourceTest + "_" + cur.targetTest,
          has_source: true,
          attempt_id: attemptId(),
        });
      }
    }, WORK_MS);
  }

  // After the first press the answer follows the inputs: type a score and the
  // slip recomputes in place. A change that makes the pending answer invalid
  // (the test selects moved, the score now sits outside the new test's
  // published range) stands the slip down to the guidance line — an edit of
  // the inputs is not a failure, and the visitor's next press answers it.
  // Empty the score and the slip stands down the same way, in place. While
  // the tables are being read the live recompute stands aside, so the busy
  // window ends on the answer to the press, not an older edit.
  useEffect(() => {
    if (busy) return;
    if (score.trim().length === 0) {
      setAnswer(null);
      return;
    }
    const r = convert(sourceTest, score, targetTest);
    if (!r.ok) {
      // A failed press sets a deliberate terminal error answer; the live
      // recompute keeps it while the inputs still match, and stands down
      // only answers an edit has made stale.
      setAnswer((prev) =>
        prev && !prev.r.ok &&
        prev.source === sourceTest && prev.score === score.trim() &&
        prev.target === targetTest
          ? prev
          : null,
      );
      return;
    }
    setAnswer({ r, source: sourceTest, score: score.trim(), target: targetTest });
  }, [busy, sourceTest, score, targetTest]);

  // A job still open when the visitor leaves is reported as "leave" (P27).
  useEffect(() => {
    const onHide = () => emitJob("leave");
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, []);

  // The trust line's count, read once from the site's own stats endpoint.
  useEffect(() => {
    let alive = true;
    fetch("/api/_site/stats")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: unknown) => {
          if (
            alive &&
            data &&
            typeof data === "object" &&
            typeof (data as { results7d?: unknown }).results7d === "number"
          ) {
            setResults7d((data as { results7d: number }).results7d);
          }
        },
        () => {},
      );
    return () => {
      alive = false;
    };
  }, []);

  // No dangling window when the page goes away.
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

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
      <div className="row row-entry">
        <div className={nudged && !typed ? "field field-error" : "field"}>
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
            aria-invalid={nudged && !typed ? "true" : undefined}
            value={score}
            onChange={(event) => {
              adjust();
              setScore(event.target.value);
            }}
          />
        </div>
      </div>
      <div className="tool-foot capability-actions">
        <button
          type="submit"
          className="primary"
          data-tool-primary="convert-score"
          data-jtbd-action="convert-score"
          data-busy={busy ? "true" : undefined}
          aria-busy={busy ? "true" : undefined}
          aria-disabled={!typed}
          onClick={(event) => {
            if (!typed) {
              event.preventDefault();
              setNudged(true);
              scoreRef.current?.focus();
            }
          }}
        >
          {busy ? <span className="btn-spin" aria-hidden="true" /> : null}
          <span>{busy ? t.convertWorking : typed ? t.convertReady : t.convertPending}</span>
        </button>
        <p className="hint">{t.slipPrivacy}</p>
      </div>
      <div data-tool-output aria-live="polite">
        {busy ? (
          <p className="busy-note" role="status">
            {t.convertBusyStatus}
          </p>
        ) : answer === null ? (
          <p className={nudged && !typed ? "err" : "idle-note"} role="status">
            {t.errEmpty}
          </p>
        ) : answer.r.ok ? (
          <>
            <SlipView r={answer.r} t={t} />
            {hasConverted ? (
              <p className="bookmark-note">{t.slipBookmark}</p>
            ) : null}
          </>
        ) : (
          <FailView f={answer.r} t={t} />
        )}
      </div>
      {/* Trust line beside the offer (orq_rdaka5a1ji): the free terms with
          their refund-and-cancel answer, plus the real result count when the
          site's own events log has answered — never an invented number. */}
      <p className="tool-trust">
        {t.trustFree}
        {results7d !== null
          ? " " + formatMessage(t.trustResults7d, { count: results7d })
          : ""}
      </p>
      {/* Collapsed by default (orq_rcd918w92r): before the visitor types, the
          first screen carries only the score input and the primary button. */}
      <details className="tool-more">
        <summary className="tool-more-label">{t.moreOptionsLabel}</summary>
        <div className="tool-more-row">
          <div className="field">
            <label htmlFor="cv-source">{t.sourceTestLabel}</label>
            <select
              id="cv-source"
              data-tool-input="source-test"
              aria-label={t.sourceTestAria}
              value={sourceTest}
              onChange={(event) => {
                adjust();
                setSourceTest(event.target.value as TestId);
              }}
            >
              {/* Name only: the slip's caption carries the range, and option
                  lists read into the first screen's word budget (orq_rcd918w92r). */}
              {TEST_ORDER.map((id) => (
                <option key={id} value={id}>
                  {SCALES[id].name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cv-target">{t.targetTestLabel}</label>
            <select
              id="cv-target"
              data-tool-input="target-test"
              aria-label={t.targetTestAria}
              value={targetTest}
              onChange={(event) => {
                adjust();
                setTargetTest(event.target.value as TestId);
              }}
            >
              {TEST_ORDER.map((id) => (
                <option key={id} value={id}>
                  {SCALES[id].name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </details>
    </form>
  );
}
