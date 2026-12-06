// Fails the build if any shipped artifact still references a route the site
// no longer publishes. Current guard: /bands/ (removed 2026-12-06, links
// repointed to /ielts-vs-pte-vs-oet-vs-toefl/). QA's deterministic route check
// reads promised CTA hrefs from content/<key>.json and configured routes from
// lib/site-config.json, so both authored sources and every file under dist/
// are scanned here — nothing with a stale reference ships silently again.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";

const BANNED = ["/bands/", "bands/"];
const TEXT_EXT = new Set([
  ".html", ".js", ".mjs", ".json", ".xml", ".txt", ".css", ".map",
  ".svg", ".webmanifest", ".csv", ".md",
]);

function walk(dir, out = []) {
  let entries;
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const hits = [];

for (const root of ["content", "lib", "dist"]) {
  for (const file of walk(root)) {
    if (!TEXT_EXT.has(extname(file).toLowerCase())) continue;
    let text;
    try { text = readFileSync(file, "utf8"); } catch { continue; }
    for (const needle of BANNED) {
      let at = text.indexOf(needle);
      while (at !== -1) {
        hits.push({ file: relative(process.cwd(), file), needle, at, around: text.slice(Math.max(0, at - 60), at + 80) });
        at = text.indexOf(needle, at + 1);
      }
    }
  }
}

if (hits.length > 0) {
  console.error("check-shipped-refs: FAILED — the shipped tree still references a removed route:\n");
  for (const hit of hits) {
    console.error(`  ${hit.file} @ ${hit.at} (${hit.needle})`);
    console.error(`    …${hit.around.replace(/\s+/g, " ")}…\n`);
  }
  console.error("Repoint every reference to a configured route (see .shipsite/memory.md: /bands/ was unpublished 2026-12-06).");
  process.exit(1);
}

console.log("check-shipped-refs: ok — no removed-route references in content/, lib/ or dist/.");
