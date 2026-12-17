// TOEFL to IELTS (owner-requested): the page exists because ETS changed the
// scale. A drawn timeline stages the change with real dates; the two tables
// answer the two scales a visitor can hold — the printed 0–120 value
// (labelled pre-2026, never presented as a current score) and the current
// 1–6 scale. Both are read off ETS's own published tables.
import { CHECKED_ON, SCALES } from "@/lib/scores";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = {
  id: string;
  /** How the items list is laid out: "steps" is the numbered single-column
      row (worked example), "verdict" is a card-free list (gaps); unset is
      the two-column card grid (sources). Post-launch route-7 A17 + A30. */
  layout?: "steps" | "verdict";
  title?: string;
  body?: string;
  items?: Item[];
  /** "one-to-six" renders the 1–6 ↔ IELTS table from the research report. */
  table?: "one-to-six";
  /** Renders the 2026 scale-change timeline figure full-width below the prose. */
  timeline?: boolean;
  cta?: { label: string; href: string };
  photo?: { src: string; alt: string; caption?: string };
  /** A code-drawn scale strip that shows what the prose says. */
  figure?: { label: string; segs: { b: string; small: string }[] };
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
  { left: "88%", when: "From early 2028", what: "Reports carry the 1–6 band alone" },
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

// Route-7 text-run: a code-drawn scale strip (the tables page's ruler kit)
// so a prose stretch has something the eye can land on.
function ScaleFigure({ figure }: { figure: NonNullable<Section["figure"]> }) {
  return (
    <div className="scale-strip" role="img" aria-label={figure.label}>
      {figure.segs.map((seg) => (
        <span key={seg.b + seg.small} className="scale-seg">
          <b>{seg.b}</b>
          <small>{seg.small}</small>
        </span>
      ))}
    </div>
  );
}

function ToeflSection({ section }: { section: Section }) {
  if (section.timeline) {
    const inner = (
      <>
        <h2>{section.title}</h2>
        {(section.body ?? "").split("\n\n").filter((part) => part.trim().length > 0).map((part) => (
          <p className="section-intro" key={part.slice(0, 32)}>
            {renderRich(part)}
          </p>
        ))}
      </>
    );
    return (
      <section className="band" id={section.id}>
        <div className="container">
          {section.photo ? (
            <div className="split-73">
              <div className="doc-col">{inner}</div>
              <Photo src={section.photo.src} alt={section.photo.alt} caption={section.photo.caption} />
            </div>
          ) : (
            <div className="doc-col">{inner}</div>
          )}
          <ScaleTimeline />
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
  if (section.table === "one-to-six") {
    const scale = SCALES.toefl;
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <div>
              {(section.body ?? "").split("\n\n").filter((part) => part.trim().length > 0).map((part) => (
                <p className="section-intro" key={part.slice(0, 32)}>
                  {renderRich(part)}{" "}
                </p>
              ))}
            </div>
            <div className="table-card">
            <table className="data">
              <caption>
                TOEFL iBT score (current 1–6 scale) and IELTS band:{" "}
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
  const body = section.body ?? "";
  const paragraphs = body.split("\n\n").filter((part) => part.trim().length > 0);
  // Post-launch route-7 (A17 + A30): the three item sections used to share
  // one equal-card grid, whose long rows read as a wall. Each now takes its
  // own scannable structure from the site's shared list kit: the worked
  // example reads as numbered steps, the gaps rows run card-free, and only
  // sources keeps the card grid.
  const listClass =
    section.layout === "steps"
      ? "src-list src-list-one"
      : section.layout === "verdict"
        ? "verdict-list"
        : "src-list";
  const rows = (
    <ul className={listClass}>
      {(section.items ?? []).map((item) => (
        <li
          key={item.title}
          className={listClass === "verdict-list" ? undefined : "src-item"}
        >
          <h3>{item.title}{" "}</h3>
          <p>{renderRich(item.body)}{" "}</p>
        </li>
      ))}
    </ul>
  );
  const inner = (
    <>
      <h2>{section.title}{" "}</h2>
      {paragraphs.map((part) => (
        <p key={part.slice(0, 32)}>{renderRich(part)}{" "}</p>
      ))}
      {section.figure ? <ScaleFigure figure={section.figure} /> : null}
      {rows}
      {section.cta ? (
        <div className="section-actions">
          <a className="btn-primary" href={section.cta.href}>
            {section.cta.label}
          </a>
        </div>
      ) : null}
    </>
  );
  return (
    <section className="band" id={section.id}>
      <div className="container">
        {section.photo ? (
          <div className="split-73">
            <div className="doc-col">{inner}</div>
            <Photo src={section.photo.src} alt={section.photo.alt} caption={section.photo.caption} />
          </div>
        ) : (
          <div className="doc-col">{inner}</div>
        )}
      </div>
    </section>
  );
}

export default function ToeflToIeltsConversionPage({ content, config }: NativeRouteProps) {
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
