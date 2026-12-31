"use client";

import { useState } from "react";

/**
 * Contact form, underline-only, fields name / email /
 * artist-project / message, outlined submit disabled until valid.
 * No email backend: submitting composes in the visitor's mail app.
 */
export default function ContactForm({ contactEmail }: { contactEmail: string }) {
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
          Artist / project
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
          Send
        </button>
      </div>
    </form>
  );
}
