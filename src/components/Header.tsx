"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { GYM_NAME, PRIMARY_NAV } from "@/lib/nav";

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    function onScroll() {
      // Any scroll at all, not a 24px grace band: the offer bar sits above
      // this header in the flow, and a transparent header let it show
      // through as it slid underneath.
      setScrolled(window.scrollY > 0);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-50 border-b transition-colors duration-300 ${
        scrolled
          ? "border-white/10 bg-black/90 backdrop-blur"
          : "border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link
          href="/"
          className="flex items-center"
          aria-label={`${GYM_NAME} — home`}
          onClick={() => setOpen(false)}
        >
          <Image
            src="/brand/stellar-logo.webp"
            alt={GYM_NAME}
            width={720}
            height={334}
            priority
            className="h-10 w-auto sm:h-12"
          />
        </Link>

        <nav className="hidden gap-7 lg:flex">
          {PRIMARY_NAV.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-semibold uppercase tracking-wide transition-colors ${
                  active ? "text-blue-500" : "text-zinc-300 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          <a
            href="/login.html"
            className="text-sm font-semibold uppercase tracking-wide text-zinc-300 transition-colors hover:text-white"
          >
            Login
          </a>
          <Link
            href="/enquiry"
            className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-blue-500"
          >
            Enquiry
          </Link>
        </div>

        <div className="flex items-center gap-3 lg:hidden">
          {/* Signing in should never need the menu opened first, so this sits
              in the bar itself on phones and tablets. */}
          <a
            href="/login.html"
            onClick={() => setOpen(false)}
            className="flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white backdrop-blur transition-colors hover:bg-white/20"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"
              />
            </svg>
            Login
          </a>

          <button
            type="button"
            className="text-zinc-200"
            aria-expanded={open}
            aria-label="Toggle menu"
            onClick={() => setOpen((v) => !v)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-7 w-7"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav className="flex flex-col gap-1 border-t border-white/10 bg-black px-6 py-4 lg:hidden">
          {PRIMARY_NAV.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded px-2 py-2 text-sm font-semibold uppercase tracking-wide ${
                  active ? "text-blue-500" : "text-zinc-300 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/enquiry"
            onClick={() => setOpen(false)}
            className="mt-2 rounded-full bg-blue-600 px-5 py-2.5 text-center text-sm font-bold uppercase tracking-wide text-white"
          >
            Enquiry
          </Link>
        </nav>
      )}
    </motion.header>
  );
}
