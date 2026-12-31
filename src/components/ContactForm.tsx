"use client";

import { useState } from "react";

/**
 * Contact form, underline-only in the paper system. There is no
 * email backend behind this site, so submitting honestly composes
 * a message in the visitor's own mail app addressed to the label —
 * nothing is sent from, or stored by, the website. Demo
 * submissions are routed to the Get Signed page instead.
 */
export default function ContactForm({
  contactEmail,
  demoUrl,
}: {
  contactEmail: string;
  demoUrl?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [project, setProject] = useState("");
  const [message, setMessage] = useState("");

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const valid = Boolean(contactEmail) && name.trim().length > 0 && emailValid && message.trim().length > 0;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid) return;
    const subject = project.trim()
      ? `Website enquiry — ${project.trim()}`
      : `Website enquiry — ${name.trim()}`;
    const body = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      ...(project.trim() ? [`Artist / project: ${project.trim()}`] : []),
      "",
      message.trim(),
    ].join("\n");
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const labelClass =
    "mono block text-[11px] uppercase tracking-[0.18em] opacity-55";
  const fieldClass =
    "mt-1 w-full rounded-none border-0 border-b border-current/35 bg-transparent px-0 py-3 text-base outline-none transition placeholder:opacity-40 focus:border-current";

  return (
    <form onSubmit={submit} noValidate className="space-y-16">
      <div>
        <label htmlFor="contact-name" className={labelClass}>
          Name
        </label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-email" className={labelClass}>
          Email
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={email.length > 0 && !emailValid ? true : undefined}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-project" className={labelClass}>
          Artist / project <span className="normal-case tracking-normal">(if relevant)</span>
        </label>
        <input
          id="contact-project"
          name="project"
          type="text"
          autoComplete="off"
          value={project}
          onChange={(event) => setProject(event.target.value)}
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="contact-message" className={labelClass}>
          Message
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={7}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className={`${fieldClass} resize-y leading-7`}
        />
      </div>

      <div>
        <button
          type="submit"
          disabled={!valid}
          className="mono inline-flex min-h-12 items-center border border-current px-8 py-4 text-[11px] uppercase tracking-[0.18em] transition enabled:hover:bg-[#111] enabled:hover:text-[#e7e5e0] disabled:cursor-not-allowed disabled:opacity-35"
        >
          Send via email
        </button>
        <p className="mono mt-6 text-[11px] uppercase leading-relaxed tracking-[0.14em] opacity-55">
          {contactEmail
            ? "Opens your mail app, addressed to the label — nothing is sent from this site."
            : "Email is not configured right now — reach the label through the links below."}
        </p>
        {demoUrl ? (
          <p className="mono mt-4 text-[11px] uppercase leading-relaxed tracking-[0.14em] opacity-55">
            Submitting a demo? Use{" "}
            <a
              href={demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 opacity-100 transition hover:opacity-70"
            >
              Get signed ↗
            </a>{" "}
            so it reaches the right place.
          </p>
        ) : null}
      </div>
    </form>
  );
}
