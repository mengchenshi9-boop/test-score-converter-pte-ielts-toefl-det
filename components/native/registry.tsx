import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import ContactPage from "./ContactPage";
import IeltsVsPteVsOetVsToeflPage from "./IeltsVsPteVsOetVsToeflPage";
import PrivacyPage from "./PrivacyPage";
import TermsPage from "./TermsPage";
import BandsPage from "./BandsPage";
import DuolingoIeltsEquivalentPage from "./DuolingoIeltsEquivalentPage";
import HowConversionsWorkPage from "./HowConversionsWorkPage";
import ToeflToIeltsConversionPage from "./ToeflToIeltsConversionPage";
import IeltsToPteConverterPage from "./IeltsToPteConverterPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/contact/": ContactPage,
  "/ielts-vs-pte-vs-oet-vs-toefl/": IeltsVsPteVsOetVsToeflPage,
  "/privacy/": PrivacyPage,
  "/terms/": TermsPage,
  "/bands/": BandsPage,
  "/duolingo-english-test-ielts-equivalent/": DuolingoIeltsEquivalentPage,
  "/how-conversions-work/": HowConversionsWorkPage,
  "/toefl-to-ielts-conversion/": ToeflToIeltsConversionPage,
  "/ielts-to-pte-converter/": IeltsToPteConverterPage,
};

