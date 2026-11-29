"use client";

// The owner's analytics tags. Shipsite keeps lib/site-config.json's
// analyticsTags current from the owner's settings, so the ids are read from
// the config here — never written into code, never an env var read at build
// time — and an id change needs no code change.
//
// The tags load on the production build only (NEXT_PUBLIC_BUILD_ENV=production,
// inlined at compile time): a preview build must never send traffic to the
// owner's analytics. The component renders nothing; the effect below appends
// each vendor tag to document.head. Every URL named in this file is one of
// the four analytics vendors' own.

import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";
import type { AnalyticsTagsConfig } from "@/lib/site-config";

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
    /** Clarity's queue function carries its pending calls in .q. */
    clarity: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

export default function AnalyticsTags() {
  useEffect(() => {
    // NEXT_PUBLIC_BUILD_ENV is inlined at build time and reads "production"
    // only in the production compile, so a preview build returns here and
    // appends nothing.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags: AnalyticsTagsConfig | undefined = siteConfig.analyticsTags;
    if (!tags || typeof tags !== "object") return;

    const loadScript = (src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      for (const [name, value] of Object.entries(attrs)) {
        script.setAttribute(name, value);
      }
      document.head.appendChild(script);
    };

    try {
      // Google Analytics 4 (gtag.js): the vendor's dataLayer bootstrap as
      // ordinary code, then the gtag.js script itself.
      if (typeof tags.ga4 === "string" && tags.ga4) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () {
          window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
        window.gtag("config", tags.ga4);
        loadScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}`);
      }

      // Microsoft Clarity: seed the queue function once, then load its tag.
      if (typeof tags.clarity === "string" && tags.clarity) {
        if (typeof window.clarity !== "function") {
          window.clarity = function () {
            (window.clarity.q = window.clarity.q || []).push(arguments);
          } as typeof window.clarity;
        }
        loadScript(`https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}`);
      }

      // Cloudflare Web Analytics: the beacon carries the token in its
      // data-cf-beacon attribute.
      if (typeof tags.cloudflare === "string" && tags.cloudflare) {
        loadScript("https://static.cloudflareinsights.com/beacon.min.js", {
          "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
        });
      }

      // Plausible: the script URL and reporting domain both come from the
      // config; the domain falls back to the host the page is served on.
      const plausible = tags.plausible;
      if (plausible && typeof plausible.src === "string" && plausible.src) {
        const domain =
          typeof plausible.domain === "string" && plausible.domain
            ? plausible.domain
            : window.location.hostname;
        loadScript(plausible.src, { "data-domain": domain });
      }
    } catch {
      // An analytics failure must never break the page.
    }
  }, []);

  return null;
}
