"use client";

// The site's shared chrome: the header and footer every page renders. A new
// site gets no chrome from the platform; this file is the site's own. It is a
// client component because aria-current must follow the real URL (usePathname),
// so its links, brand and smallprint arrive as props (config) and its words
// come from lib/ui-strings — never a literal sentence, never lib/site-config
// at run time.

import { useState } from "react";
import { usePathname } from "next/navigation";
import { uiStringsFor } from "@/lib/ui-strings";
import VisitPing from "./VisitPing";
import type { NativeRouteProps } from "../native/registry";

type ChromeConfig = NativeRouteProps["config"];

type ChromeProps = {
  config: ChromeConfig;
  /** Optional: the page's own path. aria-current prefers the real URL. */
  currentPath?: string;
};

// Nav hrefs carry the trailing slash of the exported route; the live pathname
// may not. Compare both from a trimmed form.
const cleanPath = (path: string) => {
  const trimmed = path.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
};

function BrandMark({ config }: { config: ChromeConfig }) {
  return (
    <a className="brand" href="/" aria-label={config.brandName}>
      {config.brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="brand-logo"
          src={config.brandLogo}
          alt=""
          width={28}
          height={28}
        />
      ) : null}
      <span>{config.brandName}</span>
    </a>
  );
}

export function SiteHeader({ config, currentPath }: ChromeProps) {
  const t = uiStringsFor(config.language || "en");
  const pathname = usePathname() ?? currentPath ?? "/";
  const current = cleanPath(pathname);
  const isCurrent = (href: string) => cleanPath(href) === current;
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  const navLink = (item: ChromeConfig["nav"][number], onPick?: () => void) => (
    <a
      key={item.href}
      href={item.href}
      aria-current={isCurrent(item.href) ? "page" : undefined}
      onClick={onPick}
    >
      {item.label}{" "}
    </a>
  );

  return (
    <header className="site chrome-head">
      {/* The site's own analytics: marks this page view once per tab. */}
      <VisitPing />
      <a className="skip" href="#main">
        {t.skipToContent}
      </a>
      <div className="container chrome-bar">
        <BrandMark config={config} />
        <nav className="chrome-nav" aria-label="Main">
          {config.nav.map((item) => navLink(item))}
        </nav>
        <a className="btn-primary chrome-cta" href="/#converter">
          {t.headerCta}
        </a>
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {t.menuToggle}
        </button>
      </div>
      {/* The drawer stays in the DOM so the phone header always carries its
          menu; `hidden` keeps it closed for visitors and assistive tech. */}
      <nav
        id="site-menu"
        className="chrome-drawer"
        aria-label="Main"
        hidden={!menuOpen}
      >
        {config.nav.map((item) => navLink(item, closeMenu))}
        <a className="btn-primary chrome-cta" href="/#converter" onClick={closeMenu}>
          {t.headerCta}
        </a>
      </nav>
    </header>
  );
}

export function SiteFooter({ config }: ChromeProps) {
  return (
    <footer className="site foot" id="footer">
      <div className="container">
        <div className="cols">
          <div className="foot-brand">
            <BrandMark config={config} />
          </div>
          {(config.footerGroups ?? []).map((group) => (
            <div key={group.title} className="foot-col">
              <p className="foot-title">{group.title}{" "}</p>
              {group.links.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}{" "}
                </a>
              ))}
            </div>
          ))}
        </div>
        <p className="smallprint">{config.footerNote}</p>
      </div>
    </footer>
  );
}
