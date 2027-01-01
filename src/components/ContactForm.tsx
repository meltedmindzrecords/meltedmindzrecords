"use client";

import { useState } from "react";

/**
 * Contact form: name / email / message, label+rule 13px, 110px
 * field pitch on desktop so SEND lands at y735. No email backend:
 * submitting composes in the visitor's mail app.
 */
export default function ContactForm({ contactEmail }: { contactEmail: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const valid = Boolean(contactEmail) && name.trim().length > 0 && emailValid && message.trim().length > 0;

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid) return;
    const subject = `Website enquiry — ${name.trim()}`;
    const body = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      "",
      message.trim(),
    ].join("\n");
    window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form onSubmit={submit} noValidate className="contact-form">
      <div className="contact-field">
        <label htmlFor="contact-name" className="contact-label mono">Name</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="contact-input grotesk"
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-email" className="contact-label mono">Email</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={email.length > 0 && !emailValid ? true : undefined}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="contact-input grotesk"
        />
      </div>
      <div className="contact-field">
        <label htmlFor="contact-message" className="contact-label mono">Message</label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={2}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="contact-input contact-textarea grotesk"
        />
      </div>
      <button type="submit" disabled={!valid} className="contact-send mono">
        Send
      </button>
    </form>
  );
}
