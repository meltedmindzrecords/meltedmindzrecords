"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef, useState } from "react";

/**
 * Fixed subscribe coin-slot, bottom-right (gallery system): a small
 * dark-red slot that expands upward into a black panel with an
 * underline email field and an outlined button. Posts to the same
 * /api/newsletter endpoint as the footer form. Hidden on /contact
 * (the form there is the funnel) and admin. On phones the slot is
 * square and the panel becomes a bottom sheet.
 */
export default function SubscribeSlot() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const emailId = `subscribe-email-${id}`;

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
        body: JSON.stringify({ email, marketingConsent }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Something went wrong");
      setState("done");
      setEmail("");
      setMarketingConsent(false);
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-[70] sm:bottom-6 sm:right-6">
      {open ? (
        <div className="w-[calc(100vw-2rem)] max-w-[340px] bg-[#0a0a0a] p-6 text-white shadow-[0_30px_70px_rgba(0,0,0,0.55)] ring-1 ring-white/15">
          <div className="flex items-start justify-between gap-4">
            <p className="mono text-[11px] uppercase tracking-[0.2em] text-white/70">
              Mailing list
            </p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close mailing list signup"
              className="mono flex min-h-11 items-center px-2 text-[11px] uppercase tracking-[0.16em] text-white/70 hover:text-white"
            >
              Close
            </button>
          </div>
          <p className="grotesk mt-2 text-[1.6rem] leading-tight">
            New music first.
          </p>
          <p className="mt-2 text-sm leading-6 text-white/70">
            New releases and label news from the roster. No spam.
          </p>
          {state === "done" ? (
            <p className="mt-5 text-white/85" role="status">
              You&rsquo;re in. New releases and label news will land in your inbox.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5">
              <label htmlFor={emailId} className="mono text-[11px] uppercase tracking-[0.16em] text-white/60">
                Email address
              </label>
              <input
                ref={inputRef}
                id={emailId}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="field-underline text-white placeholder:text-white/40"
              />
              <label className="mt-4 flex items-start gap-3 text-left text-xs leading-relaxed text-white/70">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-molten"
                />
                <span>
                  Yes, email me news and marketing from Melted Mindz Records. See our{" "}
                  <Link href="/privacy-policy" className="underline hover:text-white">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {state === "error" ? (
                <p className="mt-3 text-sm text-white" role="alert">{error}</p>
              ) : null}
              <button
                type="submit"
                disabled={state === "loading"}
                className="mono mt-6 flex min-h-11 w-full items-center justify-center border border-white px-6 py-3 text-[11px] uppercase tracking-[0.2em] text-white transition hover:bg-white hover:text-black disabled:opacity-50"
              >
                {state === "loading" ? "Joining…" : "Sign up"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            requestAnimationFrame(() => inputRef.current?.focus());
          }}
          aria-expanded={false}
          aria-label="Open mailing list signup"
          className="subscribe-slot flex h-16 w-16 flex-col items-center justify-center gap-2 px-3 text-white transition hover:brightness-125 sm:h-16 sm:w-[110px]"
        >
          <span className="slot-line block w-full max-w-[64px]" aria-hidden="true" />
          <span className="mono text-[10px] uppercase tracking-[0.22em]">Subscribe</span>
        </button>
      )}
    </div>
  );
}
