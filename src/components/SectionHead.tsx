import Link from "next/link";

/**
 * Numbered section heading in the gallery system: circled number as
 * the wayfinding spine, mono eyebrow, sentence-case grotesque title
 * at a restrained size -- the drama is the empty space around it,
 * not the type size. No scroll reveal (motion restraint).
 */
export default function SectionHead({
  index,
  eyebrow,
  title,
  link,
  id,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  link?: { href: string; label: string };
  id?: string;
}) {
  return (
    <div className="mb-16 flex flex-wrap items-start justify-between gap-x-8 gap-y-6 sm:mb-24">
      <div>
        <p className="mono flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-white/70">
          <span>{eyebrow}</span>
        </p>
        <h2 id={id} className="grotesk mt-5 flex items-baseline gap-4 text-[2.6rem] text-white sm:text-[3.6rem]">
          {index ? (
            <span className="section-number mono translate-y-1 text-[13px]" aria-hidden="true">
              {index}
            </span>
          ) : null}
          <span>{title}</span>
        </h2>
      </div>
      {link && (
        <Link
          href={link.href}
          className="mono inline-flex min-h-11 items-center border border-current px-5 py-2.5 text-[11px] uppercase tracking-[0.16em] opacity-80 transition hover:opacity-100"
        >
          {link.label}
        </Link>
      )}
    </div>
  );
}
