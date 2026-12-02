/**
 * Owner-facing reassurance for the claim pages. Most owners never asked for a website, so before we ask them
 * for anything we say who we are, where the information came from, what it costs, and what happens if they
 * do nothing. Every statement here must stay true to how the platform behaves.
 */
export function WhyThisSite({ expiresAt, published = false }: { expiresAt?: string; published?: boolean }) {
  const expires = expiresAt
    ? new Date(expiresAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <details className="group rounded-xl border border-sand-200 bg-sand-50 text-sand-900 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium">
        <span>Why am I seeing this?</span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-sand-700 transition-transform group-open:rotate-180">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="grid gap-3 px-4 pb-4 text-sm leading-relaxed text-sand-900">
        <p>
          Gumazeus makes websites for local businesses that customers can&apos;t find online yet. We put this one
          together from public business listings and directories.
        </p>
        {published ? (
          <p>Claiming is free. Your own domain and other extras are optional, and you can add them later.</p>
        ) : (
          <p>
            Only people with this link can see it, and nothing goes live unless you claim it. Claiming is free.
            Your own domain and other extras are optional, and you can add them later.
          </p>
        )}
        <p className="border-t border-sand-200 pt-3">
          <span className="font-medium">Not interested?</span> You don&apos;t need to do anything.
          {!published && expires && <> This link stops working on {expires}.</>} To stop our emails, use the
          unsubscribe link at the bottom of the email we sent you.
        </p>
      </div>
    </details>
  );
}
