// The privacy policy: a plain, readable document in the site's chrome, type
// and palette — one centred reading column, quiet sections.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderRich } from "./rich";
import Lede from "./Lede";
import type { NativeRouteProps } from "./registry";

type Section = { id: string; title?: string; body?: string };

export default function PrivacyPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as unknown as Section[];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <div className="stage stage-slim">
          <div className="container">
            <div className="doc-col">
              <h1>{content.h1}{" "}</h1>
              <Lede>{renderRich(content.heroText)}</Lede>
            </div>
          </div>
        </div>
        <div className="container doc-body">
          <div className="doc-col">
            {sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}{" "}</h2>
                <p>{renderRich(section.body)}{" "}</p>
              </section>
            ))}
          </div>
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
