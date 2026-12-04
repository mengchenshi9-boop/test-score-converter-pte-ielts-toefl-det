// DET to IELTS (owner-requested): the chart row for any DET score, with the
// scale itself drawn underneath — the thirty-one five-point slots from 10 to
// 160, every one of which Duolingo's chart covers. The table renders live
// from lib/scores; the figure is drawn from the same rows, not an image.
import { BANDS } from "@/lib/scores";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; items?: Item[] };

function DetScaleFigure() {
  const rows = BANDS.det; // high band first; the last row is the lowest named one
  const slots = (low: number, high: number) => (high - low) / 5 + 1;
  const named = rows.reduce((sum, row) => sum + slots(row.low, row.high), 0);
  const lowest = rows[rows.length - 1];
  const unnamed = slots(10, lowest.low - 5); // 10 up to just below the named rows
  const total = named + unnamed;
  return (
    <figure className="det-scale">
      <div className="track" aria-hidden="true">
        <span
          className="seg seg-under"
          style={{ width: `${(unnamed / total) * 100}%` }}
        />
        {rows.map((row) => (
          <span
            key={row.band}
            className="seg"
            style={{ width: `${(slots(row.low, row.high) / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="scale-ends" aria-hidden="true">
        <span>10</span>
        <span>160</span>
      </div>
      <figcaption>
        Duolingo&rsquo;s chart names no IELTS band for DET scores under 80 — the
        pale span on the left. The named rows run to 160, and the converter
        prints an equivalent from DET 90 up.
      </figcaption>
    </figure>
  );
}

function DetSection({ section }: { section: Section }) {
  if (section.id === "det-table") {
    return (
      <section className="band" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <div className="table-split">
            <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
            <BandTable scaleId="det" />
          </div>
          <DetScaleFigure />
        </div>
      </section>
    );
  }
  if (section.id === "at-a-glance") {
    return (
      <section className="band tone-deep" id={section.id}>
        <div className="container">
          <h2>{section.title}{" "}</h2>
          <ul className="glance-chips">
            {(section.items ?? []).map((item) => (
              <li key={item.title}>{item.title}</li>
            ))}
          </ul>
        </div>
      </section>
    );
  }
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          <ul className="src-list">
            {(section.items ?? []).map((item) => (
              <li key={item.title} className="src-item">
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

export default function DuolingoIeltsEquivalentPage({ content, config }: NativeRouteProps) {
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
            <DetSection key={section.id} section={section} />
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
