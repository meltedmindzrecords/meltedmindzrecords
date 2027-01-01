/**
 * Melted Mindz emblem: own molten-star mark (irregular starburst
 * with a hot core), drawn as SVG so it scales from the 30px header
 * lockup to the 280px loader emblem without raster assets.
 */
export default function Emblem({
  className = "",
  core = "#d90404",
}: {
  className?: string;
  core?: string;
}) {
  return (
    <svg viewBox="0 0 280 210" aria-hidden="true" className={className} focusable="false">
      <path
        fill="currentColor"
        d="M140 4l16 58 44-40-22 56 58-18-42 42 62 8-58 24 52 34-62-6 34 52-54-30 8 62-36-50-20 58-12-62-40 46 4-62-56 30 24-56-62 4 48-38-56-26 62-2-38-48 56 24-16-60 40 46z"
        transform="translate(0 6) scale(0.96 0.9)"
      />
      <ellipse cx="134" cy="105" rx="26" ry="20" fill={core} />
      <ellipse cx="126" cy="98" rx="9" ry="6" fill="#ffb199" />
    </svg>
  );
}
