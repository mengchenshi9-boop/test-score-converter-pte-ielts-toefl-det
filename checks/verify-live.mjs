// The site's own live test. verify_live runs it against the deployed site in
// Chromium and in WebKit (SHIPSITE_URL = deployed origin, SHIPSITE_BROWSER =
// engine). A visitor walks every page, drives the converter through its
// acceptance moments and the contact form, and checks that nothing overflows,
// errors or answers 4xx/5xx on this origin.
import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "http://localhost:4173").replace(/\/+$/, "");
const ENGINE = process.env.SHIPSITE_BROWSER || "chromium";
const ROUTES = ["/", "/ielts-vs-pte-vs-oet-vs-toefl/", "/privacy/", "/terms/", "/contact/"];

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
let pass = true;
const ok = (name, detail) => controls.push({ name, ok: true, detail });
const assert = (cond, name, detail) => {
  controls.push({ name, ok: !!cond, detail });
  if (!cond) pass = false;
};

const sameOrigin = (u) => {
  try {
    return new URL(u).origin === new URL(BASE).origin;
  } catch {
    return false;
  }
};
function track(page) {
  page.on("console", (m) => {
    if (m.type() === "error" && !/report-only/i.test(m.text())) consoleErrors.push(m.text().slice(0, 160));
  });
  page.on("requestfailed", (r) => {
    if (!sameOrigin(r.url())) return;
    const why = (r.failure() && r.failure().errorText) || "unknown";
    // A navigation or DOM teardown cancels loads the browser no longer needs
    // (net::ERR_ABORTED; WebKit words it "Load request cancelled"): the
    // browser's own doing, not a broken asset. Real defects 4xx or fail with
    // a network error; the route loop separately asserts every <img> renders.
    if (/ABORTED|cancelled/i.test(why)) return;
    failedRequests.push("reqfailed " + r.url() + " " + why);
  });
  page.on("response", (r) => {
    if (sameOrigin(r.url()) && r.status() >= 400) failedRequests.push(r.status() + " " + r.url());
  });
}

const slipHasNumber = () => /\d/.test(document.querySelector("[data-tool-output]")?.textContent || "");
async function convertTo(page, source, score, target) {
  await page.selectOption('#converter select[data-tool-input="source-test"]', source);
  await page.fill('#converter input[data-tool-input="score"]', String(score));
  await page.selectOption('#converter select[data-tool-input="target-test"]', target);
  await page.click("#converter button.primary");
  await page.waitForFunction(slipHasNumber, null, { timeout: 10000 });
  return page.evaluate(() => document.querySelector("[data-tool-output]").textContent.replace(/\s+/g, " "));
}

const browser = ENGINE === "webkit" ? await webkit.launch() : await chromium.launch();

// ---------- desktop walk ----------
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await desktop.newPage();
track(page);

for (const route of ROUTES) {
  const res = await page.goto(BASE + route, { waitUntil: "networkidle" });
  // Scroll the whole route through WebKit's lazy-load margin, let loads
  // settle, then judge the outcome: every <img> that finished must render.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  const broken = await page.evaluate(() => [...document.querySelectorAll("img")].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src") || i.src));
  assert(broken.length === 0, "every finished image renders", broken.length ? route + " broken: " + broken.join(", ") : route + " all imgs have naturalWidth");
  assert(res && res.ok(), "route " + route, "status " + (res ? res.status() : "none"));
}

// The five acceptance moments of the converter — and the two owner decisions
// that bound how it may open and behave (run_f9d91acf-a0e): a fresh page ships
// the converter idle (empty score, no slip), and picking the same test in both
// slots never rewrites a select around the visitor.
await page.goto(BASE + "/", { waitUntil: "networkidle" });
assert(
  (await page.getAttribute("#converter", "data-state")) === "idle",
  "converter ships idle",
  "data-state at first paint",
);
assert(
  (await page.inputValue("#cv-score")) === "",
  "score field ships empty",
  "no prefilled score",
);
const idle = await page.evaluate(() => {
  const out = document.querySelector("[data-tool-output]");
  return {
    slips: out ? out.querySelectorAll(".slip").length : 0,
    text: (out?.textContent || "").trim(),
  };
});
assert(
  idle.slips === 0 && !/\d/.test(idle.text),
  "no slip before the first conversion",
  `slips=${idle.slips}, output="${idle.text.slice(0, 60)}"`,
);
let out = await convertTo(page, "pte", "79", "ielts");
assert(out.includes("8.0"), "pte 79 to ielts", out.includes("8.0") ? "slip shows 8.0" : "got " + out.slice(0, 70));
const srcHref = await page.getAttribute('[data-tool-output] a[href*="pearsonpte.com"]', "href").catch(() => null);
assert(!!srcHref, "result names its official source", String(srcHref).slice(0, 60));

