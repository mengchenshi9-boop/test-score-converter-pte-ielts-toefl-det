// The tables page (owner-requested): every published row the converter reads,
// in one place. The tables render live from lib/scores, so this page can
// never disagree with the tool; the copy around each names the publisher and
// carries the check date. Left-aligned prose shares the one content edge the
// tables use; jump links stay quiet under the primary action.
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { renderRich } from "./rich";
import { ResponsivePhoto } from "./ResponsivePhoto";
import type { NativeRouteProps } from "./registry";

type Aside = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; aside?: Aside };
const TABLE_IDS = new Set(["pte-table", "det-table", "toefl-table"]);

// Section media for the prose section (Pexels licence, credited in
// lib/site-config.json assetPlan).
const SECTION_PHOTOS: Record<
  string,
  { src: string; base: string; width: number; height: number; alt: string; caption: string }
> = {
  "how-to-read": {
    src: "/images/bands-table-desk.jpg",
    base: "bands-table-desk",
    width: 1880,
    height: 1245,
    alt: "A laptop showing charts beside printed score tables on a desk",
    caption:
      "Every number on this page comes from one published table; each caption names the publisher and the day it was checked.",
  },
};

function SectionPhoto({ id }: { id: string }) {
  const photo = SECTION_PHOTOS[id];
  if (!photo) return null;
  return (
    <figure className="photo inline-photo">
      <ResponsivePhoto base={photo.base} width={photo.width} height={photo.height} alt={photo.alt} />
      <figcaption>{photo.caption}</figcaption>
    </figure>
  );
}

function BandsSection({ section }: { section: Section }) {
  const isTable = TABLE_IDS.has(section.id);
  const scaleId = section.id.replace("-table", "") as "pte" | "det" | "toefl";
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <h2>{section.title}{" "}</h2>
        <div className="table-split">
          <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
          {isTable ? (
            <BandTable scaleId={scaleId} />
          ) : section.aside ? (
            <div className="mini-slip">
              <h3>{section.aside.title}{" "}</h3>
              <p>{renderRich(section.aside.body)}{" "}</p>
            </div>
          ) : null}
        </div>
        <SectionPhoto id={section.id} />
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
