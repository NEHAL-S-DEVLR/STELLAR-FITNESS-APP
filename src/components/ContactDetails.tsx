"use client";

import Link from "next/link";
import {
  useSiteDetails,
  parseHours,
  waLink,
  safeMapUrl,
  instagramLink,
} from "@/lib/site";

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-200">
        {title}
      </h2>
      <div className="mt-2 text-sm text-zinc-400">{children}</div>
    </div>
  );
}

/**
 * Address, phone and hours on the contact page.
 *
 * Every block is conditional. Until the club fills a detail in at
 * Content > Club Details it is absent from the page rather than standing in
 * with something invented.
 */
export default function ContactDetails() {
  const details = useSiteDetails();

  if (details === null) {
    return (
      <div className="space-y-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-zinc-950" />
        ))}
      </div>
    );
  }

  const hours = parseHours(details.hours);
  const wa = waLink(details.whatsapp);
  const insta = instagramLink(details.instagram);
  const hasAny =
    details.address || details.phone || details.email || wa || insta || hours.length;

  if (!hasAny) {
    return (
      <div className="rounded-2xl border border-white/10 bg-zinc-950 p-6">
        <p className="text-sm leading-relaxed text-zinc-400">
          Send us a message with the form and we&apos;ll get straight back to
          you. You can also{" "}
          <Link href="/enquiry" className="font-semibold text-blue-500 hover:text-blue-400">
            book a free trial
          </Link>{" "}
          and come see the place.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {details.address && (
        <Block title="Address">
          {details.address.split("\n").map((line) => (
            <p key={line}>{line}</p>
          ))}
          {safeMapUrl(details.map_url) && (
            <a
              href={safeMapUrl(details.map_url)!}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block font-semibold text-blue-500 transition-colors hover:text-blue-400"
            >
              Open in Maps →
            </a>
          )}
        </Block>
      )}

      {(details.phone || details.email) && (
        <Block title="Contact">
          {details.phone && (
            <p>
              <a
                href={`tel:${details.phone.replace(/[^0-9+]/g, "")}`}
                className="transition-colors hover:text-blue-500"
              >
                {details.phone}
              </a>
            </p>
          )}
          {details.email && (
            <p>
              <a
                href={`mailto:${details.email}`}
                className="transition-colors hover:text-blue-500"
              >
                {details.email}
              </a>
            </p>
          )}
        </Block>
      )}

      {(wa || insta) && (
        <Block title="Social">
          <ul className="space-y-1">
            {wa && (
              <li className="flex justify-between gap-4">
                <span>WhatsApp</span>
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-300 transition-colors hover:text-blue-500"
                >
                  {details.whatsapp}
                </a>
              </li>
            )}
            {insta && (
              <li className="flex justify-between gap-4">
                <span>Instagram</span>
                <a
                  href={insta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-300 transition-colors hover:text-blue-500"
                >
                  {insta.label}
                </a>
              </li>
            )}
          </ul>
        </Block>
      )}

      {hours.length > 0 && (
        <Block title="Hours">
          <ul className="space-y-1">
            {hours.map((h) => (
              <li key={h.day} className="flex justify-between gap-4">
                <span>{h.day}</span>
                <span className="text-zinc-300">{h.time}</span>
              </li>
            ))}
          </ul>
        </Block>
      )}
    </div>
  );
}
