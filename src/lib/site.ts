"use client";

import { useEffect, useState } from "react";

/**
 * The club's own details — address, phone, hours — set in the admin at
 * Content > Club Details.
 *
 * These used to be hard-coded placeholders ("123 Fitness Ave", a US phone
 * number) which went live and stayed live. Anything the club has not filled
 * in comes back absent, and the pages render nothing for it: an empty space
 * is honest, a placeholder address is not.
 */
export type SiteDetails = {
  address?: string;
  map_url?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  instagram?: string;
  hours?: string;
};

export function useSiteDetails(): SiteDetails | null {
  const [details, setDetails] = useState<SiteDetails | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/public/site")
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        if (!cancelled && data && typeof data === "object") setDetails(data);
      })
      .catch(() => {
        if (!cancelled) setDetails({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return details;
}

/** "Mon – Sat | 5am – 10pm" per line, as the admin's hours box stores it. */
export function parseHours(hours?: string) {
  if (!hours) return [];
  return hours
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [day, ...rest] = line.split("|");
      return { day: day.trim(), time: rest.join("|").trim() };
    });
}

/** Digits only, for a wa.me link. Click-to-chat, never the Business API. */
export function waLink(whatsapp?: string) {
  if (!whatsapp) return null;
  const digits = whatsapp.replace(/[^0-9]/g, "");
  return digits.length >= 10 ? `https://wa.me/${digits}` : null;
}

/** Only ever an https map link, whatever came back from the API. */
export function safeMapUrl(url?: string) {
  return url && /^https:\/\//i.test(url) ? url : null;
}

export function instagramLink(handle?: string) {
  if (!handle) return null;
  const clean = handle.trim().replace(/^@/, "");
  return /^[A-Za-z0-9._]{1,40}$/.test(clean)
    ? { url: `https://instagram.com/${clean}`, label: `@${clean}` }
    : null;
}
