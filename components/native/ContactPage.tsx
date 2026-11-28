// The contact page: the working form meets the eye at once — the site's own
// score slip carrying the message fields. The guidance splits so both grid
// columns carry real content, and the page's sections render in the stored
// order of content/contact.json (form first, then the sections in array
// order: the first beside the form, the rest under the photo). On a phone
// the form comes first.

import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import ContactForm from "./ContactForm";
import { Photo } from "./Photo";
import { renderRich } from "./rich";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type Item = { title: string; body: string };
type Section = { id: string; title?: string; body?: string; items?: Item[] };

function ContactSection({ section }: { section: Section }) {
  return (
    <section id={section.id}>
      <h2>{section.title}{" "}</h2>
      {section.body ? <p>{renderRich(section.body)}{" "}</p> : null}
      {section.items?.length ? (
        <ul className="help-list">
          {section.items.map((item) => (
            <li key={item.title}>
              <strong>{item.title}{" "}</strong>
              <p>{renderRich(item.body)}{" "}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language || "en");
  const sections = content.sections as unknown as Section[];
  // Stored order decides: the first section sits beside the form, the rest
  // follow under the photo — no section is placed by its id.
  const [firstSection, ...laterSections] = sections;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <div className="stage stage-slim">
          <div className="container">
            <div className="doc-col">
              <h1>{content.h1}{" "}</h1>
              <p className="lede">{renderRich(content.heroText)}{" "}</p>
            </div>
          </div>
        </div>
        <div className="container contact-wrap">
          <div className="contact-grid">
            <div className="contact-form-col">
              <ContactForm t={t} />
              {firstSection ? <ContactSection section={firstSection} /> : null}
            </div>
            <div className="contact-help">
              <Photo
                eager
                src="/images/contact-desk.png"
                alt="Black-and-white overhead view of a wooden desk with a dip pen, a handwritten note and sealed envelopes."
                caption="A letter, a pen and sealed envelopes: a message sent to a person who reads it."
              />
              {laterSections.map((section) => (
                <ContactSection key={section.id} section={section} />
              ))}
            </div>
          </div>
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
