// TOEFL to IELTS (owner-requested): the page exists because ETS changed the
// scale. A drawn timeline stages the change with real dates; the two tables
// answer the two scales a visitor can hold — the printed 0–120 value
// (labelled pre-2026, never presented as a current score) and the current
// 1–6 scale. Both are read off ETS's own published tables.
import { CHECKED_ON, SCALES } from "@/lib/scores";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { Photo } from "./Photo";
import ScoreConverter from "./ScoreConverter";
import { renderRich } from "./rich";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = {
  id: string;
  title?: string;
  body?: string;
  items?: Item[];
  photo?: { src: string; alt: string; caption?: string };
};

// ETS research report Table B1, read backwards: each current 1–6 score and
// the IELTS band it carries. Band 3 has no published IELTS row — the empty
// cell is ETS's own gap, not this site's.
const ONE_TO_SIX: [string, string][] = [
  ["6.0", "8.0"],
  ["5.5", "7.5"],
  ["5.0", "7.0"],
  ["4.5", "6.5"],
  ["4.0", "6.0"],
  ["3.5", "5.5"],
  ["3.0", "No published IELTS row"],
  ["2.5", "5.0"],
  ["2.0", "4.5"],
  ["1.5", "4.0"],
];

const STOPS = [
  { left: "12%", when: "Before 21 January 2026", what: "Scored on the 0–120 scale only" },
  { left: "50%", when: "21 January 2026", what: "ETS moves TOEFL iBT to 1–6 in half-point steps" },
  { left: "88%", when: "For two years after", what: "Reports also print the comparable 0–120 value" },
];

function ScaleTimeline() {
  return (
    <figure className="timeline">
      <div className="rail" aria-hidden="true">
        {STOPS.map((stop) => (
          <span key={stop.left} style={{ left: stop.left }} />
        ))}
      </div>
      <div className="stops">
        {STOPS.map((stop) => (
          <p key={stop.when}>
            <strong>{stop.when}</strong> {stop.what}
          </p>
        ))}
      </div>
    </figure>
  );
}

function ToeflSection({ section }: { section: Section }) {
  if (section.id === "scale-change") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <ScaleTimeline />
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "toefl-table") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <BandTable scaleId="toefl" />
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "one-to-six") {
    const scale = SCALES.toefl;
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <div className="table-card">
            <table className="data">
              <caption>
                TOEFL iBT score (current 1–6 scale) and IELTS band —{" "}
                <a href={scale.sourceUrl} target="_blank" rel="noreferrer">
                  {scale.sourceLinkLabel}
                </a>
                {", "}
                <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>.
              </caption>
              <thead>
                <tr>
                  <th scope="col">TOEFL iBT (1–6){" "}</th>
                  <th scope="col">IELTS band{" "}</th>
                </tr>
              </thead>
              <tbody>
                {ONE_TO_SIX.map(([score, band]) => (
                  <tr key={score}>
                    <th scope="row" data-label="TOEFL iBT (1–6)">
                      {score}{" "}
                    </th>
                    <td data-label="IELTS band">{band}{" "}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      </section>
    );
  }
  const rows = (
    <ul className="src-list">
      {(section.items ?? []).map((item) => (
        <li key={item.title} className="src-item">
          <h3>{item.title}{" "}</h3>
          <p>{renderRich(item.body)}{" "}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="band" id={section.id}>
      <div className="container">
        {section.photo ? (
          <div className="split-73">
            <div className="doc-col">
              <h2>{section.title}{" "}</h2>
              {rows}
            </div>
            <Photo src={section.photo.src} alt={section.photo.alt} caption={section.photo.caption} />
          </div>
        ) : (
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            {rows}
          </div>
        )}
      </div>
    </section>
  );
}

export default function ToeflToIeltsConversionPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections as unknown as Section[];
  const ctas = content.ctas ?? [];
  const primary = ctas.find((cta) => cta.primary) ?? null;
  const quiet = ctas.filter((cta) => !cta.primary);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage stage-slim">
            <div className="container">
              <div className="doc-col doc-left">
                <h1>{content.h1}{" "}</h1>
                <p className="lede">{renderRich(content.heroText)}{" "}</p>
                <div className="section-actions">
                  {primary ? (
                    <a className="btn-primary" href={primary.href}>
                      {primary.label}
                    </a>
                  ) : null}
                  {quiet.map((cta) => (
                    <a key={cta.href} className="quiet-link" href={cta.href}>
                      {cta.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* The instant converter, the owner-requested tool variant: the
              main tool preset to this page's own direction, TOEFL→IELTS, so
              the visitor converts here instead of walking to the home tool.
              The form itself carries id="converter" — the stage's CTA anchors
              to it. It server-renders idle like the home tool (owner
              decision 2026-12-02). */}
          <section className="band">
            <div className="container">
              <ScoreConverter t={t} defaultFrom="toefl" defaultTo="ielts" />
            </div>
          </section>

          {sections.map((section) => (
            <ToeflSection key={section.id} section={section} />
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
