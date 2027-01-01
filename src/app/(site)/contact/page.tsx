import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { getSettings } from "@/lib/settings";
export const metadata: Metadata = {
  title: "Contact Us",
  alternates: { canonical: "/contact" },
  description: "Contact Melted Mindz Records.",
};
export const revalidate = 60;
/**
 * ④ Contact Us — paper, liquid heading, one centred underline form
 * column: label/rule 13px, 110px field pitch, SEND at y735 desktop.
 */
export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="paper contact-page">
      <div className="contact-inner">
        <h1 className="inner-heading contact-heading">
          <span aria-hidden="true" className="circled-num">4</span>
          Contact Us
        </h1>
        <div className="contact-form-wrap">
          <ContactForm contactEmail={s.contact_email} />
        </div>
      </div>
    </div>
  );
}
