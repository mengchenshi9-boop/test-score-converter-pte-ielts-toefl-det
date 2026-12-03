"use client";

// The contact form, styled as one of the site's score slips. The platform
// contract it satisfies: form[data-shipsite-contact], an email field, a
// message textarea, a submit button and a status line the site's own code
// writes the answer into. The Worker stores the message in D1.

import { useState, type FormEvent } from "react";
import { type UiStrings } from "@/lib/ui-strings";

type Phase = "idle" | "sending" | "sent" | "missing" | "error";

export default function ContactForm({ t }: { t: UiStrings }) {
  const [phase, setPhase] = useState<Phase>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!email || !message) {
      setPhase("missing");
      return;
    }
    setPhase("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "").trim(),
          email,
          message,
          path: window.location.pathname,
        }),
      });
      const out = (await response.json().catch(() => ({}))) as { ok?: boolean };
      if (response.ok && out.ok) {
        setPhase("sent");
        form.reset();
      } else {
        setPhase("error");
      }
    } catch {
      setPhase("error");
    }
  }

  const statusText =
    phase === "sent"
      ? t.formSent
      : phase === "missing"
        ? t.formMissing
        : phase === "error"
          ? t.formError
          : "";
  const statusClass = phase === "sent" ? "contact-status ok" : phase === "missing" || phase === "error" ? "contact-status bad" : "contact-status";

  return (
    <form className="tool contact-form" data-shipsite-contact noValidate onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="cf-name">{t.formNameLabel}</label>
        <input id="cf-name" name="name" type="text" autoComplete="name" placeholder={t.formNamePlaceholder} />
      </div>
      <div className="field">
        <label htmlFor="cf-email">{t.formEmailLabel}</label>
        <input
          id="cf-email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={t.formEmailPlaceholder}
        />
      </div>
      <div className="field">
        <label htmlFor="cf-message">{t.formMessageLabel}</label>
        <textarea id="cf-message" name="message" rows={6} placeholder={t.formMessagePlaceholder} />
      </div>
      <p className="form-note" data-shipsite-retention>
        {t.formRetention}
      </p>
      <button className="primary" type="submit">
        {phase === "sending" ? t.formSending : t.formSend}
      </button>
      <p className={statusClass} data-shipsite-status role="status" aria-live="polite">
        {statusText}
      </p>
    </form>
  );
}
