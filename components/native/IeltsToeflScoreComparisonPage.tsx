// IELTS vs TOEFL score comparison: a content page in the same family as
// /toefl-to-ielts-conversion/ — same header, footer, stage, band sections,
// table-card data tables and FAQ. The approved copy (content/
// ielts-toefl-score-comparison.json) carries its tables as markdown pipe rows
// inside the section bodies; this page renders those rows as the site's real
// .data tables and never rewrites a word of the copy.
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { renderRich } from "./rich";
import type { NativeRouteProps } from "./registry";

type FaqEntry = { question: string; answer: string };

// The copy JSON carries literal "\r" sequences from the editor; strip them so
// block detection (blank-line paragraphs, pipe rows, "1. " steps) sees the
// structure the words were written with.
function normalize(text: string): string {
  return text.replace(/\\r/g, "").replace(/\r/g, "");
}

type Block =
  | { kind: "p" | "ul" | "ol"; lines: string[] }
  | { kind: "table"; header: string[]; rows: string[][] };

function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of normalize(body).split(/\n{2,}/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const lines = chunk.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length > 1 && lines.every((line) => line.startsWith("|"))) {
      const cellsOf = (line: string) =>
        line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const header = cellsOf(lines[0]);
      const rows = lines
        .slice(1)
        .filter((line) => !/^\|[\s:-]+\|/.test(line))
        .map(cellsOf);
      blocks.push({ kind: "table", header, rows });
    } else if (lines.every((line) => line.startsWith("- "))) {
      blocks.push({ kind: "ul", lines: lines.map((l) => l.slice(2)) });
    } else if (lines.every((line) => /^\d+\.\s/.test(line))) {
      blocks.push({ kind: "ol", lines: lines.map((l) => l.replace(/^\d+\.\s*/, "")) });
    } else {
      blocks.push({ kind: "p", lines: [chunk.replace(/\n/g, " ")] });
    }
  }
  return blocks;
}

function RichBlocks({ body }: { body: string | undefined }) {
  if (!body) return null;
  return (
    <>
      {parseBlocks(body).map((block, i) => {
        if (block.kind === "table") {
          return (
            <div className="table-card" key={i}>
              <table className="data">
                <thead>
                  <tr>
                    {block.header.map((cell) => (
                      <th key={cell} scope="col">
                        {renderRich(cell)}{" "}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row) => (
                    <tr key={row[0]}>
                      <th scope="row" data-label={block.header[0]}>
                        {renderRich(row[0])}
                      </th>
                      {row.slice(1).map((cell, c) => (
                        <td key={c} data-label={block.header[c + 1]}>
                          {renderRich(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        if (block.kind === "ul") {
          return (
            <ul className="prose-list" key={i}>
              {block.lines.map((line, li) => (
                <li key={li}>{renderRich(line)}</li>
              ))}
            </ul>
          );
        }
        if (block.kind === "ol") {
          return (
            <ol className="prose-list" key={i}>
              {block.lines.map((line, li) => (
                <li key={li}>{renderRich(line)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={i}>{renderRich(block.lines[0])}</p>
        );
      })}
    </>
  );
}

export default function IeltsToeflScoreComparisonPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as unknown as { id: string; title?: string; body?: string }[];
  const ctas = content.ctas ?? [];
  const primary = ctas.find((cta) => cta.primary) ?? null;
  const quiet = ctas.filter((cta) => !cta.primary);
  const faq = (content.faq ?? []) as FaqEntry[];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
          <div className="stage stage-slim">
            <div className="container">
              <div className="doc-col doc-left">
                <h1>{content.h1}</h1>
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
            </div>
          </div>

          {sections.map((section) => (
            <section className="band" id={section.id} key={section.id}>
              <div className="container">
                <div className="doc-col">
                  <h2>{section.title}</h2>
                  <RichBlocks body={section.body} />
                </div>
              </div>
            </section>
          ))}

          {faq.length ? (
            <section className="band" id="faq">
              <div className="container">
                <dl className="faq">
                  {faq.map((entry) => (
                    <div key={entry.question}>
                      <dt>{entry.question}</dt>
                      <dd>{renderRich(entry.answer)}</dd>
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
