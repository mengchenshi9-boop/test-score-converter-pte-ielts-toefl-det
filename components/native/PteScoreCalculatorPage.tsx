// /pte-score-calculator/ (guide): the page teaches what the overall score is
// and how it is matched to a band, then hands the reader to the converter on
// the homepage (/#converter). The tool itself lives in one place, there.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderRich } from "./rich";
import { uiStringsFor } from "@/lib/ui-strings";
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
  const t = uiStringsFor(config.language || "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage" id="converter">
            <div className="container">
              <h1>{content.h1}{" "}</h1>
              <p className="lede">{renderRich(content.heroText)}{" "}</p>
              <h2>Ready to convert your score?</h2>
              <div className="section-actions">
                <a className="btn-primary" href="/#converter">
                  {t.headerCta}
                </a>
                {ctas.map((cta) => (
                  <a key={cta.href} className="quiet-link" href={cta.href}>
                    {cta.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          {sections.map((section) => (
            <GuideSection key={section.id} section={section} />
          ))}

          {content.faq?.length ? (
            <section className="band" id="faq">
              <div className="container">
                <h2>Common questions</h2>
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
