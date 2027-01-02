/** Ink-smoke route transition surface (~1s), mono label, no skeleton cards. */
export default function Loading() {
  return (
    <div className="ink-smoke flex min-h-[100svh] items-end" role="status" aria-label="Loading">
      <div className="shell pb-16 pt-32">
        <p className="mono flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-white/75">
          <span aria-hidden="true" className="pulse-dot inline-block h-2.5 w-2.5 rounded-full bg-molten" />
          Melted Mindz Records
        </p>
        <p className="grotesk mt-6 text-[2.6rem] text-white sm:text-[3.6rem]">
          Innovate. Inspire. Amplify.
        </p>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
