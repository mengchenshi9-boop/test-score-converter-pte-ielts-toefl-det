// The tables page (owner-requested): every published row the converter reads,
// in one place. The tables render live from lib/scores, so this page can
// never disagree with the tool; the copy around each names the publisher and
// carries the check date. Left-aligned prose shares the one content edge the
// tables use; jump links stay quiet under the primary action.
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { renderRich, renderRichBlocks } from "./rich";
import { BANDS } from "../../lib/scores";
import type { NativeRouteProps } from "./registry";

type Aside = { title: string; body: string };
type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; aside?: Aside; items?: Item[] };
const TABLE_IDS = new Set(["pte-table", "det-table", "toefl-table"]);

// Route-6 text-run (A11): the 6.5 section's prose sits beside its own
// three-row slice of the published table, rendered live from lib/scores so
// it can never disagree with the converter.
function NeighbourRows() {
  const rows = [6.0, 6.5, 7.0].map(
    (band) => BANDS.pte.find((row) => row.band === band)!
  );
  return (
    <div className="table-card">
      <table className="data">
        <caption>The published rows behind the 6.5 answer</caption>
        <thead>
          <tr>
            <th scope="col">IELTS band</th>
            <th scope="col">PTE Academic</th>
            <th scope="col">Converter answers</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.band}>
              <th scope="row">{row.band.toFixed(1)}</th>
              <td>
                {row.low}–{row.high}
              </td>
              <td>{row.low}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Route-6 text-run (A11): a code-drawn ruler of the common band ranges, so
// the prose screens between the tables have something the eye can land on.
function BandRangeStrip() {
  const rows = [5.5, 6.0, 6.5, 7.0, 7.5].map(
    (band) => BANDS.pte.find((row) => row.band === band)!
  );
  return (
    <div
      className="scale-strip"
      role="img"
      aria-label="Ruler of IELTS bands 5.5 to 7.5 against their PTE Academic ranges: 5.5 covers 39 to 46, 6.0 covers 47 to 54, 6.5 covers 55 to 62, 7.0 covers 63 to 70, 7.5 covers 71 to 78."
    >
      {rows.map((row) => (
        <span key={row.band} className="scale-seg">
          <b>{row.band.toFixed(1)}</b>
          <small>
            {row.low}–{row.high}
          </small>
        </span>
      ))}
    </div>
  );
}

function BandsSection({ section }: { section: Section }) {
  const isTable = TABLE_IDS.has(section.id);
  const scaleId = section.id.replace("-table", "") as "pte" | "det" | "toefl";
  // Route-6 text-run (A11): the IELTS 6.5 answer keeps its prose beside the
  // table rows it reads; the prose never runs alone in a half column.
  if (section.id === "ielts-6-5-to-pte") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="split-73">
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <aside className="table-aside">
              <NeighbourRows />
            </aside>
          </div>
        </div>
      </section>
    );
  }
  // Route-6 text-run (A11): the range explanation opens on the ruler that
  // shows what "a range, not a single score" means.
  if (section.id === "why-a-range") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <BandRangeStrip />
          <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
        </div>
      </section>
    );
  }
  // Route-6 desktop-column: a section's worked-example aside sits beside its
  // prose on the split kit, never stacked below it in a half-empty column;
  // section items render as the shared scannable card grid.
  const asideBlock = section.aside ? (
    <div className="mini-slip">
      <h3>{section.aside.title}{" "}</h3>
      <p>{renderRich(section.aside.body)}{" "}</p>
    </div>
  ) : null;
  const itemsBlock = section.items?.length ? (
    <ul className="src-list">
      {section.items.map((item) => (
        <li key={item.title} className="src-item">
          <h3>{item.title}{" "}</h3>
          <p>{renderRich(item.body)}{" "}</p>
        </li>
      ))}
    </ul>
  ) : null;
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <h2>{section.title}{" "}</h2>
        <div className={"table-split" + (asideBlock ? " split-73" : "")}>
          <div className="section-intro">{renderRichBlocks(section.body, undefined)}{" "}</div>
          {isTable ? (
            <>
              {itemsBlock}
              <BandTable scaleId={scaleId} />
            </>
          ) : (
            asideBlock
          )}
        </div>
      </div>
    </section>
  );
}

export default function BandsPage({ content, config }: NativeRouteProps) {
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
                  <div className="jump-links">
                    <a className="quiet-link" href="#pte-table">PTE table</a>
                    <a className="quiet-link" href="#det-table">Duolingo table</a>
                    <a className="quiet-link" href="#toefl-table">TOEFL table</a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {sections.map((section) => (
            <BandsSection key={section.id} section={section} />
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
