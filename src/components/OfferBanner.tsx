"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * The promo bar across the top of every page.
 *
 * Nothing here is written into the code: the club adds and edits the offer in
 * the admin (Content > Offers) and the date window there decides when it
 * shows. The server applies that window when it answers, so an offer that has
 * finished cannot keep advertising a price the club no longer honours.
 */
type Offer = {
  title: string;
  body: string;
  finePrint: string | null;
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

export default function OfferBanner() {
  const [offer, setOffer] = useState<Offer | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/public/offer")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && data.title && data.body) setOffer(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!offer) return null;

  const href = safeHref(offer.ctaHref) ?? "/enquiry";
  const external = href.startsWith("https://");

  return (
    <div className="relative z-40 border-b border-amber-400/25 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-center sm:px-6 sm:py-2.5">
        <p className="text-[13px] font-semibold leading-snug text-white sm:text-sm">
          <span className="text-amber-400">{offer.title}</span>
          {" — "}
          {offer.body}
        </p>
        {offer.finePrint && (
          <p className="text-[11px] leading-snug text-blue-200 sm:text-xs">
            {offer.finePrint}
          </p>
        )}
        {offer.ctaLabel &&
          (external ? (
            <a
              href={href}
              rel="noopener noreferrer"
              className="rounded-full bg-amber-400 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-950 transition-colors hover:bg-amber-300 sm:px-4 sm:text-xs"
            >
              {offer.ctaLabel}
            </a>
          ) : (
            <Link
              href={href}
              className="rounded-full bg-amber-400 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-950 transition-colors hover:bg-amber-300 sm:px-4 sm:text-xs"
            >
              {offer.ctaLabel}
            </Link>
          ))}
      </div>
    </div>
  );
}
