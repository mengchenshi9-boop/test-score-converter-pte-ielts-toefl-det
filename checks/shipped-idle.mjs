// Gate on the shipped artifact (maker decision, run_6dfdf2e0): the built
// pages must ship the converter idle — no fabricated success state anywhere
// in the server HTML. A repair that fixes the component but not the SSR
// entry, or a later regeneration that brings the prefilled sample back,
// fails the build here, before anything deploys. Run after `next build`
// (package.json postbuild); the same rules are asserted on the live preview
// by checks/verify-live.mjs.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
const FORBIDDEN = [
  { re: /data-state="success"/, why: "converter ships a success state" },
  { re: /data-state="error"/, why: "converter ships an error state" },
  { re: /class="[^"]*[\s"']slip[\s"']/, why: "a result slip is server-rendered" },
  { re: /Your 79 on PTE Academic/, why: "the opening sample's slip text ships" },
  { re: /id="cv-score"[^>]*value="(?!")\d/, why: "the score input ships prefilled" },
];

let pages = 0;
const hits = [];
function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "_next") continue;
      walk(p);
      continue;
    }
    if (!entry.name.endsWith(".html")) continue;
    pages += 1;
    const html = readFileSync(p, "utf8");
    if (!html.includes('id="cv-score"')) continue; // page has no converter
    if (!html.includes('id="converter"')) {
      hits.push(`${p}: converter markup missing`);
      continue;
    }
    for (const { re, why } of FORBIDDEN) {
      if (re.test(html)) hits.push(`${p}: ${why}`);
    }
    if (!html.includes('data-state="idle"')) {
      hits.push(`${p}: #converter does not ship data-state="idle"`);
    }
  }
}

walk(dist);
if (pages === 0) {
  console.error(`shipped-idle: no HTML pages found under ${dist}/ — run next build first`);
  process.exit(1);
}
if (hits.length) {
  console.error(`shipped-idle: ${hits.length} violation(s):`);
  for (const line of hits) console.error("  " + line);
  console.error('the converter must ship idle (data-state="idle", empty score, no slip)');
  process.exit(1);
}
console.log(`shipped-idle: ${pages} page(s) clean — no success state, no slip, no prefilled score in the shipped HTML`);
