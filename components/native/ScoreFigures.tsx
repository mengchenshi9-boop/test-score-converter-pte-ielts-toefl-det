// Drawn figures for the home page: the two papers on the desk (a printed
// PTE score report and the application form beside it) and the concordance
// excerpt the data-sources section talks about. Both are drawn in code from
// lib/scores' published tables — a photograph cannot show a number being
// read across two scales, and the tool's own data is the evidence.

import { BANDS, CHECKED_ON, SCALES, convert } from "@/lib/scores";

const EXCERPT_BANDS: number[] = [8, 7.5, 7, 6.5, 6];

export function ScoreReportFigure() {
  // The real conversion behind the drawing: what PTE 79 reads as on the
  // IELTS scale, from the same tables the tool computes with.
  const result = convert("pte", "79", "ielts");
  const band = result.ok ? result.display : "?";
  return (
    <figure className="report-fig">
      <div className="papers">
        <div className="paper paper-report">
          <p className="paper-head">PTE Academic</p>
          <p className="paper-sub">Official score report</p>
          <p className="paper-num">79</p>
          <p className="paper-cap">Overall band score</p>
        </div>
        <div className="paper paper-form">
          <p className="paper-head">Application form</p>
          <div className="paper-row">
            <span>Test</span>
            <span>IELTS Academic</span>
          </div>
          <div className="paper-row">
            <span>Overall band</span>
            <span className="paper-entry">{band}</span>
          </div>
        </div>
      </div>
      <figcaption>
        A printed PTE Academic score report showing 79, and the equivalent
        IELTS band {band} written in on the application form beside it.
      </figcaption>
    </figure>
  );
}

export function ConcordanceExcerpt() {
  const rows = BANDS.pte.filter((row) => EXCERPT_BANDS.includes(row.band));
  return (
    <figure className="concord-fig">
      <div className="table-card concord-card">
        <table className="data concord-table">
          <caption>The Pearson concordance rows this converter reads, middle bands</caption>
          <thead>
            <tr>
              <th scope="col">IELTS band</th>
              <th scope="col">PTE Academic score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.band}>
                <td data-label="IELTS band">{row.band.toFixed(1)}</td>
                <td data-label="PTE Academic score">
                  {row.low}–{row.high}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption>
        Source: Pearson plc concordance report, July 2025 update,{" "}
        <a href={SCALES.pte.sourceUrl} target="_blank" rel="noopener noreferrer">
          {SCALES.pte.sourceLinkLabel}
        </a>
        , checked <time dateTime={CHECKED_ON}>{CHECKED_ON}</time>.
      </figcaption>
    </figure>
  );
}
