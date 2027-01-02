import { LinkIcon } from "@/components/Icons";

export type NamedLink = { label: string; href: string | null | undefined };

/** Only links that exist are shown. Nothing renders when there are none. */
export function present(links: NamedLink[]) {
  return links.filter((l): l is { label: string; href: string } => !!l.href);
}

/** Streaming buttons: solid white first, outlined after. */
export function StreamButtons({ links }: { links: NamedLink[] }) {
  const shown = present(links);
  if (shown.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {shown.map(({ label, href }, i) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={
            i === 0
              ? "caps inline-flex min-h-11 items-center gap-2.5 bg-molten px-6 py-3.5 text-[13px] text-black transition hover:-translate-y-0.5 hover:bg-white"
              : "caps inline-flex min-h-11 items-center gap-2.5 border border-white/50 px-6 py-3.5 text-[13px] text-white transition hover:border-white hover:bg-white hover:text-black"
          }
        >
          <LinkIcon label={label} className="text-base" />
          {label}
        </a>
      ))}
    </div>
  );
}

/** Round social icons. */
export function SocialIcons({
  links,
  size = "md",
  labelPrefix,
}: {
  links: NamedLink[];
  size?: "sm" | "md";
  /** e.g. the artist name, so screen readers hear "LIL Rappy on Spotify". */
  labelPrefix?: string;
}) {
  const shown = present(links);
  if (shown.length === 0) return null;
  const box = size === "sm" ? "h-11 w-11 text-base" : "h-12 w-12 text-lg";
  return (
    <div className="flex flex-wrap gap-3">
      {shown.map(({ label, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={labelPrefix ? `${labelPrefix} on ${label}` : label}
          title={label}
          className={`flex ${box} items-center justify-center rounded-full border border-white/25 text-white transition hover:border-white hover:bg-white hover:text-black`}
        >
          <LinkIcon label={label} />
        </a>
      ))}
    </div>
  );
}
