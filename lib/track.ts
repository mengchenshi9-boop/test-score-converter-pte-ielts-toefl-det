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
    let queued = false;
    if (navigator.sendBeacon) {
      // sendBeacon can refuse to queue (e.g. the page is mid-unload after a
      // download click) — it reports that in its return value.
      queued = navigator.sendBeacon(
        "/api/_site/events",
        new Blob([body], { type: "application/json" }),
      );
    }
    if (!queued) {
      void fetch("/api/_site/events", {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Reporting must never break the page.
  }
}

// For the events that must survive what happens the instant after them — the
// download click that can hand the page over while a beacon is still in
// flight. It records like track() but the caller can await it: the promise
// settles when the POST has been sent (keepalive, so it outlives the page),
// or after ms, so an offline visitor still gets their file.
export async function trackWait(
  name: string,
  props: EventProps = {},
  ms = 1500,
): Promise<void> {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const w = window as typeof window & {
    __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  };
  w.__shipsiteEvents = w.__shipsiteEvents ?? [];
  w.__shipsiteEvents.push({ name, path, at: new Date().toISOString() });
  const body = JSON.stringify({ name, path, props });
  const sent = new Promise<void>((resolve) => {
    try {
      fetch("/api/_site/events", {
        method: "POST",
        body,
        headers: { "content-type": "application/json" },
        keepalive: true,
      }).then(
        () => resolve(),
        () => resolve(),
      );
    } catch {
      resolve();
    }
  });
  await Promise.race([sent, new Promise<void>((r) => setTimeout(r, ms))]);
}

// One attempt id per page load, kept in memory only (never persisted, never
// sent anywhere else): the task events of one conversion attempt —
// task_start, task_complete, export, task_error — all carry it, so the
// backend can group one visitor's attempt without ever seeing the score.
let attempt = "";
export function attemptId(): string {
  if (typeof window === "undefined") return "";
  if (attempt.length === 0) {
    const c = globalThis.crypto;
    attempt =
      c && typeof c.randomUUID === "function"
        ? c.randomUUID()
        : Array.from({ length: 2 }, () =>
            Math.floor(Math.random() * 0xffffffff)
              .toString(16)
              .padStart(8, "0"),
          ).join("");
  }
  return attempt;
}
