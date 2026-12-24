"use client";

import { useSiteDetails } from "@/lib/site";

/** The club's address and phone in the footer, or nothing until they are set. */
export default function FooterContact() {
  const details = useSiteDetails();
  if (!details) return null;

  const { address, phone, email } = details;
  if (!address && !phone && !email) return null;

  return (
    <div className="mt-6 space-y-1 text-sm text-zinc-400">
      {address &&
        address.split("\n").map((line) => <p key={line}>{line}</p>)}
      {phone && (
        <p>
          <a href={`tel:${phone.replace(/[^0-9+]/g, "")}`} className="transition-colors hover:text-blue-500">
            {phone}
          </a>
        </p>
      )}
      {email && (
        <p>
          <a href={`mailto:${email}`} className="transition-colors hover:text-blue-500">
            {email}
          </a>
        </p>
      )}
    </div>
  );
}
