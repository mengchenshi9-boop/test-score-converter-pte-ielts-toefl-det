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
import ToeflToIeltsConversionPage from "./ToeflToIeltsConversionPage";
import PteIeltsConcordancePage from "./PteIeltsConcordancePage";
import PteScoreCalculatorPage from "./PteScoreCalculatorPage";
import IeltsToeflScoreComparisonPage from "./IeltsToeflScoreComparisonPage";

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
  "/toefl-to-ielts-conversion/": ToeflToIeltsConversionPage,
  "/pte-ielts-concordance/": PteIeltsConcordancePage,
  "/pte-score-calculator/": PteScoreCalculatorPage,
  "/ielts-toefl-score-comparison/": IeltsToeflScoreComparisonPage,
};

