// DET to IELTS (owner-requested): the chart row for any DET score, with the
// scale itself drawn underneath — the thirty-one five-point slots from 10 to
// 160, every one of which Duolingo's chart covers. The table renders live
// from lib/scores; the figure is drawn from the same rows, not an image.
import { BANDS } from "@/lib/scores";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { renderRich } from "./rich";
import { ResponsivePhoto } from "./ResponsivePhoto";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; items?: Item[] };

// One section-media photo per page section, so each prose screen has
// something for the eye to land on (Pexels licence, credited in
// lib/site-config.json assetPlan).
const SECTION_PHOTOS: Record<
  string,
  { src: string; base: string; width: number; height: number; alt: string; caption: string }
> = {
  notes: {
    src: "/images/det-home-test.jpg",
    base: "det-home-test",
    width: 1880,
    height: 1255,
    alt: "A student taking a video lesson at a desktop computer at home",
    caption:
      "The Duolingo English Test is taken at home on your own computer; the table above reads any of its scores across to IELTS.",
  },
};

function DetPhoto({ id }: { id: string }) {
  const photo = SECTION_PHOTOS[id];
  if (!photo) return null;
  return (
    <figure className="photo inline-photo">
      <ResponsivePhoto base={photo.base} width={photo.width} height={photo.height} alt={photo.alt} />
      <figcaption>{photo.caption}</figcaption>
    </figure>
  );
}

function DetScaleFigure() {
  const rows = BANDS.det;
  const slots = (low: number, high: number) => (high - low) / 5 + 1;
  const total = rows.reduce((sum, row) => sum + slots(row.low, row.high), 0);
  return (
    <figure className="det-scale">
      <div className="track" aria-hidden="true">
        {rows.map((row) => (
          <span
            key={row.band}
            className={row.bands ? "seg seg-under" : "seg"}
            style={{ width: `${(slots(row.low, row.high) / total) * 100}%` }}
          />
        ))}
      </div>
      <div
        className="scale-ends"
        aria-hidden="true"
        style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
      >
        <span>10</span>
        <span>160</span>
      </div>
      <figcaption>
        Every DET score from 10 to 160 has a row on Duolingo's chart. The pale
        span on the left is the chart's "0–4" label — no band is named there, so
        this site prints those scores as &lt; 4.0.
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
          <DetPhoto id={section.id} />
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
