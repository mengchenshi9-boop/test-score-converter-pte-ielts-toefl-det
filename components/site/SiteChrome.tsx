// The site's shared chrome: the header and footer every page renders. A new
// site gets no chrome from the platform; this file is the site's own. It
// reads its links, brand and smallprint from lib/site-config and its words
// from lib/ui-strings — never a literal sentence in markup.

import { normalizeRoutePath, siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

function BrandMark() {
  return (
    <a className="brand" href="/" aria-label={siteConfig.brandName}>
      {siteConfig.brandLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={siteConfig.brandLogo} alt="" width={28} height={28} />
      ) : null}
      <span>{siteConfig.brandName}</span>
    </a>
  );
}

export function SiteHeader({ path }: { path: string }) {
  const t = uiStringsFor(siteConfig.language || "en");
  const current = normalizeRoutePath(path);
  const isCurrent = (href: string) => normalizeRoutePath(href) === current;
  return (
    <header className="site chrome-head">
      <a className="skip" href="#main">
        {t.skipToContent}
      </a>
      <div className="container chrome-bar">
        <BrandMark />
        <nav className="chrome-nav" aria-label="Main">
          {siteConfig.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.href) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <a className="btn-primary chrome-cta" href="/#converter">
          {t.headerCta}
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site foot">
      <div className="container">
        <div className="cols">
          <div className="foot-brand">
            <BrandMark />
          </div>
          {(siteConfig.footerGroups ?? []).map((group) => (
            <div key={group.title} className="foot-col">
              <p className="foot-title">{group.title}</p>
              {group.links.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
            </div>
          ))}
        </div>
        <p className="smallprint">{siteConfig.footerNote}</p>
      </div>
    </footer>
  );
}
