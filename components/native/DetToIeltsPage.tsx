// /duolingo-english-test-ielts-equivalent/ — the DET variant page: the
// converter preset to Duolingo → IELTS, then Duolingo's published chart and
// the edge notes around it.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import ScoreConverter from "./ScoreConverter";
import { BandTable, DocSections } from "./ScoreTables";
import { Photo } from "./Photo";
import { renderRich } from "./rich";

export default function DetToIeltsPage({
  content,
  config,
}: {
  content: unknown;
  config: SiteConfig;
}) {
  const c = content as PageContent;
  const t = uiStringsFor(config.language || "en");
  const sections = (c.sections ?? []) as PageSection[];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage">
            <div className="container">
              <div className="stage-grid">
                <div className="stage-main">
                  <h1>{c.h1}{" "}</h1>
                  <p className="lede">{renderRich(c.heroText ?? "")}{" "}</p>
                  <ScoreConverter t={t} initialSource="det" initialTarget="ielts" />
                </div>
                <div className="stage-side">
                  <Photo
                    src="/images/practice-worksheet.jpg"
                    alt="A language learner’s desk with a study notebook and notes"
                    eager
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="container doc-body">
            <div className="doc-col narrow">
              <DocSections
                sections={sections}
                tables={{
                  "the-chart": <BandTable test="det" caption="Duolingo English Test → IELTS band — the published chart the tool reads" />,
                }}
              />
            </div>
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
