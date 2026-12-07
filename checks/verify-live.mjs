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
async function convertTo(page, source, score, target, { checkEvents = false } = {}) {
  await page.selectOption('#converter select[data-tool-input="source-test"]', source);
  await page.fill('#converter input[data-tool-input="score"]', String(score));
  await page.selectOption('#converter select[data-tool-input="target-test"]', target);
  // The press answers at once: the button turns busy (spinner + working
  // label, P26) and a status line names the stage while the tables are read
  // (~700 ms), then the slip lands. The waits are registered before the
  // click so the short busy window cannot slip past them. The first
  // conversion is also checked against the site's event log (owner request
  // orq_ro4eshmkul: a visitor-driven conversion must be recorded, not only
  // succeed on screen).
  const busyShown = page.waitForFunction(
    () => {
      const btn = document.querySelector("#converter button.primary");
      return !!btn && btn.getAttribute("data-busy") === "true" && btn.getAttribute("aria-busy") === "true";
    },
    null,
    { timeout: 10000 },
  );
  const busyLine = page.waitForFunction(
    () => /Reading the published tables/.test(document.querySelector("[data-tool-output]")?.textContent || ""),
    null,
    { timeout: 10000 },
  );
  const eventLogged = checkEvents
    ? page.waitForResponse((r) => r.url().includes("/api/_site/events") && r.request().method() === "POST", { timeout: 10000 }).catch(() => null)
    : null;
  await page.click("#converter button.primary");
  await busyShown;
  await busyLine;
  await page.waitForFunction(slipHasNumber, null, { timeout: 10000 });
  const busyCleared = await page.evaluate(() => {
    const btn = document.querySelector("#converter button.primary");
    return !btn || (btn.getAttribute("data-busy") !== "true" && btn.getAttribute("aria-busy") !== "true");
  });
  assert(busyCleared, "busy clears when the result lands", source + " " + score + " to " + target);
  if (eventLogged) {
    const ev = await eventLogged;
    assert(!!ev && ev.ok(), "conversion recorded in the event log", ev ? "POST /api/_site/events status " + ev.status() : "no events request seen");
  }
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

// The five acceptance moments of the converter.
await page.goto(BASE + "/", { waitUntil: "networkidle" });
// Idle first paint: the score input opens empty, no prefilled sample and no
// result slip before the visitor's own press — the output slot carries the
// short guidance line only.
const idlePaint = await page.evaluate(() => {
  const form = document.querySelector("#converter");
  const score = document.querySelector('#converter input[data-tool-input="score"]');
  const out = document.querySelector("[data-tool-output]");
  return {
    state: form?.getAttribute("data-state") || "none",
    scoreValue: score?.value ?? "missing",
    text: (out?.textContent || "").replace(/\s+/g, " ").trim(),
  };
});
assert(
  idlePaint.state === "idle" && idlePaint.scoreValue === "" && idlePaint.text.length > 0 && !/\d/.test(idlePaint.text),
  "idle first paint: guidance line, no slip",
  JSON.stringify(idlePaint),
);
let out = await convertTo(page, "pte", "79", "ielts", { checkEvents: true });
assert(out.includes("8.0"), "pte 79 to ielts", out.includes("8.0") ? "slip shows 8.0" : "got " + out.slice(0, 70));
const srcHref = await page.getAttribute('[data-tool-output] a[href*="pearsonpte.com"]', "href").catch(() => null);
assert(!!srcHref, "result names its official source", String(srcHref).slice(0, 60));

// The slip's own download (owner request orq_ro4eshmkul, owner principle
// P27): a finished conversion can be saved as a file, and the download is a
// key visitor action that must leave a record in the backend — the click
// posts result_download to /api/_site/events and the browser receives the
// .txt file. Both waits are registered before the click.
const dlEvent = page
  .waitForResponse((r) => r.url().includes("/api/_site/events") && r.request().method() === "POST", { timeout: 10000 })
  .catch(() => null);
const dlFile = page.waitForEvent("download", { timeout: 10000 }).catch(() => null);
await page.click('[data-tool-action="download-result"]');
const [evDl, dlGot] = await Promise.all([dlEvent, dlFile]);
assert(!!evDl && evDl.ok(), "download recorded in the event log", evDl ? "POST /api/_site/events status " + evDl.status() : "no events request seen");
assert(!!dlGot, "download produces the result file", dlGot ? dlGot.suggestedFilename() : "no download event");

out = await convertTo(page, "ielts", "7", "pte");
// Pearson's July 2025 concordance puts IELTS 7.0 at PTE 63–70 (the
// superseded 2021 table read 65–72).
assert(/(^|\D)63(\D|$)/.test(out), "ielts 7 to pte", "slip: " + out.slice(0, 60));

out = await convertTo(page, "toefl", "100", "ielts");
assert(out.includes("7.0"), "toefl 100 to ielts", "slip: " + out.slice(0, 60));
// The TOEFL table is re-verified against ETS (ets.org, 2026 score scale
// update), so the result names its verified source instead of a re-check note.
assert(out.includes("ets.org"), "toefl result names its verified source", out.includes("ets.org") ? "ets.org named" : "slip: " + out.slice(0, 60));

out = await convertTo(page, "det", "120", "pte");
// DET 120 sits in the published band 6.5 (120–125) on Duolingo's own
// comparison chart (owner decision 2026-11-28, after QA found the old
// 7.0/65 mapping one half-band high); the 6.5 row of Pearson's July 2025
// concordance — the table the engine cites — starts at 55 (the superseded
// 2021 row started at 58).
assert(/(^|\D)55(\D|$)/.test(out), "det 120 to pte", "slip: " + out.slice(0, 60));

// Out of range: refused with the scale, state says error.
// (The walk arrived from a DET conversion — put the PTE pair back first.)
await page.selectOption('#converter select[data-tool-input="source-test"]', "pte");
await page.selectOption('#converter select[data-tool-input="target-test"]', "ielts");
await page.fill('#converter input[data-tool-input="score"]', "95");
await page.click("#converter button.primary");
// P39: the press answers with the ~700 ms busy window before the slip
// settles — wait through it, never read the state blind.
await page.waitForFunction(
  () => document.querySelector("#converter button.primary")?.getAttribute("data-busy") === "true",
  null,
  { timeout: 10000 },
);
await page.waitForFunction(
  () =>
    document.querySelector("#converter")?.getAttribute("data-state") !== "busy" &&
    document.querySelector("#converter button.primary")?.getAttribute("data-busy") !== "true",
  null,
  { timeout: 10000 },
);
const errState = await page.evaluate(() => document.querySelector("#converter")?.getAttribute("data-state") || "none");
assert(errState === "error", "pte 95 refused with its range", "data-state=" + errState);

// Not ready: emptied score keeps the button's shape and says what is missing.
await page.fill('#converter input[data-tool-input="score"]', "");
const notReady = await page.evaluate(() => document.querySelector("#converter button.primary")?.getAttribute("aria-disabled"));
assert(notReady === "true", "not-ready keeps its shape, aria-disabled", "aria-disabled=" + notReady);
// aria-disabled keeps the button pressable for real visitors, so force the
// click Playwright would otherwise refuse; the press must answer by pointing
// at the empty input.
await page.click("#converter button.primary", { force: true });
const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-tool-input") || "none");
assert(focused === "score", "empty press answers, points at the input", "focus moved to " + focused);

// Keyboard: type the score (the tool opens idle — no prefill), Tab lands on
// Convert (the scales sit in "More options" below the answer slot), Enter
// runs it — no mouse anywhere.
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.focus('#converter input[data-tool-input="score"]');
await page.keyboard.type("79");
await page.keyboard.press("Tab"); // to Convert
await page.keyboard.press("Enter");
await page.waitForFunction(slipHasNumber, null, { timeout: 10000 });
const kb = await page.evaluate(() => (document.querySelector("[data-tool-output]")?.textContent || "").replace(/\s+/g, " "));
assert(kb.includes("8.0"), "keyboard conversion", kb.includes("8.0") ? "type 79, Tab to Convert, Enter runs it: " + kb.slice(0, 60) : "got " + kb.slice(0, 60));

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
