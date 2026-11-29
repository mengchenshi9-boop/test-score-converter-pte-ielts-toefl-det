// The TOEFL→IELTS direction page: the site's own converter, opened on this
// page's direction (TOEFL iBT in, IELTS band out), then the published
// TOEFL iBT ↔ IELTS ranges as a sourced table — every row carrying its
// publisher link and the checked date — then the 2026 scale change, the
// honest caveat, the method, and where the conversion is used. Same family
// as the comparison page: slim stage, band sections, doc-col measure.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ScoreConverter from "./ScoreConverter";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import { uiStringsFor, formatMessage, type UiStrings } from "@/lib/ui-strings";
import { BANDS, CHECKED_ON, SCALES } from "@/lib/scores";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = {
  id: string;
  title?: string;
  body?: string;
  items?: Item[];
};

/** The direction this page is about, as the converter opens on load. */
const OPENING = { source: "toefl" as const, score: "94", target: "ielts" as const };

function ConverterSection({ section, t }: { section: Section; t: UiStrings }) {
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
          {/* The site's own engine — nothing new runs behind it. This page
              only presets the direction and the opening score. */}
          <ScoreConverter t={t} opening={OPENING} />
        </div>
      </div>
    </section>
  );
}

/** The published TOEFL iBT ↔ IELTS ranges, built from the engine's own rows:
 *  the band is published at ielts.org, the range itself at ets.org, so each
 *  row carries both sources, and the checked date sits in the caption. */
function TableSection({ section, t }: { section: Section; t: UiStrings }) {
  const bandColumn = "IELTS band";
  const scoreColumn = `${SCALES.toefl.name} (${SCALES.toefl.min}–${SCALES.toefl.max}${SCALES.toefl.scaleTag ? `, ${SCALES.toefl.scaleTag}` : ""})`;
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
          <div className="table-card">
            <table className="data">
              <caption>
                The published TOEFL iBT ↔ IELTS concordance ranges
                {", "}
                <time dateTime={CHECKED_ON}>checked {CHECKED_ON}</time>
                {"."}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{bandColumn}{" "}</th>
                  <th scope="col">{scoreColumn}{" "}</th>
                </tr>
              </thead>
              <tbody>
                {BANDS.toefl.map((row) => (
                  <tr key={row.band}>
                    <th scope="row" data-label={bandColumn}>
                      <a href={SCALES.ielts.sourceUrl} target="_blank" rel="noreferrer">
                        {row.band.toFixed(1)}
                      </a>{" "}
                    </th>
                    <td data-label={scoreColumn}>
                      <a href={SCALES.toefl.sourceUrl} target="_blank" rel="noreferrer">
                        {row.low}–{row.high}
                      </a>{" "}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* The engine's own honesty UI: the ETS comparison is pending a
                fresh re-check this round, and the flag says so. */}
            {SCALES.toefl.recheck ? (
              <div className="recheck">
                <span className="flag">{formatMessage(t.slipRecheckTagOne, { name: SCALES.toefl.name })}</span>
                <p className="recheck-note">{t.slipRecheckNote}</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function UsesSection({ section }: { section: Section }) {
  return (
    <section className="band" id={section.id}>
      <div className="container split-73">
        <div>
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
          <ul className="test-cards">
            {(section.items ?? []).map((item) => (
              <li key={item.title}>
                <h3>{item.title}{" "}</h3>
                <p>{renderRich(item.body)}{" "}</p>
              </li>
            ))}
          </ul>
        </div>
        <Photo
          src="/images/four-tests-compare.png"
          alt="Rows of empty school desks; the nearest holds a test paper, an answer sheet and a yellow pencil."
          caption="One exam hall, one seat per candidate: the four tests differ in form, not in rank."
        />
      </div>
    </section>
  );
}

function ProseSection({ section }: { section: Section }) {
  return (
    <section className="band" id={section.id}>
      <div className="container">
        <div className="doc-col">
          <h2>{section.title}{" "}</h2>
          <p>{renderRich(section.body)}{" "}</p>
        </div>
      </div>
    </section>
  );
}

export default function ToeflToIeltsConversionPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections as unknown as Section[];
  const ctas = content.ctas ?? [];
  const primary = ctas.find((cta) => cta.primary) ?? null;
  const quiet = ctas.filter((cta) => !cta.primary);
  const faq = content.faq ?? [];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage stage-slim">
            <div className="container">
              <div className="doc-col">
                <h1>{content.h1}{" "}</h1>
                <p className="lede">{renderRich(content.heroText)}{" "}</p>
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
            </div>
          </div>

          {sections.map((section) => {
            if (section.id === "converter") {
              return <ConverterSection key={section.id} section={section} t={t} />;
            }
            if (section.id === "table") {
              return <TableSection key={section.id} section={section} t={t} />;
            }
            if (section.id === "uses") {
              return <UsesSection key={section.id} section={section} />;
            }
            return <ProseSection key={section.id} section={section} />;
          })}

          {faq.length ? (
            <section className="band" id="faq">
              <div className="container">
                <dl className="faq">
                  {faq.map((entry) => (
                    <div key={entry.question}>
                      <dt>{entry.question}{" "}</dt>
                      <dd>{renderRich(entry.answer)}{" "}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
