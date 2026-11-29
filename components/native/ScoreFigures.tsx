// Drawn figure for the data-sources section: the concordance excerpt the
// section talks about, rendered as a real table from lib/scores' published
// rows — a photograph cannot show a number being read across two scales,
// and the tool's own data is the evidence.

import { BANDS, CHECKED_ON, SCALES } from "@/lib/scores";

const EXCERPT_BANDS: number[] = [8, 7.5, 7, 6.5, 6];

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
        Checked <time dateTime={CHECKED_ON}>{CHECKED_ON}</time> against the full{" "}
        <a href={SCALES.pte.sourceUrl} target="_blank" rel="noopener noreferrer">
          July 2025 concordance study (PDF)
        </a>
        .
      </figcaption>
    </figure>
  );
}