out = await convertTo(page, "ielts", "7", "pte");
// Pearson's July 2025 concordance: IELTS 7.0's minimum is PTE 63
// (pearsonpte.com/pte-academic/scoring/, read 2026-12-03).
assert(/(^|\D)63(\D|$)/.test(out), "ielts 7 to pte", "slip: " + out.slice(0, 60));

out = await convertTo(page, "toefl", "100", "ielts");
assert(out.includes("7.0"), "toefl 100 to ielts", "slip: " + out.slice(0, 60));
assert(out.includes("checked 2026-12-03"), "TOEFL result carries the checked date", "checked 2026-12-03 visible");

out = await convertTo(page, "det", "120", "pte");
// DET 120 sits in the published band 6.5 (120–125) on Duolingo's own
// comparison chart (measured row by row 2026-12-03); IELTS 6.5's minimum
// under Pearson's July 2025 concordance is PTE 55.
assert(/(^|\D)55(\D|$)/.test(out), "det 120 to pte", "slip: " + out.slice(0, 60));

// Same test in both slots: both selects keep what the visitor picked, the
// typed score is kept, and the card stands down to a visible guidance line
// beside the selects — a control move never lands the card in its error state
// (owner decision run_f9d91acf-a0e: never rewrite the source, never discard
// the entered score).
await page.selectOption('#converter select[data-tool-input="source-test"]', "pte");
const sameSrc = await page.inputValue('#converter select[data-tool-input="source-test"]');
const sameTgt = await page.inputValue('#converter select[data-tool-input="target-test"]');
assert(sameSrc === "pte" && sameTgt === "pte", "same-test keeps both selects", `source ${sameSrc}, target ${sameTgt}`);
await page.waitForFunction(() => document.querySelector("#converter")?.getAttribute("data-state") === "idle", null, { timeout: 10000 });
const sameHint = ((await page.textContent('[data-tool-hint="same-test"]')) || "").trim();
assert(/different tests/i.test(sameHint), "same-test guidance visible beside the selects", `hint: ${sameHint.slice(0, 70)}`);
const keptScore = await page.inputValue("#cv-score");
assert(keptScore === "120", "same-test keeps the entered score", `score still ${keptScore}`);

// Out of range: refused with the scale, state says error.
// (The walk arrived from a DET conversion — put the PTE pair back first.)
await page.selectOption('#converter select[data-tool-input="source-test"]', "pte");
await page.selectOption('#converter select[data-tool-input="target-test"]', "ielts");
await page.fill('#converter input[data-tool-input="score"]', "95");
await page.click("#converter button.primary");
// The conversion deliberately runs a ~500 ms "Converting…" busy state
// (owner requests orq_rb8of5s1wc / orq_r1debtgj1n) before it settles,
// so wait for a terminal state before reading data-state.
await page.waitForFunction(
  () => {
    const s = document.querySelector("#converter")?.getAttribute("data-state") || "";
    return s === "success" || s === "error";
  },
  null,
  { timeout: 15000 },
);
const errState = await page.evaluate(() => document.querySelector("#converter")?.getAttribute("data-state") || "none");
assert(errState === "error", "pte 95 refused with its range", "data-state=" + errState);
const errText = ((await page.textContent("[data-tool-output]")) || "");
assert(/between 10 and 90/.test(errText), "pte 95 refusal names the 10–90 range", errText.slice(0, 80));

// Not ready: emptied score keeps the button's shape (dimmed via data-idle)
// and answers a press by pointing at the empty input. The button is
// pressable when empty — the nudge is the answer — so a plain click works,
// the way any visitor or test runner presses it.
await page.fill('#converter input[data-tool-input="score"]', "");
const notReady = await page.evaluate(() => document.querySelector("#converter button.primary")?.hasAttribute("data-idle"));
assert(notReady === true, "not-ready keeps its shape, dimmed via data-idle", "data-idle=" + String(notReady));
await page.click("#converter button.primary");
const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-tool-input") || "none");
assert(focused === "score", "empty press answers, points at the input", "focus moved to " + focused);

// Keyboard: type the score, Tab to Convert, Enter runs the conversion. A
// fresh load ships the converter idle (empty input — owner decision), so the
// visitor's own typing is what makes the button ready.
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.focus('#converter input[data-tool-input="score"]');
await page.keyboard.type("79");
await page.keyboard.press("Tab"); // to the target scale
await page.keyboard.press("Tab"); // to Convert
await page.keyboard.press("Enter");
await page.waitForFunction(slipHasNumber, null, { timeout: 10000 });
ok("keyboard conversion", "type a score, Tab to Convert, Enter converts");

// The result follows a changed target.
await page.selectOption('#converter select[data-tool-input="target-test"]', "toefl");
await page.click("#converter button.primary");
await page.waitForFunction(() => /TOEFL/i.test(document.querySelector("[data-tool-output]")?.textContent || ""), null, { timeout: 10000 });
ok("result follows target change", "79 now reads onto the TOEFL scale");

