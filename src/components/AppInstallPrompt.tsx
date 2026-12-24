"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { APK_URL, APK_SIZE } from "@/lib/app";

/**
 * The "get the app" card that slides up on a phone.
 *
 * Android gets the APK; iPhone has no App Store build, so it gets the
 * Add to Home Screen steps instead, which leaves the site running full-screen
 * off an icon — close enough to an app for what members do with it.
 *
 * It appears once. The dismissal is remembered for 30 days, and it never
 * appears at all for someone who has already installed it (the site is then
 * running in standalone display mode).
 */

const DISMISS_KEY = "sfc-app-prompt-dismissed-until";
const SNOOZE_DAYS = 30;
const SHOW_AFTER_MS = 3500;

type Platform = "android" | "ios" | "other";

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  // iPadOS 13+ reports as a Mac, so the touch-point count is what separates
  // an iPad from a desktop Safari.
  const iOSLike =
    /iPad|iPhone|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && typeof document !== "undefined" && navigator.maxTouchPoints > 1);
  return iOSLike ? "ios" : "other";
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // Safari's own flag, which predates the standard media query.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export default function AppInstallPrompt() {
  const [platform, setPlatform] = useState<Platform>("other");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const p = detectPlatform();
    if (p === "other" || isStandalone()) return;

    try {
      const until = window.localStorage.getItem(DISMISS_KEY);
      if (until && Date.now() < Number(until)) return;
    } catch {
      // Private mode with storage blocked — show it, just don't remember.
    }

    setPlatform(p);
    const t = window.setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(t);
  }, []);

  function dismiss() {
    setOpen(false);
    try {
      window.localStorage.setItem(
        DISMISS_KEY,
        String(Date.now() + SNOOZE_DAYS * 24 * 60 * 60 * 1000),
      );
    } catch {
      /* nothing to remember it with; it will show again next visit */
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="app-prompt-title"
      className="fixed inset-x-0 bottom-0 z-[60] animate-slide-up p-3 sm:hidden"
    >
      <div className="relative overflow-hidden rounded-2xl border border-blue-500/30 bg-zinc-950/95 p-4 shadow-[0_-10px_50px_-12px_rgba(37,99,235,0.5)] backdrop-blur">
        <button
          onClick={dismiss}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/5 hover:text-white"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
            <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
          </svg>
        </button>

        <div className="flex items-start gap-3">
          <Image
            src="/icons/icon-192.png"
            alt=""
            width={48}
            height={48}
            className="shrink-0 rounded-xl ring-1 ring-white/10"
          />
          <div className="min-w-0 pr-6">
            <h2 id="app-prompt-title" className="text-sm font-bold text-white">
              {platform === "android"
                ? "Get the Stellar app"
                : "Add Stellar to your Home Screen"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              {platform === "android"
                ? "Your workout, attendance and membership in one place."
                : "Runs full-screen from your Home Screen, like an app."}
            </p>
          </div>
        </div>

        {platform === "ios" && (
          <ol className="mt-3 space-y-1.5 text-xs text-zinc-300">
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-[10px] font-bold text-blue-400">
                1
              </span>
              Tap
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4 text-blue-400" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L8 8m4-4l4 4" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13v5a2 2 0 002 2h10a2 2 0 002-2v-5" />
              </svg>
              Share, in the Safari bar
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-[10px] font-bold text-blue-400">
                2
              </span>
              Scroll down and choose <strong className="font-semibold text-white">Add to Home Screen</strong>
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-[10px] font-bold text-blue-400">
                3
              </span>
              Tap <strong className="font-semibold text-white">Add</strong>
            </li>
          </ol>
        )}

        <div className="mt-4 flex items-center gap-2">
          {platform === "android" ? (
            <>
              <a
                href={APK_URL}
                className="flex-1 rounded-full bg-blue-600 px-4 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-blue-500"
              >
                Download ({APK_SIZE})
              </a>
              <Link
                href="/app"
                onClick={dismiss}
                className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-zinc-300 transition-colors hover:border-blue-500 hover:text-blue-400"
              >
                How
              </Link>
            </>
          ) : (
            <>
              <button
                onClick={dismiss}
                className="flex-1 rounded-full bg-blue-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition-colors hover:bg-blue-500"
              >
                Got it
              </button>
              <Link
                href="/app"
                onClick={dismiss}
                className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-zinc-300 transition-colors hover:border-blue-500 hover:text-blue-400"
              >
                More
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
