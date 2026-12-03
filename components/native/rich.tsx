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

// Body copy may carry its own paragraph breaks (\n\n) and "- " bullet lines:
// renderBody splits on those so a bullet list renders as a real <ul> (the
// approved copy keeps its shape; nothing is reflowed into new sentences).
export function renderBody(text: string | undefined | null): ReactNode[] {
  if (!text) return [];
  return text.split("\n\n").map((chunk, index) => {
    if (!chunk.startsWith("- ")) {
      return <p key={index}>{renderRich(chunk)}</p>;
    }
    return (
      <ul className="prose-list" key={index}>
        {chunk
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line, i) => (
            <li key={i}>{renderRich(line.replace(/^- /, ""))}</li>
          ))}
      </ul>
    );
  });
}
