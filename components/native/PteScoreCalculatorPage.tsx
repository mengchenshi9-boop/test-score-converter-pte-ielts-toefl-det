// /pte-score-calculator/ (guide): how the PTE Academic overall score is worked
// out and read. Content only: the same header, footer, type and section
// components as /ielts-vs-pte-vs-oet-vs-toefl/. Each section is a heading,
// its prose, then its three points as equal-width cards.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; items?: Item[] };

function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
}

function GuideSection({ section }: { section: Section }) {
  const items = section.items ?? [];
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <h2>{section.title}{" "}</h2>
        <div className="doc-col">
          {paragraphs(section.body ?? "").map((para) => (
            <p key={para.slice(0, 24)}>{renderRich(para)}{" "}</p>
          ))}
        </div>
        {items.length ? (
          <ul className="test-rows" aria-label={section.title}>
            {items.map((item) => (
              <li key={item.title}>
                <h3>{item.title}{" "}</h3>
                <p>{renderRich(item.body)}{" "}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export default function PteScoreCalculatorPage({ content, config }: NativeRouteProps) {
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
