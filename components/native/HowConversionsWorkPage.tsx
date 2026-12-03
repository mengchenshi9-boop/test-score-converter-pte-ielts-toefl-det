// /how-conversions-work/ — the method page: how every conversion on this
// site is read off published charts, which charts, and what changed when.
// Guide page: no tool surface, a centered reading column, the two-step
// diagram as the section anchor.

import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { DocSections } from "./ScoreTables";
import { renderRich } from "./rich";

const DIAGRAM: ReactNode = (
  <figure className="doc-figure">
    <img
      src="/images/concordance-path.svg"
      width={720}
      height={300}
      alt="Diagram: a source score is read to an IELTS band on the source publisher’s chart, and the band is read to the target score on the target publisher’s chart."
      loading="lazy"
    />
    <figcaption>
      One conversion, two reads: the source score lands on a published band,
      and that band lands on the target scale.
    </figcaption>
  </figure>
);

export default function HowConversionsWorkPage({
  content,
  config,
}: {
  content: unknown;
  config: SiteConfig;
}) {
  const c = content as PageContent;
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
            <div className="doc-col narrow">
              <DocSections sections={c.sections ?? []} tables={{ method: DIAGRAM }} />
            </div>
          </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
