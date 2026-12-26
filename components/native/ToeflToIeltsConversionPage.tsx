// TOEFL to IELTS (owner-requested orq_rdblz844mv): the page exists because ETS
// changed the scale. Two visible, separately captioned tables answer the two
// scales a visitor can hold, decided by the TEST DATE, never the report print
// date:
//   • Old scale — tests taken before 21 January 2026, a 0–120 total, read
//     directly off ETS RR-25-02 Table 8.
//   • New scale — tests taken on or after 21 January 2026, the official 1–6
//     scale, read off ETS's score scale update page.
// The rows below are this page's own page-local data, read off those two
// published sources; they are not the shared engine rows in lib/scores (which
// serve the home-page converter and other pages).
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = {
  id: string;
  /** How the items list is laid out: "steps" is the numbered single-column
      row (worked example), "verdict" is a card-free list (gaps); unset is
      the two-column card grid (sources). */
  layout?: "steps" | "verdict";
  title?: string;
  body?: string;
  items?: Item[];
  /** "old-scale" renders the RR-25-02 Table 8 table; "one-to-six" renders
      the official 1–6 table from the score scale update page. Named
      scaleTable, not table: the content sanitizer treats section.table as
      a caption+rows object and would mangle a string tag. */
  scaleTable?: "old-scale" | "one-to-six";
  /** Renders the 2026 scale-change timeline figure full-width below the prose. */
  timeline?: boolean;
  cta?: { label: string; href: string };
  photo?: { src: string; alt: string; caption?: string };
  /** A code-drawn scale strip that shows what the prose says. */
  figure?: { label: string; segs: { b: string; small: string }[] };
};

const CHECKED = "2026-12-23";
const OLD_SOURCE_URL =
  "https://www.cn.ets.org/content/dam/ets-org/china/pdfs/toefl/RR-25-02.pdf#page=16";
const NEW_SOURCE_URL =
  "https://www.ets.org/toefl/institutions/ibt/score-scale-update.html";
const NO_ROW_OLD = "No published equivalent";
const NO_ROW_NEW = "No published direct row";

// ETS RR-25-02 Table 8, as published: TOEFL iBT 0–120 total against IELTS
// band, for tests taken before 21 January 2026. 0–13 has no row in the
// source — the gap is ETS's, not this site's, and no result is invented.
const OLD_SCALE_ROWS: [string, string][] = [
  ["0–13", NO_ROW_OLD],
  ["14–25", "4.0"],
  ["26–36", "4.5"],
  ["37–50", "5.0"],
  ["51–66", "5.5"],
  ["67–80", "6.0"],
  ["81–90", "6.5"],
  ["91–99", "7.0"],
  ["100–107", "7.5"],
  ["108–114", "8.0"],
  ["115–119", "8.5"],
  ["120", "9.0"],
];

// ETS score scale update page, TOEFL Total column, as published: the official
// 1–6 scale against IELTS band, for tests taken on or after 21 January 2026.
// Scores 1 and 3 have no published direct row; 6 backs a range, 8.0–9.0,
// not a single band.
const ONE_TO_SIX_ROWS: [string, string][] = [
  ["1", NO_ROW_NEW],
  ["1.5", "4.0"],
  ["2", "4.5"],
  ["2.5", "5.0"],
  ["3", NO_ROW_NEW],
  ["3.5", "5.5"],
  ["4", "6.0"],
  ["4.5", "6.5"],
  ["5", "7.0"],
  ["5.5", "7.5"],
  ["6", "8.0–9.0 (not unique: a range)"],
];

// Page-local lookups for the worked examples, computed from the two row
// tables above. Scoped to this component; never touches lib/scores.
function oldScaleBand(total: number): string {
  if (total <= 13) return NO_ROW_OLD;
  if (total <= 25) return "4.0";
  if (total <= 36) return "4.5";
  if (total <= 50) return "5.0";
  if (total <= 66) return "5.5";
  if (total <= 80) return "6.0";
  if (total <= 90) return "6.5";
  if (total <= 99) return "7.0";
  if (total <= 107) return "7.5";
  if (total <= 114) return "8.0";
  if (total <= 119) return "8.5";
  return "9.0";
}

function newScaleBand(score: number): string {
  if (score < 1.5) return NO_ROW_NEW;
  if (score < 3) return ["4.0", "4.5", "5.0"][Math.round((score - 1.5) * 2)];
  if (score < 3.5) return NO_ROW_NEW;
  if (score < 4) return "5.5";
  if (score < 4.5) return "6.0";
  if (score < 5) return "6.5";
  if (score < 5.5) return "7.0";
  if (score < 6) return "7.5";
  return "8.0–9.0 (a range, not a single band)";
}

