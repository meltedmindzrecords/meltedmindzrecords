import type { Metadata } from "next";

import { LinkIcon } from "@/components/Icons";
import { getSettings } from "@/lib/settings";
import { socialLinks } from "@/lib/settingsSchema";

// Contact details are edited at /admin/settings; refresh at most once a minute.
export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact" },
  description: "Contact Melted Mindz Records: press, sync and licensing, partnerships, demos and general enquiries.",
};
export const revalidate = 60;

export default async function Contact() {
  const s = await getSettings();
  const socials = socialLinks(s, "contact");
  return (
    <div className="bg-black text-white">

      {/* HERO */}
      <section className="border-b border-white/10 px-6 pb-20 pt-32 sm:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-white/75">
            Melted Mindz Records
          </p>

          <h1 className="display text-6xl sm:text-8xl">
            Contact
          </h1>

          <p className="mt-8 max-w-2xl text-lg leading-8 text-white/75 sm:text-xl">
            {s.contact_intro}
          </p>
        </div>
      </section>

      {/* CONTACT */}
      <section className="px-6 py-20 sm:px-10 lg:px-16">
        <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-2">

          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/70">
              Get in Touch
            </p>

            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
              Let’s talk.
            </h2>

            <p className="mt-6 max-w-xl text-base leading-7 text-white/75">
              Whether you are reaching out regarding an artist, release,
              business opportunity, media request, or another label-related
              matter, our team is available through the contact information
              below.
            </p>

            <div className="mt-10">
              {s.contact_email && (
              <a
                href={`mailto:${s.contact_email}`}
                className="group inline-flex items-center border-b border-white/30 pb-2 text-lg font-medium transition hover:border-white"
              >
                {s.contact_email}

                <span className="ml-3 text-white/70 transition-transform group-hover:translate-x-1">
                  →
                </span>
              </a>
              )}
            </div>
          </div>

          <div className="border border-white/10 bg-white/[0.02] p-8 sm:p-10">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/70">
              Contact Information
            </p>

            <div className="mt-8 space-y-8">

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                  General & Business Inquiries
                </p>

                <a
                  href={`mailto:${s.contact_email}`}
                  className="mt-2 block break-all text-base text-white transition hover:text-white/75"
                >
                  {s.contact_email}
                </a>
              </div>

              {s.contact_phone && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                    Phone
                  </p>
                  <a
                    href={`tel:${s.contact_phone.replace(/[^\d+]/g, "")}`}
                    className="mt-2 block text-base text-white transition hover:text-white/75"
                  >
                    {s.contact_phone}
                  </a>
                </div>
              )}

              {s.contact_address && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                    Address
                  </p>
                  <p className="mt-2 whitespace-pre-line text-base leading-7 text-white">{s.contact_address}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                  Artist Submissions
                </p>

                <p className="mt-2 text-sm leading-6 text-white/75">
                  {s.contact_submissions}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/70">
                  Response Time
                </p>

                <p className="mt-2 text-sm leading-6 text-white/75">
                  {s.contact_response}
                </p>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* ROUTED ENQUIRIES */}
      <section className="border-t border-white/10 px-6 py-16 sm:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/70">Choose a route</p>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Who are you reaching?</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Press & media", text: "Interviews, features and press requests.", subject: "Press enquiry" },
              { title: "Sync & licensing", text: "Film, television, games and advertising use.", subject: "Sync and licensing enquiry" },
              { title: "Partnerships", text: "Brand, live and business partnerships.", subject: "Partnership enquiry" },
              { title: "Artist submissions", text: "Use the Get Signed route so demos reach the right place.", subject: "Artist submission" },
              { title: "General", text: "Anything else label-related.", subject: "General enquiry" },
            ].map((route) => (
              <a
                key={route.title}
                href={route.title === "Artist submissions" ? s.demo_url : `mailto:${s.contact_email}?subject=${encodeURIComponent(route.subject)}`}
                {...(route.title === "Artist submissions" ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group border border-white/15 p-6 transition hover:border-white hover:bg-white/[0.04]"
              >
                <span className="display block text-[2rem]">{route.title}</span>
                <span className="mt-3 block leading-7 text-white/70">{route.text}</span>
                <span className="caps mt-5 inline-block text-[12px] text-white underline underline-offset-4">
                  {route.title === "Artist submissions" ? "Get signed ↗" : "Email the label →"}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* SOCIALS */}
      <section className="border-t border-white/10 px-6 py-16 sm:px-10 lg:px-16">
        <div className="mx-auto max-w-7xl">

          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/70">
            Follow Melted Mindz Records
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            {socials.map((l) => (
              <a
                key={l.label}
                href={l.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={l.label}
                className="caps inline-flex min-h-12 items-center gap-2.5 border border-white/25 px-5 py-3 text-[12px] transition hover:border-white hover:bg-white hover:text-black"
              >
                <LinkIcon label={l.label} className="text-lg" /> {l.label}
              </a>
            ))}
          </div>

        </div>
      </section>

    </div>
  );
}