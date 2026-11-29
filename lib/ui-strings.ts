// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Chrome
  skipToContent: "Skip to content",
  menuToggle: "Menu",
  headerCta: "Convert a score",

  // Score converter — inputs
  sourceTestLabel: "Your score is on",
  sourceTestAria: "The test you already have a score for",
  scoreLabel: "Your score",
  scoreAria: "Your score on that test",
  scorePlaceholder: "e.g. 79",
  targetTestLabel: "Convert to",
  targetTestAria: "The scale the requirement is written on",

  // Score converter — primary button states
  convertPending: "Type your score",
  convertReady: "Convert score",
  convertWorking: "Reading the tables…",
  errEmpty: "Type the score you want to convert first.",

  // Score converter — the slip
  slipTitle: "Your equivalent",
  slipEquivalent: "{name} equivalent",
  slipSourceBand: "Published band {band} covers {low}–{high} on {name}.",
  // IELTS publishes half bands only — the ±0.25 interval is this engine's
  // internal pivot, never an official published range, so its sentence says so.
  slipSourceBandIelts: "Your {score} on {name} is reported as a half band: {band}.",
  // Duolingo's chart puts every IELTS band below 4.0 in one "0–4" row — the
  // sentence says so instead of quoting a band the chart never split.
  slipSourceBandOpen:
    "Your {score} on {name} sits in the chart's 0–4 row ({low}–{high}), below IELTS band 4.0.",
  slipToeflLegacy:
    "TOEFL iBT equivalents use the pre-2026 0–120 scale: ETS moved the test to 1–6 on 21 January 2026 and reports the comparable 0–120 value on score reports during a two-year transition.",
  slipRulerCaption: "{name}",
  slipSourceLabel: "Source",
  slipChecked: "checked {date}",
  slipRounded: "Rounded to the nearest published step.",
  slipRecheckTagOne: "{name} table pending re-check",
  slipRecheckTagMany: "{names} tables pending re-check",
  slipRecheckNote:
    "Couldn't re-verify this one against the original this round. Treat it as indicative and confirm with your university.",
  slipPrivacy: "Runs in your browser. Your score is never sent or stored.",
  slipStandby: "Type a score above and your equivalent appears here.",
  slipWorking: "Reading the published tables…",

  // Score converter — error states
  errFormat: "Type the score as a number, like 79.",
  errRange: "Enter a score between {min} and {max} — the range {name} reports.",
  errBelowTable:
    "{name} scores below {floor} have no published equivalent: the comparison table starts there. Ask your university which scores they accept.",
  errGap:
    "This score sits in ETS's band 3 ({low}–{high}), which the 2026 IELTS comparison leaves without an equivalent: ETS's own table has no IELTS row there. The nearest published rows are IELTS 5.0 (scores below {low}) and IELTS 5.5 (scores above {high}).",

  // Contact form
  formNameLabel: "Your name",
  formNamePlaceholder: "Optional",
  formEmailLabel: "Your email",
  formEmailPlaceholder: "you@example.com",
  formMessageLabel: "Your message",
  formMessagePlaceholder: "What do you need converted, checked or fixed?",
  formSend: "Send message",
  formSending: "Sending…",
  formSent: "Message received. Thank you; we reply within two working days.",
  formMissing: "Add your email and a short message first.",
  formError: "That didn't go through. Check your connection and try again.",
  formRetention:
    "Your message and email are kept for up to 12 months so we can reply, then deleted. Score inputs are never stored.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) =>
    name in values ? String(values[name]) : slot,
  );
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(
    amount,
  );
}
