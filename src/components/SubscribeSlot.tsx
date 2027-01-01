"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Emblem from "@/components/Emblem";

/**
 * Fixed subscribe device, bottom-right, fully on-screen.
 * Desktop trigger is a detailed 140x100 housing (screen, emblem,
 * slot, mono label); mobile it is the tall portrait device from
 * Theodore's screenshot. Panel: 240x290 black, top-rounded,
 * flush with the bottom edge, emblem centred, dual × marks,
 * mono title 13px, underline email, dark button, mono footnote.
 * Posts to /api/newsletter. Hidden on /contact and admin.
 */
export default function SubscribeSlot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const emailId = `subscribe-email-${id}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname?.startsWith("/contact") || pathname?.startsWith("/admin")) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setState("loading");
    setError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, marketingConsent: true }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setState("done");
      setEmail("");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="subscribe-wrap">
      {open ? (
        <div id={`subscribe-panel-${id}`} className="subscribe-panel">
          <span aria-hidden="true" className="subscribe-x subscribe-x--left">×</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close mailing list signup"
            className="subscribe-x subscribe-x--right"
          >
            ×
          </button>
          <Emblem className="subscribe-emblem" />
          <p className="subscribe-title mono">New music first</p>
          {state === "done" ? (
            <p className="subscribe-done grotesk" role="status">
              You&rsquo;re in. New releases and label news will land in your inbox.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="subscribe-form">
              <label htmlFor={emailId} className="sr-only">
                Email address
              </label>
              <input
                ref={inputRef}
                id={emailId}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="subscribe-email mono"
              />
              {state === "error" ? (
                <p className="subscribe-error" role="alert">{error}</p>
              ) : null}
              <button type="submit" disabled={state === "loading"} className="subscribe-submit mono">
                {state === "loading" ? "Joining…" : "Sign up"}
              </button>
            </form>
          )}
          <p className="subscribe-footnote mono">No spam. Unsubscribe anytime.</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          aria-expanded={open}
          aria-controls={`subscribe-panel-${id}`}
          aria-label="Open mailing list signup"
          className="subscribe-slot"
        >
          <span className="subscribe-screen" aria-hidden="true">
            <span className="subscribe-slot-line" />
            <Emblem className="subscribe-trigger-emblem" />
            <span className="mono subscribe-screen-label">Subscribe</span>
            <span className="mono subscribe-micro">MMR · Mail · 001</span>
            <span className="subscribe-dots">
              <i /><i /><i />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}
