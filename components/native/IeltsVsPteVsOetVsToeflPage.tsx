// The comparison page: decide between the four tests quickly and with
// confidence. Scannable first: the scales table on a slip, each test row
// linked to its publisher so the checked date has its sources beside it. Then
// one honest difference per test (one row each, so every item scans), then the
// deciding order as plain numbered steps, then the questions. The way back to
// the converter is the opening's primary button.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type TableBlock = {
  caption?: string;
  columns: string[];
  rows: { cells: string[]; sourceUrl?: string }[];
  lastCheckedAt?: string;
};
type Section = {
  id: string;
  title?: string;
  body?: string;
  items?: Item[];
  table?: TableBlock;
  figure?: { label: string; segs: { b: string; small: string }[] };
};

// A blank line in a section body is a paragraph boundary: render each chunk
// as its own <p> so a long prose block never reads as one wall (QA page-order,
// run_2: the OET guide ran 136 words over 11 lines).
function richParas(text: string | undefined) {
  return (text ?? "")
    .split(/\n{2,}/)
    .filter((part) => part.trim().length > 0)
    .map((part, index) => (
      <p key={index}>
        {renderRich(part)}{" "}
      </p>
    ));
}

// A test card's body is 2–4 short sentences: set each as its own line so the
// card scans as separate facts instead of one 41-word wall (route-2 A8).
function sentences(text: string) {
  return text
    .split(/(?<=[.!?)])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function CompareSection({ section }: { section: Section }) {
  if (section.table) {
    const table = section.table;
    const paras = richParas(section.body);
    const tableEl = (
      <div className="table-card">
            <table className="data">
              {table.caption ? (
                <caption>
                  {table.caption}
                  {table.lastCheckedAt ? (
                    <>
                      {", "}
                      <time dateTime={table.lastCheckedAt}>checked {table.lastCheckedAt}</time>{"."}
                    </>
                  ) : null}
                </caption>
              ) : null}
              <thead>
                <tr>
                  {table.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                      {/* A trailing space keeps any linear read of the page
                          text row-major instead of gluing cells together. */}
                      {" "}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  // The test name is the row's stable id — never a join of
                  // the cells, which would leak a mixed-up fact string into
                  // the page's flight payload.
                  <tr key={row.cells[0]}>
                    {/* The first column names the row: a real row header, so
                        the row reads as one attributed fact wherever the page
                        is linearised. */}
                    <th scope="row" data-label={table.columns[0]}>
                      {row.sourceUrl ? (
                        <a href={row.sourceUrl} target="_blank" rel="noreferrer">
                          {row.cells[0]}
                        </a>
                      ) : (
                        row.cells[0]
                      )}
                      {" "}
                    </th>
                    {row.cells.slice(1).map((cell, index) => (
                      <td key={index + 1} data-label={table.columns[index + 1]}>
                        {cell}
                        {/* A trailing space keeps any linear read of the page
                            text row-major instead of gluing cells together. */}
                        {" "}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
    );
    if (paras.length > 1) {
      // A guide with several paragraphs never leaves its right half empty:
      // its own table sits beside the prose as the aside (route-2 A6, and the
      // OET stretch gets its landing point within a screen — route-2 A7).
      return (
        <section className="band" id={section.id}>
          <div className="container">
            <div className="split-73">
              <div>
                <h2>{section.title}{" "}</h2>
                {paras}
              </div>
              <aside className="table-aside">{tableEl}</aside>
            </div>
          </div>
        </section>
      );
    }
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          {paras}
          {tableEl}
        </div>
      </section>
    );
  }
  if (section.id === "by-test") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          {/* Route-2 A5: the cards lead; the photo runs full width below as
              its own strip instead of floating beside a half-empty column. */}
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
          <ul className="test-rows">
            {(section.items ?? []).map((item) => (
              <li key={item.title}>
                <h3>{item.title}{" "}</h3>
                {sentences(item.body).map((line, index) => (
                  <p key={index}>{renderRich(line)}{" "}</p>
                ))}
              </li>
            ))}
          </ul>
          <div className="by-test-photo">
            <Photo
              eager
              src="/images/four-tests-compare.png"
              alt="Rows of empty school desks; the nearest holds a test paper, an answer sheet and a yellow pencil."
              caption="One exam hall, one seat per candidate: the four tests differ in form, not in rank."
            />
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "oet-vs-ielts") {
    // Post-launch finding (route-2 A30): this section sat directly on the
    // TOEFL one as a second stack of equal cards and the pair read as
    // repeated content. Its three answers render as ruled verdict lines —
    // an accent bar per statement, no card surfaces — a third presentation
    // between the roster above and the prose-plus-scale-strip below.
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            {section.body ? richParas(section.body) : null}
            <ul className="verdict-list" aria-label={section.title}>
              {(section.items ?? []).map((item) => (
                <li key={item.title}>
                  <h3>{item.title}{" "}</h3>
                  <p>{renderRich(item.body)}{" "}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "how-to-choose" && section.body) {
    // The approved copy states the order in one sentence of three steps and
    // then closes with two notes; render the steps as the sequence it is.
    const marker = "Work in this order:";
    const at = section.body.indexOf(marker);
    const end = section.body.indexOf("Do not pick a test");
    if (at !== -1 && end > at) {
      const steps = section.body
        .slice(at + marker.length, end)
        .split(";")
        .map((step) => step.trim())
        .filter(Boolean);
      const rest = section.body.slice(end);
      return (
        <section className="band" id={section.id}>
          <div className="container split-73">
            <div>
              <h2>{section.title}{" "}</h2>
              <ol className="order-steps">
                {steps.map((step) => (
                  <li key={step}>{renderRich(step)}{" "}</li>
                ))}
              </ol>
              <p>{renderRich(rest)}{" "}</p>
            </div>
            <Photo
              src="/images/exam-hall.jpg"
              alt="Rows of single desks and green chairs set out in an examination hall."
              caption="Prepare once, then sit the one test your list names: one hall, one seat, one result."
            />
          </div>
        </section>
      );
    }
  }
  if (section.id === "det-also") {
    // The also-considering test carries its own picture: the prose that runs
    // after the four-test list needs a landing point per screen (owner
    // request orq_r5dteqt1z0).
    return (
      <section className="band" id={section.id}>
        <div className="container split-73">
          <div>
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
          </div>
          <Photo
            src="/images/classroom-writing.jpg"
            alt="A student writes in a workbook with a pencil at a classroom desk, a water bottle at hand."
            caption="The at-home option: Duolingo's test runs on any quiet desk with a browser: a real sit, a real score."
          />
        </div>
      </section>
    );
  }
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          {section.body ? richParas(section.body) : null}
          {(section.items ?? []).length ? (
            <ul className="src-list src-list-one" aria-label={section.title}>
              {section.items!.map((item) => (
                <li key={item.title} className="src-item">
                  <h3>{item.title}{" "}</h3>
                  <p>{renderRich(item.body)}{" "}</p>
                </li>
              ))}
            </ul>
          ) : null}
          {section.figure ? (
            <div className="scale-strip" role="img" aria-label={section.figure.label}>
              {section.figure.segs.map((seg) => (
                <span key={seg.b} className="scale-seg">
                  <b>{seg.b}</b>
                  <small>{seg.small}</small>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default function IeltsVsPteVsOetVsToeflPage({ content, config }: NativeRouteProps) {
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
            <div className="doc-col">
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
          <CompareSection key={section.id} section={section} />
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
