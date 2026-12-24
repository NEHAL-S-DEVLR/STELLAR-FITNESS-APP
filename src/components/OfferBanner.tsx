"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * The club's Christmas / New Year offer, taken from the poster it is running
 * on Instagram: annual membership at Rs 5,000, 25 Dec - 10 Jan, billed as the
 * last run at that price before it goes up.
 *
 * The site is a static export, so a build-time date would freeze. This checks
 * in the browser instead and takes itself down after the offer ends, rather
 * than advertising a dead price to anyone who lands here in February.
 */
const ENDS = new Date("2027-01-11T00:00:00+05:30"); // inclusive of 10 Jan

export default function OfferBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(Date.now() < ENDS.getTime());
  }, []);

  if (!show) return null;

  return (
    <div className="relative z-40 border-b border-amber-400/25 bg-gradient-to-r from-blue-950 via-blue-900 to-blue-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-1 px-6 py-2.5 text-center">
        <p className="text-sm font-semibold text-white">
          <span className="text-amber-400">Christmas &amp; New Year offer</span>
          {" — annual membership "}
          <span className="font-extrabold text-amber-400">₹5,000</span>
          {" for the year"}
        </p>
        <p className="text-xs text-blue-200">
          Valid 25 Dec – 10 Jan · last offer at this price before the rise
        </p>
        <Link
          href="/enquiry"
          className="rounded-full bg-amber-400 px-4 py-1 text-xs font-bold uppercase tracking-wide text-blue-950 transition-colors hover:bg-amber-300"
        >
          Join before 10 Jan
        </Link>
      </div>
    </div>
  );
}
