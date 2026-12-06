// The IELTS → PTE direction page (tool_variant): a searcher holding an IELTS
// band needs its PTE Academic equivalent, and the home tool already computes
// both directions. Same chrome, palette, type and section components as the
// rest of the site — no new look, no new dependency. The converter opens
// preset to this page's direction (IELTS in, PTE out) and stands down exactly
// as everywhere else: empty score field, no result, until the visitor presses
// Convert. The chart below the tool is the page's own copy, kept on the same
// July-2025 Pearson rows the tool reads, so the page can never disagree with
// its own converter.
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ScoreConverter from "./ScoreConverter";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import { uiStringsFor } from "../../lib/ui-strings";
import { CHECKED_ON } from "@/lib/scores";
import type { NativeRouteProps } from "./registry";

// The freshness line the copy promises ("the date we last checked that
// table"): the concordance's own re-read date comes from lib/scores (the same
// CHECKED_ON every page cites), the page's update date from the route record
// in lib/site-config.json (lastModified 2026-12-06).
const UPDATED_ON = "2026-12-06";
const UPDATED_ON_LABEL = "6 December 2026";

// Section imagery, chosen from the site's own library like the home stage
// photo. The copy contract in content/ielts-to-pte-converter.json carries
// the words; these pictures sit beside their sections.
const sectionPhotos: Record<string, { src: string; alt: string; caption: string }> = {
  "how-it-works": {
    src: "/images/study-stack-books.jpg",
    alt: "A stack of test-preparation books on a desk",
    caption: "Two scales measure the same level; the concordance is the bridge a form's PTE minimum needs.",
  },
  "common-requirements": {
    src: "/images/campus-building.jpg",
    alt: "A university campus building behind trees",
    caption: "Admissions floors are written on one scale or the other; the concordance moves your band across without a resit.",
  },
  sources: {
    src: "/images/application-form.jpg",
    alt: "An application form with a pen resting on it",
    caption: "The form asks for a PTE score; every number on this page names the published row it was read from.",
  },
};

export default function IeltsToPteConverterPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const primary = content.ctas.find((cta) => cta.primary) ?? content.ctas[0];
  const quiet = content.ctas.filter((cta) => cta !== primary);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        {/* The tool leads the page, as on the home stage: directly under the
            headline, preset to IELTS-in / PTE-out, still idle until pressed. */}
        <div className="stage">
          <div className="container">
            <div className="stage-grid">
              <div className="stage-main">
                <h1>
                  {content.h1}{" "}
                </h1>
                <ScoreConverter t={t} defaultSource="ielts" defaultTarget="pte" />
                <p className="lede">{renderRich(content.heroText)}</p>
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
              <Photo
                src="/images/proficiency-certificate.jpg"
                alt="An IELTS certificate resting on a desk"
                caption="You hold the band; the converter returns the PTE range that same level maps to."
                eager
              />
            </div>
          </div>
        </div>
        {content.sections.map((section) => {
          const photo = sectionPhotos[section.id];
          if (section.id === "conversion-chart") {
            return (
              <section className="band" id={section.id} key={section.id}>
                <div className="container">
                  <h2>
                    {section.title}{" "}
                  </h2>
                  <div className="table-split">
                    <p className="section-intro">{renderRich(section.body)}</p>
                    <div className="table-card">
                      <table className="data">
                        <caption>
                          IELTS band to PTE Academic —{" "}
                          <a href="https://www.pearsonpte.com/scoreguide" target="_blank" rel="noreferrer">
                            Pearson&apos;s concordance table
                          </a>
                          {", "}
                          <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>.
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col">IELTS band</th>
                            <th scope="col">PTE Academic</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(section.items ?? []).map((item) => (
                            <tr key={item.title}>
                              <th scope="row">{item.title}</th>
                              <td>{item.body}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </section>
            );
          }
          if (section.id === "use-the-tool") {
            return (
              <section className="band" id={section.id} key={section.id}>
                <div className="container">
                  <div className="doc-col">
                    <h2>
                      {section.title}{" "}
                    </h2>
                    <p>{renderRich(section.body)}</p>
                    <div className="section-actions">
                      <a
                        className="btn-primary"
                        href={primary?.href ?? "/ielts-to-pte-converter/#converter"}
                      >
                        {primary?.label ?? "Convert an IELTS band"}
                      </a>
                    </div>
                  </div>
                </div>
              </section>
            );
          }
          return (
            <section className="band" id={section.id} key={section.id}>
              <div className="container">
                <div className="split-73">
                  <div className="doc-col">
                    <h2>
                      {section.title}{" "}
                    </h2>
                    <p>{renderRich(section.body)}</p>
                    {section.id === "sources" ? (
                      <p className="src-fresh">
                        Page last updated <time dateTime={UPDATED_ON}>{UPDATED_ON_LABEL}</time>; every
                        number here was re-read from Pearson&apos;s published concordance on{" "}
                        <time dateTime={CHECKED_ON}>29 November 2026</time>.
                      </p>
                    ) : null}
                    {section.items && section.items.length > 0 ? (
                      <ul className="src-list">
                        {section.items.map((item) => (
                          <li className="src-item" key={item.title}>
                            <h3>
                              {item.title}{" "}
                            </h3>
                            <p>{renderRich(item.body)}</p>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  {photo ? <Photo src={photo.src} alt={photo.alt} caption={photo.caption} /> : null}
                </div>
              </div>
            </section>
          );
        })}
        {content.faq && content.faq.length > 0 ? (
          <section className="band" id="faq">
            <div className="container">
              <h2>
                Frequently asked questions{" "}
              </h2>
              <dl className="faq">
                {content.faq.map((entry) => (
                  <div className="faq-item" key={entry.question}>
                    <dt>
                      {entry.question}{" "}
                    </dt>
                    <dd>{renderRich(entry.answer)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
