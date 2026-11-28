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
- 2026-11-28 · Maker chose build: On / and /ielts-vs-pte-vs-oet-vs-toefl/: out-of-range scores reach the engine's rejection and land in a terminal error state containing "between 10 and 90" (rem — why: QA blocked on the built pages: the form's HTML max attribute swallows out-of-range submissions before the engine's own fail("range") branch can run (PTE 95 hangs on "Runs in your browser…" with no error), and the tester's live walk recorded (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · DET↔IELTS rows must follow Duolingo's official overall score comparison chart (englishtest.duolingo.com/test_takers/scores): IELTS 7.0 = DET 130–135, 6.5 = DET 120–125, 8.0 = DET 140–150. — why: QA found lib/scores.ts BANDS.det shifted one half-band high (DET 120 was shown as 7.0/PTE 65); Duolingo's own chart is the authoritative source the site cites. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · TOEFL iBT's current scale is 1–6 in 0.5 steps (ETS switched on 21 Jan 2026); the 0–120 mapping is legacy/transition-only and must never be presented as current or stamped "checked" without a legacy label. Source: ets.org — why: QA found every slip, dropdown and FAQ presenting 0–120 as current while stamped "checked 2026-11-28", breaking the site's auditable-source promise. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · Direction is "Score-slip desk": deep petrol field #12333B, one off-white score slip #F7F8F3 that IS the converter, brass #F2B33D only on the primary button and the band on the two-scale ruler; Instrument Serif for scores — why: The visitor arrives holding a printed score report and an open application form; the slip is the object they are copying a number from, and it keeps the tool the only bright surface on a dark ground (owner brief, board: dark hero carrying one white converter c (from run_1361be87-d82-design)

## Open issues
_(none yet)_

## Lessons
- 2026-11-28 · Never put HTML min/max on the converter's score input (and keep form novalidate): validation must run in lib/scores.ts's convert() so out-of-range scores reach the fail("range") error state. Also never print the engine's — why: QA: the input's max=90 blocked PTE 95 before JS ran, leaving "Runs in your browser…" with no terminal state (D10/D06 failed); and the slip called 6.8–7.3 a published band. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · On this site nothing readable is set under 13px: field labels, scale-end labels, the "table pending re-check" tag and the source line all sit at 13px; the restate rows under the result are 8px-gap blocks on #F1F3EC, not  — why: A design-tell probe fails a page with four or more blocks under 13px and with divider rules between content; these were the four blocks that would have tripped it on the home first screen. (from run_1361be87-d82-design)
