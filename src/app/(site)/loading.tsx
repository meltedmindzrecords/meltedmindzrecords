/** Branded route loading state: black shell, skeleton campaign + cards. */
export default function Loading() {
  return (
    <div className="shell pb-24 pt-32 sm:pt-40" role="status" aria-label="Loading">
      <p className="caps flex items-center gap-3 text-[12px] text-white/70">
        <span aria-hidden="true" className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" />
        Melted Mindz Records
      </p>
      <div aria-hidden="true" className="skeleton mt-8 h-24 w-3/4 max-w-3xl sm:h-36" />
      <div aria-hidden="true" className="mt-14 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton aspect-[4/5]" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
