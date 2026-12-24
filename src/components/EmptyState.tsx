import Link from "next/link";

/**
 * What a page says when the club has nothing to put there yet.
 *
 * Several of these pages used to be filled with invented content — made-up
 * reviews, classes and member transformations. Saying "not yet" costs the
 * club nothing; being caught making it up costs a lot.
 */
export default function EmptyState({
  title,
  body,
  ctaLabel = "Ask us about it",
  ctaHref = "/contact",
}: {
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}) {
  return (
    <div className="mt-12 rounded-2xl border border-white/10 bg-zinc-950 px-6 py-14 text-center">
      <h2 className="font-display text-2xl text-white sm:text-3xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
        {body}
      </p>
      <Link
        href={ctaHref}
        className="mt-7 inline-block rounded-full border border-white/20 px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition-all duration-300 hover:scale-105 hover:border-blue-500 hover:text-blue-500 active:scale-95"
      >
        {ctaLabel}
      </Link>
    </div>
  );
}
