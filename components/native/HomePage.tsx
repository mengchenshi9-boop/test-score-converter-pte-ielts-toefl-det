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
          </div>
          <div>
            <h2>{section.title}{" "}</h2>
            {sourceParas(section, 0).slice(0, 1)}
            <div className="src-items">
              {(section.items ?? []).map((item) => (
                <div key={item.label} className="src-item">
                  <h3>{item.label}{" "}</h3>
                  <p>{renderRich(item.body)}{" "}</p>
                </div>
              ))}
            </div>
            {sourceParas(section, 1)}
          </div>
        </div>
        <figure className="band-photo">
          <picture>
            <source type="image/avif" srcSet="/images/derived/four-tests-compare.w480.avif 480w, /images/derived/four-tests-compare.w960.avif 960w, /images/derived/four-tests-compare.w1440.avif 1440w" sizes="100vw" />
            <source type="image/webp" srcSet="/images/derived/four-tests-compare.w480.webp 480w, /images/derived/four-tests-compare.w960.webp 960w, /images/derived/four-tests-compare.w1440.webp 1440w" sizes="100vw" />
            <img
              src="/images/four-tests-compare.png"
              alt="Rows of empty exam-hall desks with green chairs; the nearest desk holds a test paper, an answer sheet and a yellow pencil"
              width={1880}
              height={1253}
              loading="lazy"
              decoding="async"
            />
          </picture>
          <figcaption>
            <div className="container">
              <p>
                Pearson, the IELTS partners, ETS and Duolingo publish the tables
                this converter reads — written for scores earned in rooms like
                these.
              </p>
            </div>
          </figcaption>
        </figure>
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
              <figure className="stage-fig">
          <picture>
            <source type="image/avif" srcSet="/images/derived/hero-score-report.w480.avif 480w, /images/derived/hero-score-report.w960.avif 960w, /images/derived/hero-score-report.w1440.avif 1440w" sizes="(min-width: 900px) 440px, 100vw" />
            <source type="image/webp" srcSet="/images/derived/hero-score-report.w480.webp 480w, /images/derived/hero-score-report.w960.webp 960w, /images/derived/hero-score-report.w1440.webp 1440w" sizes="(min-width: 900px) 440px, 100vw" />
            <img
              src="/images/hero-score-report.png"
              alt="A pen resting on an open notebook beside an open laptop on a wooden desk"
              width={1880}
              height={1253}
              fetchPriority="high"
            />
          </picture>
          <figcaption>
            Notebook and pen for the application form, the converter open on the
            laptop — the desk this page is built for.
          </figcaption>
        </figure>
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
      </main>
      <SiteFooter config={config} />
    </>
  );
}
