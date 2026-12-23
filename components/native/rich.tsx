import type { ReactNode } from "react";

// The approved copy carries its links inline as [text](href) — the same
// markdown the Studio editor keeps. This renders exactly those anchors and
// nothing else: no reflowing, no invented words.
export function renderRich(text: string | undefined | null): ReactNode[] {
  if (!text) return [];
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      nodes.push(<strong key={key++}>{match[1]}</strong>);
    } else {
      nodes.push(
        <a key={key++} href={match[3]}>
          {match[2]}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

// A long intro reads as a wall of text; the copy can break itself into short
// paragraphs and bold-led bullets with a blank line ("\n\n") between blocks.
// Lines starting with "- " inside a block become one scannable list.
export function renderRichBlocks(
  text: string | undefined | null,
  paragraphClass?: string,
): ReactNode[] {
  if (!text) return [];
  // JSON copy sometimes carries literal "\n" (backslash-n) sequences instead
  // of real newlines; normalise both so block and list detection work.
  text = text.replace(/\\n/g, "\n");
  const blocks: ReactNode[] = [];
  let key = 0;
  for (const block of text.split(/\n\n+/)) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    if (trimmed.split("\n").every((line) => line.trim().startsWith("- "))) {
      blocks.push(
        <ul key={key++} className="prose-list">
          {trimmed.split("\n").map((line, i) => (
            <li key={i}>{renderRich(line.trim().slice(2))}</li>
          ))}
        </ul>,
      );
    } else {
      blocks.push(
        <p key={key++} className={paragraphClass}>
          {renderRich(trimmed)}
        </p>,
      );
    }
  }
  return blocks;
}
