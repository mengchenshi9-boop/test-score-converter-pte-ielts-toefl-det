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
- 2026-11-29 · Analytics tags load only via components/site/AnalyticsTags.tsx, which reads siteConfig.analyticsTags (ids live in lib/site-config.json, never in code or env vars) and runs on the production build only — never on a previe — why: Shipsite's read of the production page found GA4 missing; the owner's analytics must track visitors, not QA preview traffic, and an id change must need no code change. (from run_241cb011-bb2)
- 2026-11-28 · Maker chose build: On / and /ielts-vs-pte-vs-oet-vs-toefl/: out-of-range scores reach the engine's rejection and land in a terminal error state containing "between 10 and 90" (rem — why: QA blocked on the built pages: the form's HTML max attribute swallows out-of-range submissions before the engine's own fail("range") branch can run (PTE 95 hangs on "Runs in your browser…" with no error), and the tester's live walk recorded (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · DET↔IELTS rows must follow Duolingo's official overall score comparison chart (englishtest.duolingo.com/test_takers/scores): IELTS 7.0 = DET 130–135, 6.5 = DET 120–125, 8.0 = DET 140–150. — why: QA found lib/scores.ts BANDS.det shifted one half-band high (DET 120 was shown as 7.0/PTE 65); Duolingo's own chart is the authoritative source the site cites. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · TOEFL iBT's current scale is 1–6 in 0.5 steps (ETS switched on 21 Jan 2026); the 0–120 mapping is legacy/transition-only and must never be presented as current or stamped "checked" without a legacy label. Source: ets.org — why: QA found every slip, dropdown and FAQ presenting 0–120 as current while stamped "checked 2026-11-28", breaking the site's auditable-source promise. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · Direction is "Score-slip desk": deep petrol field #12333B, one off-white score slip #F7F8F3 that IS the converter, brass #F2B33D only on the primary button and the band on the two-scale ruler; Instrument Serif for scores — why: The visitor arrives holding a printed score report and an open application form; the slip is the object they are copying a number from, and it keeps the tool the only bright surface on a dark ground (owner brief, board: dark hero carrying one white converter c (from run_1361be87-d82-design)

## Open issues
- 2026-11-29 · The plan's det-to-pte acceptance sample (tool-specs.json) still pins expected "65" — the superseded DET 120 → IELTS 7.0 → PTE 65 mapping. The corrected engine (owner decision 2026-11-28: Duolingo's chart puts DET 120–125 — why: propose_sample_amendment cannot amend expected values (inputs only), so only QA's arbiter can update the sample; QA's tester (run_75a885a5) itself confirmed "58 is a defensible engine value" and called the control's expectation stale, and reverting would reint (from run_241cb011-bb2)
- 2026-11-28 · table.data's mobile (max-width:700px) display:block rule must include caption, or the caption crushes to one word per line at 390px (blocking mobile-text-fragmented). Fixed by adding table.data caption to the rule; re-ch — why: Seen on the compare page this round: caption rendered as a narrow single-word column at 390 until caption joined the block rule. (from run_75a885a5-a21)

## Lessons
- 2026-11-29 · DET 120 converts to PTE 58 (band 6.5, 120–125): the acceptance sample det-to-pte in lib/site-config.json and the assertion in checks/verify-live.mjs both expect 58 — do not "fix" either back to 65. — why: 65 was the pre-correction one-half-band-high mapping (7.0 = 120–125); Duolingo's own chart puts 120–125 in 6.5 and Pearson's 6.5 PTE row starts at 58. The stale 65 survived in the acceptance sample after verify-live.mjs was corrected and blocked the build chec (from run_b7108fce-033)
- 2026-11-29 · Never animate opacity on a text-bearing container: the axe snapshot can land mid-fade and blend the text colour below 4.5:1 (slip-in's opacity fade made .slip-title read #7c8a8d on #f7f8f3, 3.34:1 — at that alpha even bl — why: Flaky blocking colour-contrast violation that appeared on one page and not another depending on snapshot timing; quick_check full failed on /toefl-to-ielts-conversion/ 2026-11-29 and passed only after the fade was removed. (from run_b7108fce-033)
- 2026-11-28 · QA's fact reader pairs table rows from the page's linear text, so each data row must be self-attributing: first column a real row header (th scope="row"), attribute cells written as sentences ("Published by Pearson."), c — why: content:site-fact-judged failed on /ielts-vs-pte-vs-oet-vs-toefl/ twice although the DOM rows paired correctly and QA's own tester verified the facts live; the mis-quote took row 1's label with row 2's cells. (from run_75a885a5-a21)
- 2026-11-28 · Never put HTML min/max on the converter's score input (and keep form novalidate): validation must run in lib/scores.ts's convert() so out-of-range scores reach the fail("range") error state. Also never print the engine's — why: QA: the input's max=90 blocked PTE 95 before JS ran, leaving "Runs in your browser…" with no terminal state (D10/D06 failed); and the slip called 6.8–7.3 a published band. (from run_57f14ca1-658-infra-qa)
- 2026-11-28 · On this site nothing readable is set under 13px: field labels, scale-end labels, the "table pending re-check" tag and the source line all sit at 13px; the restate rows under the result are 8px-gap blocks on #F1F3EC, not  — why: A design-tell probe fails a page with four or more blocks under 13px and with divider rules between content; these were the four blocks that would have tripped it on the home first screen. (from run_1361be87-d82-design)
