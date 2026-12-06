// The tables page (owner-requested): every published row the converter reads,
// in one place. The tables render live from lib/scores, so this page can
// never disagree with the tool; the copy around each names the publisher and
// carries the check date. Left-aligned prose shares the one content edge the
// tables use; jump links stay quiet under the primary action.
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { BandTable } from "./BandTable";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Aside = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; aside?: Aside };
const TABLE_IDS = new Set(["pte-table", "det-table", "toefl-table"]);

function BandsSection({ section }: { section: Section }) {
  const isTable = TABLE_IDS.has(section.id);
  const scaleId = section.id.replace("-table", "") as "pte" | "det" | "toefl";
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <h2>{section.title}{" "}</h2>
        <div className="table-split">
          <p className="section-intro">{renderRich(section.body ?? "")}{" "}</p>
          {isTable ? <BandTable scaleId={scaleId} /> : null}
          {/* A table section may carry its own note (how the rows were
              composed): it renders under the table, so the composition facts
              stay on the page (QA route-6: the intro's tail moved here). */}
          {section.aside ? (
            <div className="mini-slip">
              <h3>{section.aside.title}{" "}</h3>
              <p>{renderRich(section.aside.body)}{" "}</p>
            </div>
          ) : null}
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
                  <a className="quiet-link" href="/ielts-to-pte-converter/">
                    IELTS to PTE converter
                  </a>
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
