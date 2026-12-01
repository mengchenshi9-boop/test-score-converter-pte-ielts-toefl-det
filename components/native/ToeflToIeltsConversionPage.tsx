// The TOEFL-first converter page: the same score-slip desk as the home page
// with the converter preset to the one direction this page answers (TOEFL iBT
// → IELTS), then the full concordance table read off the site's own verified
// dataset (lib/scores), every row carrying its official source and the date.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ScoreConverter from "./ScoreConverter";
import { renderRich } from "./rich";
import { uiStringsFor, formatMessage, type UiStrings } from "@/lib/ui-strings";
import { BANDS, CHECKED_ON, SCALES } from "@/lib/scores";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; items?: Item[] };

// The page's opening direction is the worked example the copy walks through
// (TOEFL iBT 100 → IELTS 7.0) — the same values as the tool's acceptance
// sample. Server and browser both compute it from lib/scores' published
// tables, so the first paint already carries the sourced answer.
const OPENING = { source: "toefl" as const, score: "100", target: "ielts" as const };

// The exact ETS page every TOEFL row was read from (lib/scores cites it).
const TOEFL_COMPARISON_URL = "https://www.ets.org/toefl/score-users/ibt/compare-scores.html";

function ConcordanceTable({ t }: { t: UiStrings }) {
  return (
    <div className="table-card">
      <table className="data">
        <thead>
          <tr>
            <th scope="col">{t.toeflTableColToefl}{" "}</th>
            <th scope="col">{t.toeflTableColIelts}{" "}</th>
            <th scope="col">{t.toeflTableColChecked}{" "}</th>
          </tr>
        </thead>
        <tbody>
          {BANDS.toefl.map((row) => (
            <tr key={row.band}>
              {/* The band's range is the row header, and each row links the
                  ETS page its mapping was read from, so the checked date has
                  its official source beside it on every row. */}
              <th scope="row" data-label={t.toeflTableColToefl}>
                <a href={TOEFL_COMPARISON_URL} target="_blank" rel="noreferrer">
                  {row.low}–{row.high}{" "}
                </a>
              </th>
              <td data-label={t.toeflTableColIelts}>{row.band.toFixed(1)}{" "}</td>
              <td data-label={t.toeflTableColChecked}>
                <time dateTime={CHECKED_ON}>{CHECKED_ON}</time>{" "}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {SCALES.toefl.recheck ? (
        <div className="recheck">
          <span className="flag">
            {formatMessage(t.slipRecheckTagOne, { name: SCALES.toefl.name })}
          </span>
          <p className="recheck-note">{t.slipRecheckNote}</p>
        </div>
      ) : null}
    </div>
  );
}

function ToeflSection({ section, t }: { section: Section; t: UiStrings }) {
  if (section.id === "table") {
    // The copy promises the complete mapping below its words: the site's own
    // verified dataset renders here in full, not an excerpt.
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
          </div>
          <ConcordanceTable t={t} />
        </div>
      </section>
    );
  }
  if (section.id === "how-to-use" && section.items?.length) {
    // Three numbered steps: the sequence the copy states.
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            {section.body ? <p>{renderRich(section.body)}{" "}</p> : null}
            <ol className="steps">
              {section.items.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}{" "}</strong>
                  <p>{renderRich(item.body)}{" "}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "caveats" && section.items?.length) {
    // One honest limit per panel, the way the comparison page answers
    // "what each test suits".
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
          <ul className="test-cards">
            {section.items.map((item) => (
              <li key={item.title}>
                <h3>{item.title}{" "}</h3>
                <p>{renderRich(item.body)}{" "}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          {section.body ? <p>{renderRich(section.body)}{" "}</p> : null}
          {(section.items ?? []).map((item) => (
            <div key={item.title}>
              <p>
                <strong>{item.title}{" "}</strong>
              </p>
              <p>{renderRich(item.body)}{" "}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ToeflToIeltsConversionPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections as unknown as Section[];
  const ctas = content.ctas ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          {/* Tool-first, the home page's composition: the converter sits
              under the h1 preset to this page's direction, so a phone's first
              screen opens on the tool and the loop fits one desktop screen. */}
          <div className="stage stage-slim">
            <div className="container">
              <div className="stage-main">
                <h1>{content.h1}{" "}</h1>
                <ScoreConverter t={t} opening={OPENING} />
                <p className="lede">{renderRich(content.heroText)}{" "}</p>
                <div className="section-actions">
                  {ctas.map((cta) => (
                    <a
                      key={cta.href}
                      className={cta.primary ? "btn-primary" : "quiet-link"}
                      href={cta.href}
                    >
                      {cta.label}{" "}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {sections.map((section) => (
            <ToeflSection key={section.id} section={section} t={t} />
          ))}

          {content.faq?.length ? (
            <section className="band" id="faq">
              <div className="container">
                <dl className="faq">
                  {content.faq.map((entry) => (
                    <div key={entry.question}>
                      <dt>{entry.question}{" "}</dt>
                      <dd>{renderRich(entry.answer)}{" "}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
