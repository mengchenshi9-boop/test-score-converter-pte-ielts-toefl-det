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
import { ConcordanceExcerpt } from "./ScoreFigures";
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
  if (section.id === "data-sources") {
    return (
      <section className="band tone-deep" id={section.id}>
        <div className="container split-58">
          <div className="src-col">
            <ConcordanceExcerpt />
            <Photo
              src="/images/application-form.jpg"
              alt="A hand fills in a printed form with a pen at a desk, laptop and notebooks beside it."
              caption="Where the tables end: an application form waiting for the band the converter answers."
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
  if (section.id === "how-to-use") {
    // The four frozen steps, as the one ordered list the steps' own rhythm
    // uses (ol.order-steps); the phone photo the drawing pairs with this
    // section keeps the column's right half real.
    return (
      <section className="band" id={section.id}>
        <div className="container split-73">
          <div>
            <h2>{section.title}{" "}</h2>
            <p>{renderRich(section.body)}{" "}</p>
            <ol className="order-steps">
              {(section.steps ?? []).map((step) => (
                <li key={step.title}>
                  <strong>{step.title}{" "}</strong>
                  <span>{renderRich(step.body)}{" "}</span>
                </li>
              ))}
            </ol>
          </div>
          <Photo
            src="/images/how-to-use-phone.png"
            alt="A phone held in one hand shows a score result; a printed score report and a pen lie on the desk beside it."
            caption="Four inputs, one answer: the equivalent score, its table and its check date, on the screen you already carry."
          />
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
            {section.body ? <p>{renderRich(section.body)}{" "}</p> : null}
            {(section.items ?? []).length ? (
              <ul className="source-list" aria-label="Where to go next">
                {section.items!.map((item) => (
                  <li key={item.label}>
                    <strong>{item.label}{" "}</strong>
                    <span>{renderRich(item.body)}{" "}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {actions}
          </div>
          <div>
            <Photo
              src="/images/compare-link-books.png"
              alt="Overhead view of a student writing on a printed worksheet beside a dictionary and test papers."
              caption="Choosing by format, not by rumour: notes, a dictionary and the practice sheet for the test you will sit."
            />
          </div>
          {/* The scales as a real table: one small landing point per screen
              between the excerpt table above and the questions below. It spans
              both columns so neither grid cell sits half empty at 1440px
              (route-1:column-void). */}
          <div className="table-card scale-card grid-span">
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
        <div className="stage" id="stage">
          <div className="container">
            {/* HeroTool (route-1 instrument-share): the converter takes the
                container's full width directly under the one-line h1; the
                lede and the desk photo move below it, words kept. */}
            <h1>{content.h1}{" "}</h1>
            <ScoreConverter t={t} />{" "}
            <div className="stage-grid stage-under">
              <p className="lede">{renderRich(content.heroText)}{" "}</p>
              <Photo
                eager
                sizes="(max-width: 900px) 92vw, 1096px"
                src="/images/study-desk.jpg"
                alt="A person works at a bright desk on a laptop, a letterboard sign reading Make it happen and a desk lamp beside them."
                caption="A printed score report and the application form it feeds: the band the tool answers is the one those forms ask for, read off the publisher's own table — never guessed."
              />
            </div>
          </div>
        </div>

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
            <div className="container split-73">
              <dl className="faq">
                {content.faq.map((entry) => (
                  <div key={entry.question}>
                    <dt>{entry.question}{" "}</dt>
                    <dd>{renderRich(entry.answer)}{" "}</dd>
                  </div>
                ))}
              </dl>
              <Photo
                src="/images/campus-building.jpg"
                alt="A brick university building seen from the campus walk in early spring."
                caption="The gates that decide it: each institution names the tests it takes and the minimum on its own scale."
              />
            </div>
          </section>
        ) : null}

        {/* The page's one-line close: a convinced visitor starts from here,
            with an action in the tool's own verb that jumps back to it. */}
        {content.closing ? (
          <section className="band band-close banner-close" id="close">
            <div className="container close-row">
              <p>{renderRich(content.closing.line)}{" "}</p>
              <a className="btn-primary" href={content.closing.href}>
                {content.closing.action}
              </a>
            </div>
            {/* The one full-width banner (orq_r1js3mcl12): the closing photo
                still runs edge to edge below the closing row — the sentence
                and its button stay readable, and nothing covers the picture,
                while the band's spacing to the section above stays the one
                token (route-1 reading-rhythm). */}
            <Photo
              sizes="100vw"
              src="/images/commute-train.jpg"
              alt="Commuters riding a train at dusk, the windows lit along the carriage."
            />
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
