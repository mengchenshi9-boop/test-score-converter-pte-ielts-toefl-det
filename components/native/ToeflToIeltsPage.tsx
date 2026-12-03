// /toefl-to-ielts-conversion/ — the TOEFL variant page: the converter
// preset to TOEFL → IELTS, ETS's published comparison, a worked example and
// the 1–6 banding transition note. Every section stays a short read with a
// table or figure to land on.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import ScoreConverter from "./ScoreConverter";
import { BandTable, DocSections } from "./ScoreTables";
import { Photo } from "./Photo";
import { renderRich } from "./rich";

export default function ToeflToIeltsPage({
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
                  <ScoreConverter t={t} initialSource="toefl" initialTarget="ielts" />
                </div>
                <div className="stage-side">
                  <Photo
                    src="/images/laptop-study-score.jpg"
                    alt="A candidate working at a laptop, where test scores are sent and requirements checked"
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
                  "the-table": <BandTable test="toefl" caption="TOEFL iBT → IELTS band — ETS’s published comparison" />,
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
