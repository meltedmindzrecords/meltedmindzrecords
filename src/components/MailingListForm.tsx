"use client";

import Link from "next/link";
import { useId, useState } from "react";

/**
 * Atlantic-style mailing-list block: heading, email field, Submit button and
 * marketing checkbox. Posts to /api/newsletter, the same endpoint the footer
 * form uses.
 */
export default function MailingListForm({ title }: { title: string }) {
  const id = useId();
  const emailId = `mailing-email-${id}`;
  const [email, setEmail] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [error, setError] = useState("");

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
    <div className="border border-white/15 bg-zinc-950 px-5 py-10 text-center sm:px-10 sm:py-12">
      <h2 className="text-2xl font-bold text-white sm:text-3xl">{title}</h2>
      {state === "done" ? (
        <p className="mx-auto mt-4 max-w-md text-white/70">You&rsquo;re in. Watch your inbox.</p>
      ) : (
        <form onSubmit={handleSubmit} className="mx-auto mt-6 w-full max-w-lg">
          <div className="flex gap-3">
            <label htmlFor={emailId} className="sr-only">
              Email address
            </label>
            <input
              id={emailId}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full min-w-0 border border-white/40 bg-white/10 px-4 py-3.5 text-base text-white outline-none placeholder:text-white/60 focus:border-white"
            />
            <button
              type="submit"
              disabled={state === "loading"}
              className="caps shrink-0 bg-molten px-6 py-3.5 text-[13px] text-black transition hover:bg-white disabled:opacity-50"
            >
              {state === "loading" ? "Submitting…" : "Submit"}
            </button>
          </div>
          <label className="mt-4 flex items-start gap-3 text-left text-xs leading-relaxed text-white/70">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-molten"
            />
            <span>
              I want Melted Mindz Records to send me marketing messages. See our{" "}
              <Link href="/privacy-policy" className="underline hover:text-white">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {state === "error" && <p className="mt-3 text-sm text-white">{error}</p>}
        </form>
      )}
    </div>
  );
}
