// Shared blocks for the score-table pages: the published band tables are
// generated straight from lib/scores, so a page can never print a row the
// engine does not convert by, and a plain section renderer for the doc-style
// pages (/how-conversions-work/ and the test pages' narrative halves).

import type { ReactNode } from "react";
import { BANDS, CHECKED_ON, SCALES } from "@/lib/scores";
import type { TestId } from "@/lib/scores";
import type { PageSection } from "@/lib/content";
import { Photo } from "./Photo";
import { renderRich } from "./rich";

export function BandTable({
  test,
  caption,
  note,
}: {
  test: TestId;
  caption: string;
  note?: string;
}) {
  const scale = SCALES[test];
  const rows = BANDS[test];
  const floor = Math.min(...rows.map((r) => r.low));
  const top = Math.max(...rows.map((r) => r.high));
  return (
    <figure className="table-card">
      <div className="table-scroll">
        <table className="doc-table">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">{scale.name} score</th>
              <th scope="col">IELTS band</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.band}>
                <td data-label={`${scale.name} score`}>
                  {r.low === r.high ? String(r.low) : `${r.low}–${r.high}`}
                </td>
                <td data-label="IELTS band">{r.band.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        Source:{" "}
        <a href={scale.sourceUrl} target="_blank" rel="noopener noreferrer">
          {scale.sourceLinkLabel}
        </a>
        , checked <time dateTime={CHECKED_ON}>{CHECKED_ON}</time>. The published
        table runs from {floor} to {top}.{note ? ` ${note}` : ""}
      </figcaption>
    </figure>
  );
}

export function DocSections({
  sections,
  tables,
}: {
  sections: PageSection[];
  tables?: Record<string, ReactNode>;
}) {
  return (
    <>
      {sections.map((s) => (
        <section key={s.id} id={s.id}>
          {s.title ? (
            <h2>
              {renderRich(s.title)}{" "}
            </h2>
          ) : null}
          {s.body ? (
            <p>
              {renderRich(s.body)}{" "}
            </p>
          ) : null}
          {tables && tables[s.id]}
          {s.steps ? (
            <ol className="steps">
              {s.steps.map((st) => (
                <li key={st.title}>
                  <strong>{st.title}</strong>
                  <span> — {renderRich(st.body)}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {s.items ? (
            <ul className="source-list">
              {s.items.map((it) => (
                <li key={it.title}>
                  <strong>{it.title}</strong>
                  <span> — {renderRich(it.body)}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {s.table ? (
            <figure className="table-card">
              <div className="table-scroll">
                <table className="doc-table">
                  {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {s.table.columns.map((col) => (
                        <th key={col} scope="col">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((r, i) => (
                      <tr key={i}>
                        {r.cells.map((cell, j) => (
                          <td key={j} data-label={s.table?.columns[j]}>
                            {renderRich(cell)}{" "}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </figure>
          ) : null}
          {s.image ? (
            <div className="doc-figure">
              <Photo src={s.image.src} alt={s.image.alt} caption={s.image.caption} />
            </div>
          ) : null}
        </section>
      ))}
    </>
  );
}
