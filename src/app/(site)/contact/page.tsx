import type { Metadata } from "next";

import ContactForm from "@/components/ContactForm";
import { getSettings } from "@/lib/settings";
import { socialLinks } from "@/lib/settingsSchema";

// Contact details are edited at /admin/settings; refresh at most once a minute.
export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact" },
  description: "Contact Melted Mindz Records: press, sync and licensing, partnerships, demos and general enquiries.",
};
export const revalidate = 60;

/**
 * ④ Contact, verbatim gallery structure: paper, centred title low
 * in the first viewport, one centred form column (underline fields,
 * outlined submit), then the label's details and spelled-out social
 * links in mono underneath. No card grids.
 */
export default async function Contact() {
  const s = await getSettings();
  const socials = socialLinks(s, "contact");

  return (
    <div className="paper">
      <div className="shell pb-32 pt-[18vh] sm:pt-[20vh] lg:pt-[22vh]">
        <p className="mono text-center text-[11px] uppercase tracking-[0.22em] opacity-70">
          Melted Mindz Records
        </p>
        <h1 className="grotesk mt-6 text-center text-[3rem] sm:text-[4rem]">
          <span aria-hidden="true" className="mono mr-4 align-middle text-[1.2rem]">
            ④
          </span>
          Contact
        </h1>
        <p className="mx-auto mt-8 max-w-2xl text-center text-[15px] leading-7 opacity-75">
          {s.contact_intro}
        </p>
        <p className="mono mt-6 text-center text-[11px] uppercase leading-relaxed tracking-[0.16em] opacity-55">
          Press &amp; media · Sync &amp; licensing · Partnerships · General
        </p>

        <div className="mx-auto mt-20 w-full max-w-[640px] lg:mt-24">
          <ContactForm contactEmail={s.contact_email} demoUrl={s.demo_url} />

          {/* Label details, minimal mono under the form */}
          <div className="mono mt-24 space-y-8 border-t border-current/20 pt-12 text-[11px] uppercase leading-relaxed tracking-[0.14em]">
            {s.contact_email ? (
              <p>
                <span className="block opacity-55">General &amp; business enquiries</span>
                <a
                  href={`mailto:${s.contact_email}`}
                  className="mt-1 inline-flex min-h-11 items-center normal-case tracking-normal underline underline-offset-4 transition hover:opacity-70"
                >
                  {s.contact_email}
                </a>
              </p>
            ) : null}

            {s.contact_phone ? (
              <p>
                <span className="block opacity-55">Phone</span>
                <a
                  href={`tel:${s.contact_phone.replace(/[^\d+]/g, "")}`}
                  className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4 transition hover:opacity-70"
                >
                  {s.contact_phone}
                </a>
              </p>
            ) : null}

            {s.contact_address ? (
              <p>
                <span className="block opacity-55">Address</span>
                <span className="mt-1 block whitespace-pre-line normal-case tracking-normal">
                  {s.contact_address}
                </span>
              </p>
            ) : null}

            <p>
              <span className="block opacity-55">Artist submissions</span>
              <span className="mt-1 block normal-case tracking-normal opacity-80">
                {s.contact_submissions}
              </span>
              {s.demo_url ? (
                <a
                  href={s.demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4 transition hover:opacity-70"
                >
                  Get signed ↗
                </a>
              ) : null}
            </p>

            <p>
              <span className="block opacity-55">Response time</span>
              <span className="mt-1 block normal-case tracking-normal opacity-80">
                {s.contact_response}
              </span>
            </p>

            {socials.length > 0 ? (
              <p>
                <span className="block opacity-55">Follow Melted Mindz Records</span>
                <span className="mt-1 flex flex-wrap gap-x-7">
                  {socials.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline underline-offset-4 transition hover:opacity-70"
                    >
                      {link.label}
                    </a>
                  ))}
                </span>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
