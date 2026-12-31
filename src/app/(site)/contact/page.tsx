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
 * ④ Contact Us — paper, centred title, one centred underline form
 * column. No intro, categories, details block, social list or demo
 * link: Rebellion's contact is the form only.
 */
export default async function Contact() {
  const s = await getSettings();
  return (
    <div className="paper contact-page">
      <div className="px-5 pb-32 pt-[27vh] sm:px-10">
        <h1 className="grotesk text-center text-[37px] leading-[42px] sm:text-[56px] lg:text-[64px] lg:leading-[1.02]">
          <span aria-hidden="true" className="mono mr-4 align-middle text-[24px] lg:text-[32px]">④</span>
          Contact Us
        </h1>
        <div className="contact-form-wrap mx-auto mt-[12vh] w-full max-w-[640px]">
          <ContactForm contactEmail={s.contact_email} />
        </div>
      </div>
    </div>
  );
}
