// The method page (owner-requested): how the site converts, what the method
// cannot tell you, and every source with its check date. A prose guide on a
// centred reading column: the three-step method as the sequence it is, each
// limit and source a scannable row, the way into the tool at the top. Two
// photographs break the page's long text runs, one per screen (owner
// orq_r1ute0y3iu).
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Step = { title: string; body: string };
type Item = { title: string; body: string };
type Section = {
  id: string;
  title?: string;
  body?: string;
  steps?: Step[];
  items?: Item[];
  photo?: { src: string; alt: string; caption?: string };
};

function GuideSection({ section }: { section: Section }) {
  const inner = (
    <>
      <h2>{section.title}{" "}</h2>
      {section.body ? (
        <p className="section-intro">{renderRich(section.body)}{" "}</p>
      ) : null}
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
        <ul className="src-list">
          {section.items.map((item) => (
            <li key={item.title} className="src-item">
              <h3>{item.title}{" "}</h3>
              <p>{renderRich(item.body)}{" "}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
  return (
    <section className="band" id={section.id}>
      <div className="container">
        {section.photo ? (
          <div className="split-73">
            <div className="doc-col">{inner}</div>
            <Photo src={section.photo.src} alt={section.photo.alt} caption={section.photo.caption} />
          </div>
        ) : (
          <div className="doc-col">{inner}</div>
        )}
      </div>
    </section>
  );
}

export default function HowConversionsWorkPage({ content, config }: NativeRouteProps) {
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
              <div className="doc-col">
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
            <GuideSection key={section.id} section={section} />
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