// The whole loop sits inside the first screen after a run.
const loop = await page.evaluate(() => {
  const bottom = (el) => (el ? Math.round(el.getBoundingClientRect().bottom) : null);
  const slip = document.querySelector("[data-tool-output]");
  return {
    inner: window.innerHeight,
    score: bottom(document.querySelector('[data-tool-input="score"]')),
    btn: bottom(document.querySelector("#converter button.primary")),
    slip: slip && /\d/.test(slip.textContent) ? bottom(slip) : null,
  };
});
assert(loop.score !== null && loop.btn !== null && loop.score <= loop.inner && loop.btn <= loop.inner && (loop.slip === null || loop.slip <= loop.inner), "loop fits one screen at 1440", JSON.stringify(loop));

// Header and footer links really open their pages.
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.click('header a[href*="ielts-vs-pte-vs-oet-vs-toefl"]');
await page.waitForLoadState("networkidle");
assert(new URL(page.url()).pathname.startsWith("/ielts-vs-pte-vs-oet-vs-toefl"), "header link opens the comparison", new URL(page.url()).pathname);
await page.goto(BASE + "/", { waitUntil: "networkidle" });
const footerHref = await page.evaluate(() =>
  [...document.querySelectorAll("footer a")]
    .map((a) => a.getAttribute("href"))
    .find((h) => h && h.startsWith("/") && h !== "/" && !h.startsWith("/#"))
);
if (footerHref) {
  await page.click(`footer a[href="${footerHref}"]`);
  await page.waitForLoadState("networkidle");
  assert(new URL(page.url()).pathname === footerHref, "footer link opens", footerHref);
}

// The contact form stores a message and answers a person.
await page.goto(BASE + "/contact/", { waitUntil: "networkidle" });
await page.click('form[data-shipsite-contact] button[type="submit"]');
const emptyStatus = await page.evaluate(() => document.querySelector("[data-shipsite-status]")?.textContent?.trim() || "");
assert(emptyStatus.length > 0, "empty submit answers in the status line", emptyStatus.slice(0, 60));
await page.fill('input[name="email"]', "visitor@example.com");
await page.fill('textarea[name="message"]', "Live check: does this form store a message?");
const [resp] = await Promise.all([
  page.waitForResponse((r) => r.url().includes("/api/contact") && r.request().method() === "POST", { timeout: 20000 }),
  page.click('form[data-shipsite-contact] button[type="submit"]'),
]);
assert(resp.ok(), "contact POST stored by the Worker", "status " + resp.status());
const sent = await page.evaluate(() => document.querySelector("[data-shipsite-status]")?.textContent?.trim() || "");
assert(sent.length > 0 && !/add your email/i.test(sent), "status line confirms the message", sent.slice(0, 70));
await page.goto(BASE + "/api/contact", { waitUntil: "networkidle" });
assert(new URL(page.url()).pathname === "/contact/", "GET /api/contact answers a page, not JSON", new URL(page.url()).pathname);

// ---------- phone walk (no WebGPU, touch) ----------
const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await phone.addInitScript(() => {
  try {
    delete Navigator.prototype.gpu;
  } catch {}
});
const ppage = await phone.newPage();
track(ppage);

for (const route of ROUTES) {
  await ppage.goto(BASE + route, { waitUntil: "networkidle" });
  const sw = await ppage.evaluate(() => document.documentElement.scrollWidth);
  if (sw > 390) overflow.push(route + " scrollWidth " + sw);
}
assert(overflow.length === 0, "no overflow at 390", overflow.join("; ") || "every route within 390");

await ppage.goto(BASE + "/", { waitUntil: "networkidle" });
await ppage.fill('#converter input[data-tool-input="score"]', "79");
await ppage.click("#converter button.primary");
await ppage.waitForFunction(() => /8\.0/.test(document.querySelector("[data-tool-output]")?.textContent || ""), null, { timeout: 10000 });
const ph = await ppage.evaluate(() => {
  const btn = document.querySelector("#converter button.primary").getBoundingClientRect();
  const slip = document.querySelector("[data-tool-output]").getBoundingClientRect();
  return { btnBottom: Math.round(btn.bottom), slipTop: Math.round(slip.top), inner: window.innerHeight };
});
assert(ph.btnBottom <= ph.inner && ph.slipTop <= ph.inner, "phone: action and result start on first screen", JSON.stringify(ph));

await browser.close();
console.log(
  "VERIFY_LIVE " +
    JSON.stringify({ controls, overflow, consoleErrors, failedRequests })
);
process.exit(pass && consoleErrors.length === 0 && failedRequests.length === 0 && overflow.length === 0 ? 0 : 1);
