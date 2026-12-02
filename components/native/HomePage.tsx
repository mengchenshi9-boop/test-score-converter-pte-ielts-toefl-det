// The home: the converter IS the first screen, on the score-slip desk.
// Composition (the approved drawing): one full-width stage — left 8 columns
// the h1, the lede and the slip card, right 4 columns a straight-cut photo —
// then four sections in different rhythms (steps, sources + status strip,
// the exit to the comparison page), the five questions, the footer.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ScoreConverter from "./ScoreConverter";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import { uiStringsFor } from "@/lib/ui-strings";
import { SCALES, TEST_ORDER } from "@/lib/scores";
import { ConcordanceExcerpt, ScoreReportFigure } from "./ScoreFigures";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";

type Step = { title: string; body: string };
type Section = {
  id: string;
  title?: string;
  body?: string;
  steps?: Step[];
  items?: { label: string; body: string }[];
};

// The sources section's prose: its first paragraph opens the list of tables,
// the rest close it, so the column reads intro → list → caveats.
function sourceParas(section: Section, start: number): ReactNode[] {
  return (section.body ?? "")
    .split("\n\n")
    .slice(start)
    .map((para, index) => <p key={`${start}-${index}`}>{renderRich(para)}{" "}</p>);
}

type WideImage = { src: string; alt: string; caption: string };

function HomeSection({
  section,
  actions,
  wide,
  t,
}: {
  section: Section;
  actions?: ReactNode;
  wide?: WideImage;
  t: ReturnType<typeof uiStringsFor>;
}) {
  if (section.id === "how-to-use") {
    return (
      <section className="band" id={section.id}>
        <div className="container split">
          <div>
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
            <ol className="steps">
              {(section.steps ?? []).map((step) => (
                <li key={step.title}>
                  <div>
                    <strong>{step.title}{" "}</strong>
                    <p>{renderRich(step.body)}{" "}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <Photo
            eager
            src="/images/how-to-use-phone.png"
            alt="A person seen from behind at a wooden table, holding a smartphone; books and a notebook lie beside it."
            caption="One hand, one phone: the same conversion works between two stops on a commute."
          />
        </div>
      </section>
    );
  }
  if (section.id === "data-sources") {
    return (
      <section className="band tone-deep" id={section.id}>
        <div className="container split-58">
          <div className="src-col">
            <ScoreReportFigure />
            <ConcordanceExcerpt />
          </div>
          <div>
            <h2>{section.title}{" "}</h2>
            {sourceParas(section, 0).slice(0, 1)}
            <table className="data source-table">
              <thead>
                <tr>
                  <th scope="col">{t.sourceColTest}{" "}</th>
                  <th scope="col">{t.sourceColScale}{" "}</th>
                  <th scope="col">{t.sourceColSource}{" "}</th>
                </tr>
              </thead>
              <tbody>
                {(section.items ?? []).map((item) => {
                  const scaleId = TEST_ORDER.find((x) => SCALES[x].name === item.label);
                  const scale = scaleId
                    ? `${SCALES[scaleId].min}–${SCALES[scaleId].max}${
                        SCALES[scaleId].scaleTag ? ` (${SCALES[scaleId].scaleTag})` : ""
                      }`
                    : "—";
                  return (
                    <tr key={item.label}>
                      <th scope="row" data-label={t.sourceColTest}>{item.label}{" "}</th>
                      <td data-label={t.sourceColScale}>{scale}{" "}</td>
                      <td data-label={t.sourceColSource}>{renderRich(item.body)}{" "}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {sourceParas(section, 1)}
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "compare-link") {
    // The exit to the comparison page, with the four scales at a glance so the
    // column carries real content beside its photo; the wide photo band sits
    // just above it.
    return (
      <>
        {wide ? (
          <figure className="band band-wide">
            <img src={wide.src} alt={wide.alt} loading="lazy" decoding="async" />
            <figcaption>{wide.caption}{" "}</figcaption>
          </figure>
        ) : null}
        <section className="band" id={section.id}>
        <div className="container split-73">
          <div>
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
            <ul className="scale-list" aria-label="The four scales at a glance">
              {TEST_ORDER.map((id) => (
                <li key={id}>
                  <span className="scale-name">{SCALES[id].name}{" "}</span>
                  <span className="scale-pub">{SCALES[id].publisher}{" "}</span>
                  <span className="scale-range">
                    {SCALES[id].min}–{SCALES[id].max}
                    {SCALES[id].scaleTag ? ` (${SCALES[id].scaleTag})` : ""}{" "}
                  </span>
                </li>
              ))}
            </ul>
            {actions}
          </div>
          <Photo
            src="/images/compare-link-books.png"
            alt="Overhead view of a student writing on a printed worksheet beside a dictionary and test papers."
            caption="Choosing by format, not by rumour: notes, a dictionary and the practice sheet for the test you will sit."
          />
        </div>
      </section>
      </>
    );
  }
  // Any further prose section: text with its actions.
  return (
    <section className="band" id={section.id}>
      <div className="container split-73">
        <div>
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
        </div>
        <Photo
          src="/images/compare-link-books.png"
          alt="Overhead view of a student writing on a printed worksheet beside a dictionary and test papers."
          caption="Choosing by format, not by rumour: notes, a dictionary and the practice sheet for the test you will sit."
        />
      </div>
    </section>
  );
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections as unknown as Section[];
  const ctas = content.ctas ?? [];
  const primary = ctas.find((cta) => cta.primary) ?? null;
  const secondary = ctas.filter((cta) => !cta.primary);
  const extras = content as unknown as {
    wideImage?: WideImage;
    closing?: { body: string; label: string };
  };
  const wideImage = extras.wideImage;
  const closing = extras.closing;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="stage">
          <div className="container">
            <div className="stage-grid">
              <div className="stage-main">
                <h1>{content.h1}{" "}</h1>
                <ScoreConverter t={t} />{" "}
                <p className="lede">{renderRich(content.heroText)}{" "}</p>
              </div>
              <div className="stage-photo">
                <Photo
                  eager
                  src="/images/compare-choose.jpg"
                  alt="A spiral notebook of handwritten study notes with a pen resting on it, on a wooden desk."
                  caption="Photo: English106 (CC BY 2.0). The score you hold and the form that asks for another scale, worked out on one desk."
                />
              </div>
            </div>
          </div>
        </div>

        {/* The page's exit actions close the compare section: one row of
            buttons, their labels on the column's shared text edge. */}
        {sections.map((section) => (
          <HomeSection
            key={section.id}
            section={section}
            t={t}
            wide={section.id === "compare-link" ? wideImage : undefined}
            actions={
              section.id === "compare-link" ? (
                <div className="section-actions">
                  {primary ? (
                    <a className="btn-primary" href={primary.href}>
                      {primary.label}
                    </a>
                  ) : null}
                  {secondary.map((cta) => (
                    <a key={cta.href} className="btn-secondary" href={cta.href}>
                      {cta.label}
                    </a>
                  ))}
                </div>
              ) : undefined
            }
          />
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

        {closing ? (
          <section className="band tone-deep band-close" id="closing">
            <div className="container doc-col">
              <p className="close-line">{renderRich(closing.body)}{" "}</p>
              <div className="section-actions">
                <a className="btn-primary" href="#converter">
                  {closing.label}
                </a>
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
