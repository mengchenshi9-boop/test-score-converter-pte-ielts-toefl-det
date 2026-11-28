import type { ReactNode } from "react";

// The approved copy carries its links inline as [text](href) — the same
// markdown the Studio editor keeps. This renders exactly those anchors and
// nothing else: no reflowing, no invented words.
export function renderRich(text: string | undefined | null): ReactNode[] {
  if (!text) return [];
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let key = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    nodes.push(
      <a key={key++} href={match[2]}>
        {match[1]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
