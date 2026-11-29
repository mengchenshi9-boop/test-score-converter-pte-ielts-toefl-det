// One published comparison table, rendered live from lib/scores — the same
// rows the converter reads, so the tables page can never drift from the tool.
// First column is a real row header (the IELTS band) so each row reads as one
// attributed fact; the caption carries the publisher and the check date.
import { BANDS, CHECKED_ON, SCALES, type TestId } from "@/lib/scores";

export function BandTable({ scaleId }: { scaleId: TestId }) {
  const scale = SCALES[scaleId];
  const rangeLabel = scale.scaleTag
    ? `${scale.name} score (${scale.scaleTag})`
    : `${scale.name} score`;
  return (
    <div className="table-card">
      <table className="data">
        <caption>
          IELTS band and {rangeLabel} —{" "}
          <a href={scale.sourceUrl} target="_blank" rel="noreferrer">
            {scale.sourceLinkLabel}
          </a>
          {", "}
          <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>.
        </caption>
        <thead>
          <tr>
            <th scope="col">IELTS band{" "}</th>
            <th scope="col">{rangeLabel}{" "}</th>
          </tr>
        </thead>
        <tbody>
          {BANDS[scaleId].map((row) => (
            <tr key={row.band}>
              <th scope="row" data-label="IELTS band">
                {row.bands ? "< 4.0" : (row.display ?? row.band.toFixed(1))}{" "}
              </th>
              <td data-label={rangeLabel}>
                {row.low === row.high ? `${row.low}` : `${row.low}–${row.high}`}{" "}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
