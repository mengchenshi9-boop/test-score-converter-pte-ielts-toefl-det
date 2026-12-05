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

function HomeSection({ section, actions }: { section: Section; actions?: ReactNode }) {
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
            <ConcordanceExcerpt />
            <Photo
              src="/images/bands-table-desk.jpg"
              alt="Printed score conversion tables lying on a desk beside a notebook and pen."
              caption="The published tables, on paper: every answer on this site is read off one of these rows."
            />
          </div>
          <div>
            <h2>{section.title}{" "}</h2>
            {sourceParas(section, 0).slice(0, 1)}
            <ul className="source-list" aria-label="The source table behind each test">
              {(section.items ?? []).map((item) => (
                <li key={item.label}>
                  <strong>{item.label}{" "}</strong>
                  <span>{renderRich(item.body)}{" "}</span>
                </li>
              ))}
            </ul>
            {sourceParas(section, 1)}
          </div>
        </div>
      </section>
    );
  }
  if (section.id === "compare-link") {
    // The exit to the comparison page, with the four scales at a glance so the
    // column carries real content beside its photo.
    return (
      <section className="band" id={section.id}>
        <div className="container split-73">
          <div>
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
            {/* The scales as a real table: one small landing point per screen
                between the excerpt table above and the questions below. */}
            <div className="table-card scale-card">
              <table className="data scale-table" aria-label="The four scales at a glance">
                <caption>The four scales at a glance</caption>
                <thead>
                  <tr>
                    <th scope="col">Test</th>
                    <th scope="col">Published by</th>
                    <th scope="col">Score range</th>
                  </tr>
                </thead>
                <tbody>
                  {TEST_ORDER.map((id) => (
                    <tr key={id}>
                      <td data-label="Test">{SCALES[id].name}</td>
                      <td data-label="Published by">{SCALES[id].publisher}</td>
                      <td data-label="Score range">
                        {SCALES[id].min}–{SCALES[id].max}
                        {SCALES[id].scaleTag ? ` (${SCALES[id].scaleTag})` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {actions}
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
              <ScoreReportFigure />
            </div>
          </div>
        </div>

        {/* The top's wide picture, full container width: the desk the scores
            are compared on. */}
        <figure className="photo photo-bleed hero-bleed">
          <picture>
            <source type="image/avif" srcSet="/images/derived/det-home-test.w1440.avif" media="(min-width: 900px)" />
            <img
              src="/images/det-home-test.jpg"
              alt="A candidate taking an English test at home on a laptop, headphones on, ID card beside the keyboard."
              width={1880}
              height={1255}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
          <figcaption>Remote, at home, on your own clock: the Duolingo English Test session this site also converts.</figcaption>
        </figure>

        {/* The page's exit actions close the compare section: one row of
            buttons, their labels on the column's shared text edge. */}
        {sections.map((section) => (
          <HomeSection
            key={section.id}
            section={section}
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

        {/* A full-bleed strip before the close: one wide picture across the
            whole page, the study desk a score is earned on. */}
        <figure className="photo photo-bleed">
          <picture>
            <source type="image/avif" srcSet="/images/derived/toefl-study-guide.w1440.avif" media="(min-width: 900px)" />
            <img
              src="/images/toefl-study-guide.jpg"
              alt="An open TOEFL study guide on a desk with notes and a cup of coffee."
              width={1880}
              height={1266}
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption>Study once, convert everywhere: the same band boundaries every table here reads.</figcaption>
        </figure>

        {/* The page's one-line close: a convinced visitor starts from here,
            with an action in the tool's own verb that jumps back to it. */}
        {content.closing ? (
          <section className="band band-close" id="close">
            <div className="container close-row">
              <p>{renderRich(content.closing.line)}{" "}</p>
              <a className="btn-primary" href={content.closing.href}>
                {content.closing.action}

              </a>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
