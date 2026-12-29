"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

/**
 * The club's own poster on the front page.
 *
 * When an offer starts, the club makes a poster — the Christmas one was made
 * in Canva and sent round on WhatsApp — and puts it up in the admin at
 * Content > Posters. This shows whichever poster is switched on and inside
 * its dates; the server applies that window when it answers, so a finished
 * poster cannot keep advertising a price the club no longer honours.
 *
 * With no poster up, this renders nothing at all. A placeholder frame where a
 * poster might one day go would be worse than the empty space.
 */
type Poster = {
  imageUrl: string;
  alt: string | null;
  width: number | null;
  height: number | null;
  title: string;
  ctaLabel: string | null;
  ctaHref: string | null;
};

/** Only ever follow a same-site path or an https link, whatever the API said. */
function safeHref(href: string | null): string | null {
  if (!href) return null;
  if (/^\/(?!\/)/.test(href)) return href;
  if (/^https:\/\//i.test(href)) return href;
  return null;
}

/** The same rule for the image itself: our uploads folder, or https. */
function safeImage(src: string): string | null {
  if (/^\/uploads\/[A-Za-z0-9._-]+$/.test(src)) return src;
  if (/^https:\/\/[^\s"'<>]+$/i.test(src)) return src;
  return null;
}

export default function OfferPoster() {
  const [poster, setPoster] = useState<Poster | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/public/poster")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.imageUrl) setPoster(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!poster) return null;

  const src = safeImage(poster.imageUrl);
  if (!src) return null;

  const href = safeHref(poster.ctaHref);
  const external = href?.startsWith("https://") ?? false;

  // The admin records the uploaded image's real size; these stand in only if
  // an older row has none, and exist to reserve the right-shaped box while
  // the image loads rather than to resize it.
  const width = poster.width ?? 1200;
  const height = poster.height ?? 1500;

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-zinc-950 py-16">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[120px]" />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center px-6">
        <Image
          src={src}
          alt={poster.alt || poster.title}
          width={width}
          height={height}
          sizes="(min-width: 768px) 560px, 92vw"
          className="h-auto w-full max-w-[560px] rounded-2xl border border-white/10 shadow-2xl shadow-black/60"
        />
        {poster.ctaLabel && href && (
          <div className="mt-8">
            {external ? (
              <a
                href={href}
                rel="noopener noreferrer"
                className="inline-block rounded-full bg-amber-400 px-7 py-3 text-sm font-bold uppercase tracking-wide text-blue-950 transition-colors hover:bg-amber-300"
              >
                {poster.ctaLabel}
              </a>
            ) : (
              <Link
                href={href}
                className="inline-block rounded-full bg-amber-400 px-7 py-3 text-sm font-bold uppercase tracking-wide text-blue-950 transition-colors hover:bg-amber-300"
              >
                {poster.ctaLabel}
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
