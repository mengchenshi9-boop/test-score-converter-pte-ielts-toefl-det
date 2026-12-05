"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * The hero lead paragraph. `text-wrap: balance` in the stylesheet already
 * keeps the wrap even; this component additionally tags the paragraph with
 * `orphan-line` when, after fonts load, its last rendered line is less than
 * 55% of the widest line — an orphan short line the owner asked never to
 * leave — so the condition is observable and testable in the DOM.
 */
export default function Lede({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const range = document.createRange();
    range.selectNodeContents(el);
    const widths = Array.from(range.getClientRects())
      .map((r) => r.width)
      .filter((w) => w > 1);
    if (widths.length > 1) {
      const widest = Math.max(...widths);
      const last = widths[widths.length - 1];
      if (last < widest * 0.55) el.classList.add("orphan-line");
    }
  }, []);

  return (
    <p ref={ref} className="lede">
      {children}{" "}
    </p>
  );
}
