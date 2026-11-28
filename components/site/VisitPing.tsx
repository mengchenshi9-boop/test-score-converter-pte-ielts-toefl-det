"use client";

// The site's own analytics: one page_view per page view, on every page (the
// header renders it). The first page view of a browser tab — or a view whose
// referrer is another host — is marked entrance: true; returning says whether
// this browser opened the site on an earlier day; landing keeps the tab's
// first path so a later checkout can name where the visit began.

import { useEffect } from "react";
import { track } from "@/lib/track";

export default function VisitPing() {
  useEffect(() => {
    try {
      let external = false;
      if (document.referrer) {
        try {
          external = new URL(document.referrer).host !== window.location.host;
        } catch {
          external = false;
        }
      }
      const firstOfTab = !window.sessionStorage.getItem("shipsite-entrance");
      const entrance = external || firstOfTab;
      const today = new Date().toISOString().slice(0, 10);
      const firstDay = window.localStorage.getItem("shipsite-first-day");
      const returning = Boolean(firstDay) && firstDay !== today;
      if (!firstDay) window.localStorage.setItem("shipsite-first-day", today);
      if (entrance) {
        window.sessionStorage.setItem("shipsite-entrance", "1");
        window.sessionStorage.setItem("shipsite-landing", window.location.pathname);
      }
      const props: Record<string, string | number | boolean> = { entrance, returning };
      const landing = window.sessionStorage.getItem("shipsite-landing");
      if (landing) props.landing = landing;
      track("page_view", props);
    } catch {
      // Analytics must never break the page.
    }
  }, []);
  return null;
}
