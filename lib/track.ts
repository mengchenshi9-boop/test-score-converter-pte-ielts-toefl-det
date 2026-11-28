// The site's own event helper — the one way the whole site reports a metric
// event. It pushes to window.__shipsiteEvents (visible in any environment,
// previews included), then posts the same event to the site's Worker, which
// keeps it in the shipsite_events D1 table. name, path and props are the
// contract the Worker validates; id and occurred_at are the Worker's.

export type EventProps = Record<string, string | number | boolean>;

export function track(name: string, props: EventProps = {}): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const w = window as typeof window & {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  };
  w.__shipsiteEvents = w.__shipsiteEvents ?? [];
  w.__shipsiteEvents.push({ name, path, at: new Date().toISOString() });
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