const EXAMPLES: { scale: string; input: string; answer: string }[] = [
  { scale: "Old scale · test before 21 January 2026", input: "TOEFL 50 (0–120)", answer: oldScaleBand(50) },
  { scale: "Old scale · test before 21 January 2026", input: "TOEFL 100 (0–120)", answer: oldScaleBand(100) },
  { scale: "New scale · test on or after 21 January 2026", input: "TOEFL 5 (1–6)", answer: newScaleBand(5) },
  { scale: "New scale · test on or after 21 January 2026", input: "TOEFL 5.5 (1–6)", answer: newScaleBand(5.5) },
  { scale: "New scale · test on or after 21 January 2026", input: "TOEFL 6 (1–6)", answer: newScaleBand(6) },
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

function paragraphsOf(body: string | undefined): string[] {
  return (body ?? "").split("\n\n").filter((part) => part.trim().length > 0);
}

function ConversionTable({ kind }: { kind: "old-scale" | "one-to-six" }) {
  const old = kind === "old-scale";
  const rows = old ? OLD_SCALE_ROWS : ONE_TO_SIX_ROWS;
  return (
    <div className="table-card">
      <table className="data">
        <caption>
          {old ? (
            <>
              TOEFL iBT total (0–120) to IELTS band — for tests taken before 21 January 2026.
              Source:{" "}
              <a href={OLD_SOURCE_URL} target="_blank" rel="noreferrer">
                ETS RR-25-02 Table 8
              </a>
              , <time dateTime={CHECKED}>checked {CHECKED}</time>.
            </>
          ) : (
            <>
              TOEFL iBT total (1–6) to IELTS band — for tests taken on or after 21 January 2026.
              Source:{" "}
              <a href={NEW_SOURCE_URL} target="_blank" rel="noreferrer">
                ETS, TOEFL iBT score scale update (TOEFL Total column)
              </a>
              , <time dateTime={CHECKED}>checked {CHECKED}</time>.
            </>
          )}
        </caption>
        <thead>
          <tr>
            <th scope="col">{old ? "TOEFL iBT total (0–120)" : "TOEFL iBT (1–6)"}</th>
            <th scope="col">IELTS band</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([score, band]) => (
            <tr key={score}>
              <th scope="row" data-label={old ? "TOEFL iBT total (0–120)" : "TOEFL iBT (1–6)"}>
                {score}
              </th>
              <td data-label="IELTS band">{band}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToeflSection({ section }: { section: Section }) {
  if (section.timeline) {
    const inner = (
      <>
        <h2>{section.title}</h2>
        {paragraphsOf(section.body).map((part) => (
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
  if (section.scaleTable === "old-scale" || section.scaleTable === "one-to-six") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}</h2>
          <div className="table-split">
            <div>
              {paragraphsOf(section.body).map((part) => (
                <p className="section-intro" key={part.slice(0, 32)}>
                  {renderRich(part)}
                </p>
              ))}
            </div>
            <ConversionTable kind={section.scaleTable} />
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "worked-example") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}</h2>
          <div className="doc-col">
            {paragraphsOf(section.body).map((part) => (
              <p key={part.slice(0, 32)}>{renderRich(part)}</p>
            ))}
            <div className="table-card">
              <table className="data">
                <caption>
                  Worked examples, read off the two tables above (test date decides which one
                  applies). Checked on this page against the rows as published.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Scale and test date</th>
                    <th scope="col">Score</th>
                    <th scope="col">IELTS band</th>
                  </tr>
                </thead>
                <tbody>
                  {EXAMPLES.map((ex) => (
                    <tr key={ex.input}>
                      <th scope="row" data-label="Scale and test date">{ex.scale}</th>
                      <td data-label="Score">{ex.input}</td>
                      <td data-label="IELTS band">{ex.answer}</td>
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
  const paragraphs = paragraphsOf(section.body);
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
          <h3>{item.title}</h3>
          <p>{renderRich(item.body)}</p>
        </li>
      ))}
    </ul>
  );
  const inner = (
    <>
      <h2>{section.title}</h2>
      {paragraphs.map((part) => (
        <p key={part.slice(0, 32)}>{renderRich(part)}</p>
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
                <h1>{content.h1}</h1>
                <p className="lede">{renderRich(content.heroText)}</p>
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
                      <dt>{entry.question}</dt>
                      <dd>{renderRich(entry.answer)}</dd>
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
