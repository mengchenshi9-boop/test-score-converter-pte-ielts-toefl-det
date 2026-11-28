# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-11-28 · Direction is "Score-slip desk": deep petrol field #12333B, one off-white score slip #F7F8F3 that IS the converter, brass #F2B33D only on the primary button and the band on the two-scale ruler; Instrument Serif for scores — why: The visitor arrives holding a printed score report and an open application form; the slip is the object they are copying a number from, and it keeps the tool the only bright surface on a dark ground (owner brief, board: dark hero carrying one white converter c (from run_1361be87-d82-design)

## Open issues
- 2026-11-28 · The design stage's home first-screen render never executed: render_draft returned site_browser_busy:no_free_browser on 20+ attempts across six turns (3 internal retries each). The draft itself is saved and reads back wit — why: The owner's Cloudflare browser pool had no free instance for this site for the whole design stage. A later run must re-render before trusting any pixel-level judgement (costume / one-path / scale / colour / states / phone), and must not assume the first screen (from run_1361be87-d82-design)
- 2026-11-28 · The home first screen was never actually rendered (render_draft returned site_browser_busy:no_free_browser on every attempt across two turns), so the entry states are unverified visually; the source-level self-check pass — why: The build stage must trust first_screen_brief plus the kept draft, and QA should look hardest at the result slip (72px serif score, two-scale ruler pin) and at the phone first screen where the primary button must stay in the upper half. (from run_1361be87-d82-design)

## Lessons
- 2026-11-28 · On this site nothing readable is set under 13px: field labels, scale-end labels, the "table pending re-check" tag and the source line all sit at 13px; the restate rows under the result are 8px-gap blocks on #F1F3EC, not  — why: A design-tell probe fails a page with four or more blocks under 13px and with divider rules between content; these were the four blocks that would have tripped it on the home first screen. (from run_1361be87-d82-design)
