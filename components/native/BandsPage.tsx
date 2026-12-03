// /bands/ — the directory hub: every published comparison the converter
// reads, in one place. Tables come straight from lib/scores so a row here
// and a conversion slip can never disagree.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { PageContent, PageSection } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import type { TestId } from "@/lib/scores";
import { BandTable, DocSections } from "./ScoreTables";
import { renderRich } from "./rich";

type TableSpec = { test: TestId; caption: string; note?: string };

const TABLES: Record<string, TableSpec> = {
  "pte-ielts": {
    test: "pte",
    caption: "PTE Academic ↔ IELTS band — Pearson’s July 2025 concordance, read across in either direction",
    note: "Since July 2025 the concordance floor is PTE 24 (band 4.5); the tool refuses lower scores rather than inventing an equivalent.",
  },
  "toefl-ielts": {
    test: "toefl",
    caption: "TOEFL iBT score → IELTS band — ETS’s published comparison",
    note: "ETS prints one shared row for the top scores (114–120), so bands 8.0, 8.5 and 9.0 sit on the same line.",
  },
  "det-ielts": {
    test: "det",
    caption: "Duolingo English Test score → IELTS band — Duolingo’s published chart",
    note: "DET scores are multiples of 5, and conversions start at DET 60 (band 4.0).",
  },
};

// OET publishes its IELTS benchmarking by whole grade on its results page —
// a chart, not a per-score table — so the fourth table renders from content
// through DocSections, with its source link in the section body. Same rows
// as the comparison page, same source, so the two cannot disagree.
const STATIC_TABLE_IDS = new Set(["oet-ielts"]);

export default function BandsPage({
  content,
  config,
}: {
  content: unknown;
  config: SiteConfig;
}) {
  const c = content as PageContent;
  const sections = (c.sections ?? []) as PageSection[];
  const intro = sections.filter((s) => !TABLES[s.id] && !STATIC_TABLE_IDS.has(s.id));
  const tableSections = sections.filter((s) => TABLES[s.id] || STATIC_TABLE_IDS.has(s.id));
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage">
            <div className="container">
              <div className="doc-col">
                <h1>{c.h1}{" "}</h1>
                <p className="lede">{renderRich(c.heroText ?? "")}{" "}</p>
              </div>
            </div>
          </div>
          <div className="container doc-body">
            <div className="doc-col">
              <DocSections sections={intro.filter((s) => s.id !== "use-the-tool")} />
              <div className="band-grid">
                {tableSections.map((s) => {
                  const spec = TABLES[s.id];
                  return spec ? (
                    <section key={s.id} id={s.id}>
                      <BandTable test={spec.test} caption={spec.caption} note={spec.note} />
                    </section>
                  ) : (
                    <DocSections key={s.id} sections={[s]} />
                  );
                })}
              </div>
              <DocSections sections={intro.filter((s) => s.id === "use-the-tool")} />
            </div>
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
