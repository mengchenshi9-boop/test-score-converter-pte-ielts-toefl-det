// The site's one event helper — the one way the whole site reports a metric
// event. It reports each event the contract's three ways: it pushes to
// window.__shipsiteEvents (visible in any environment, previews included),
// sends it to every analytics platform the page has loaded (GA4's gtag is
// the one this site renders, from site-config's analyticsTags — production
// only, where the tag script loads), and posts the same event to the site's
// Worker, which keeps it in the shipsite_events D1 table. name, path and
// props are the contract the Worker validates; id and occurred_at are the
// Worker's. The site runs in aggregate analytics mode (runtimePrivacy), so
// no session or visitor identifier travels anywhere.

export type EventProps = Record<string, string | number | boolean>;

// An attempt id for the task events (task_start / task_complete /
// task_error): in memory only, generated fresh on this page load, never a
// cookie, sessionStorage, localStorage or cross-visit identifier. One id per
// conversion attempt; the analytics dashboard groups a first start →
// complete/error by it, never by press.
export function newAttemptId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "att_" + Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function track(name: string, props: EventProps = {}): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const w = window as typeof window & {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
    gtag?: (...args: unknown[]) => void;
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  };
  w.__shipsiteEvents = w.__shipsiteEvents ?? [];
  w.__shipsiteEvents.push({ name, path, at: new Date().toISOString() });
  try {
    // The analytics platforms the page has actually loaded; on the preview
    // no tag loads, so nothing is sent there.
    if (typeof w.gtag === "function") w.gtag("event", name, props);
    if (typeof w.clarity === "function") w.clarity("event", name);
  } catch {
    // Reporting must never break the page.
  }
  try {
    const body = JSON.stringify({ name, path, props });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/_site/events",
        new Blob([body], { type: "application/json" }),
      );
    } else {
      void fetch("/api/_site/events", {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
        keepalive: true,
      });
    }
  } catch {
    // Reporting must never break the page.
  }
}
