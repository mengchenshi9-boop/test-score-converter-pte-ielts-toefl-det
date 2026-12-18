// PTE–IELTS concordance (tool_adjacent): Pearson's official PTE Academic →
// IELTS table in full, the direction the searcher for "pte ielts concordance"
// asks for. The table renders live from lib/scores — the same July 2025 rows
// the converter reads — with the range on the left and the IELTS band it
// concords to on the right. The tool itself lives in one place — the site's
// converter page (the home route); the `converter` section below is a call to
// action into it, not an embedded copy of the tool.
import { BANDS, CHECKED_ON, SCALES } from "@/lib/scores";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type PhotoSpec = { src: string; alt: string; caption?: string };
type Section = {
  id: string;
  title?: string;
  body?: string;
  items?: Item[];
  steps?: Item[];
  photo?: PhotoSpec;
  cta?: { label: string; href: string };
  granularity?: { lead: string; items: string[] };
  sources?: { title?: string; body?: string; items?: Item[]; photo?: PhotoSpec };
};

// The concordance itself, read in the page's direction: a PTE range on the
// left, the IELTS band Pearson concords it to on the right. Same rows, same
// source and check date as the converter's answer slip.
function PteConcordanceTable() {
  const scale = SCALES.pte;
  const rows = BANDS.pte;
  return (
    <div className="table-card">
      <table className="data">
        <caption>
          PTE Academic score and IELTS band:{" "}
          <a href={scale.sourceUrl} target="_blank" rel="noreferrer">
            {scale.sourceLinkLabel}
          </a>
          {", "}
          <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>.
        </caption>
        <thead>
          <tr>
            <th scope="col">PTE Academic score </th>
            <th scope="col">IELTS band </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.band}>
              <th scope="row" data-label="PTE Academic score">
                {row.low === row.high ? `${row.low}` : `${row.low}–${row.high}`}{" "}
              </th>
              <td data-label="IELTS band">{row.display ?? row.band.toFixed(1)}{" "}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The same concordance read the other direction: an IELTS band on the left,
// the PTE range it concords to, and the figure the converter answers with.
// Live from lib/scores, like the score-to-band table above it.
function BandRangeTable() {
  const scale = SCALES.pte;
  return (
    <div className="table-card">
      <table className="data">
        <caption>
          IELTS band and the PTE Academic range it concords to, same rows as
          the table above,{" "}
          <a href={scale.sourceUrl} target="_blank" rel="noreferrer">
            {scale.sourceLinkLabel}
          </a>
          {", "}
          <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>.
        </caption>
        <thead>
          <tr>
            <th scope="col">IELTS band </th>
            <th scope="col">PTE Academic range </th>
            <th scope="col">The converter answers </th>
          </tr>
        </thead>
        <tbody>
          {BANDS.pte.map((row) => (
            <tr key={row.band}>
              <th scope="row" data-label="IELTS band">
                {row.display ?? row.band.toFixed(1)}{" "}
              </th>
              <td data-label="PTE Academic range">
                {row.low === row.high ? `${row.low}` : `${row.low}–${row.high}`}
              </td>
              <td data-label="The converter answers">{row.low}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function paragraphs(text: string): string[] {
  return text.split("\n\n");
}

function PteSection({ section }: { section: Section }) {
  if (section.id === "the-official-table") {
    const paras = paragraphs(section.body ?? "");
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <p className="section-intro">{renderRich(paras[0] ?? "")}{" "}</p>
            <PteConcordanceTable />
          </div>
          {paras.slice(1).map((para) => (
            <p key={para.slice(0, 24)}>{renderRich(para)}{" "}</p>
          ))}
        </div>
      </section>
    );
  }
  if (section.id === "converter") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
          {section.cta ? (
            <div className="section-actions">
              <a className="btn-primary" href={section.cta.href}>
                {section.cta.label}
              </a>
            </div>
          ) : null}
          <ul className="src-list src-list-one">
            {(section.items ?? []).map((item) => (
              <li key={item.title} className="src-item">
                <h3>{item.title}{" "}</h3>
                <p>{renderRich(item.body)}{" "}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }
  if (section.id === "how-conversions-work") {
    // Merged in from the retired /how-conversions-work page: the three-step
    // method as the sequence it is, each limit a scannable row, then the
    // sources block with its own photograph — the way the old page laid it out.
    const src = section.sources;
    const paras = paragraphs(section.body ?? "");
    return (
      <section className="band" id={section.id}>
        <div className="container">
          {section.photo ? (
            // A26 (route-9 column-void): the photo leads as a full-width strip
            // above the long text instead of sitting in a 3fr column beside
            // 1093px of text with 691px of empty column below it.
            <>
              <div className="by-test-photo">
                <Photo
                  src={section.photo.src}
                  alt={section.photo.alt}
                  caption={section.photo.caption}
                  sizes="(max-width: 900px) 92vw, 1096px"
                />
              </div>
              <div className="doc-col">
                <h2>{section.title}{" "}</h2>
                {paras[0] ? (
                  <p className="section-intro">{renderRich(paras[0])}{" "}</p>
                ) : null}
                {section.granularity ? (
                  <div className="gran-block">
                    <p className="gran-lead">{renderRich(section.granularity.lead)}{" "}</p>
                    <ul className="gran-list">
                      {section.granularity.items.map((entry) => (
                        <li key={entry}>{entry}{" "}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {paras.slice(1).map((para) => (
                  <p key={para.slice(0, 24)}>{renderRich(para)}{" "}</p>
                ))}
                {section.steps?.length ? (
                  <ol className="order-steps">
                    {section.steps.map((step) => (
                      <li key={step.title}>
                        <strong>{step.title}.</strong> {renderRich(step.body)}{" "}
                      </li>
                    ))}
                  </ol>
                ) : null}
                {section.items?.length ? (
                  <ul className="src-list src-list-one">
                    {section.items.map((item) => (
                      <li key={item.title} className="src-item">
                        <h3>{item.title}{" "}</h3>
                        <p>{renderRich(item.body)}{" "}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </>
          ) : null}
          {src ? (
            <div className="split-73">
              <div className="doc-col">
                <h3>{src.title}{" "}</h3>
                {src.body ? (
                  <p className="section-intro">{renderRich(src.body)}{" "}</p>
                ) : null}
                <ul className="src-list src-list-one">
                  {(src.items ?? []).map((item) => (
                    <li key={item.title} className="src-item">
                      <h4>{item.title}{" "}</h4>
                      <p>{renderRich(item.body)}{" "}</p>
                    </li>
                  ))}
                </ul>
              </div>
              {src.photo ? (
                <Photo src={src.photo.src} alt={src.photo.alt} caption={src.photo.caption} />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    );
  }
  if (section.id === "direct-answers") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <ul className="verdict-list">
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
  if (section.id === "comparison-table") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
          <BandRangeTable />
        </div>
      </section>
    );
  }
  if (section.id === "how-this-page-fits") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <div className="doc-col">
            <h2>{section.title}{" "}</h2>
            {paragraphs(section.body ?? "").map((para) => (
              <p key={para.slice(0, 24)}>{renderRich(para)}{" "}</p>
            ))}
            <ul className="test-rows">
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
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          {paragraphs(section.body ?? "").map((para) => (
            <p key={para.slice(0, 24)}>{renderRich(para)}{" "}</p>
          ))}
          {(section.items ?? []).length ? (
            <ul className="src-list src-list-one">
              {(section.items ?? []).map((item) => (
                <li key={item.title} className="src-item">
                  <h3>{item.title}{" "}</h3>
                  <p>{renderRich(item.body)}{" "}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export default function PteIeltsConcordancePage({ content, config }: NativeRouteProps) {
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
            <PteSection key={section.id} section={section} />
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

          <section className="band" id="closing">
            <div className="container doc-col">
              <p className="section-intro">That is the whole concordance: the converter turns it into your number in one step.</p>
              <div className="section-actions">
                <a className="btn-primary" href="#converter">Type your score</a>
              </div>
            </div>
          </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
