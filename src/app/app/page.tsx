import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import { APK_URL, APK_SIZE, APK_VERSION, APK_BUILT, APP_FEATURES } from "@/lib/app";

export const metadata: Metadata = {
  title: "Get the App | Stellar Fitness Club",
  description:
    "Install the Stellar Fitness Club member app — the Android app for your workout, attendance and membership, or add the site to your iPhone Home Screen.",
};

const ANDROID_STEPS = [
  "Tap Download the app. Chrome will ask you to keep the file — choose Download anyway.",
  "Open the downloaded file. Android will ask whether to allow installs from this source; allow it, then come back.",
  "Tap Install, then Open.",
  "Sign in with the same email and password you use for the member portal.",
];

const IOS_STEPS = [
  "Open this website in Safari.",
  "Tap the Share button in the browser bar — the square with an arrow coming out of it.",
  "Scroll down the list and choose Add to Home Screen.",
  "Tap Add. Stellar now opens full-screen from your Home Screen, like an app.",
];

function Steps({ steps }: { steps: readonly string[] }) {
  return (
    <ol className="mt-6 space-y-4">
      {steps.map((step, i) => (
        <li key={step} className="flex gap-3 text-sm leading-relaxed text-zinc-300">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/15 text-xs font-bold text-blue-400">
            {i + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}

export default function AppPage() {
  return (
    <div className="overflow-x-clip">
      <section className="relative overflow-hidden border-b border-white/10 bg-black py-20">
        <Image
          src="/interiors/dumbbell-rack.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/85 to-black" />
        <div className="relative mx-auto max-w-5xl px-6">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-500">
              Member app
            </p>
            <h1 className="font-display mt-3 text-5xl text-white sm:text-6xl">
              Stellar in your pocket
            </h1>
            <p className="mt-4 max-w-2xl text-zinc-400">
              Your workout for the day, your attendance and your membership —
              the same account as the member portal, on your phone.
            </p>
          </Reveal>

          <Reveal delay={0.1}>
            <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {APP_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-zinc-300">
                  <span className="mt-0.5 text-blue-500">✓</span>
                  {f}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-20">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Android */}
          <Reveal className="flex h-full flex-col rounded-2xl border border-blue-500/40 bg-zinc-950 p-8 ring-1 ring-blue-500/20">
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7 text-blue-500" aria-hidden="true">
                <path d="M17.6 9.48l1.84-3.18a.4.4 0 10-.7-.4l-1.86 3.22a11.4 11.4 0 00-9.76 0L5.26 5.9a.4.4 0 10-.7.4L6.4 9.48A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.05 1.05 0 110-2.1 1.05 1.05 0 010 2.1zm10 0a1.05 1.05 0 110-2.1 1.05 1.05 0 010 2.1z" />
              </svg>
              <h2 className="font-display text-3xl text-white">Android</h2>
            </div>
            <p className="mt-3 text-sm text-zinc-400">
              A real app you install on the phone.
            </p>

            <a
              href={APK_URL}
              className="mt-6 rounded-full bg-blue-600 px-6 py-3.5 text-center text-sm font-bold uppercase tracking-wide text-white transition-all duration-300 hover:scale-[1.02] hover:bg-blue-500 active:scale-95"
            >
              Download the app
            </a>
            <p className="mt-2 text-center text-xs text-zinc-500">
              v{APK_VERSION} · {APK_SIZE} · built {APK_BUILT}
            </p>

            <Steps steps={ANDROID_STEPS} />

            <p className="mt-6 rounded-xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-zinc-400">
              The app is not on the Play Store, so Android will warn you that
              it came from outside the store. That warning is about where the
              file came from, not about the app.
            </p>
          </Reveal>

          {/* iPhone */}
          <Reveal delay={0.1} className="flex h-full flex-col rounded-2xl border border-white/10 bg-zinc-950 p-8">
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7 text-zinc-300" aria-hidden="true">
                <path d="M16.37 12.76c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.42-.14-2.76.83-3.48.83-.72 0-1.82-.81-2.99-.79-1.54.02-2.96.89-3.75 2.27-1.6 2.77-.41 6.88 1.15 9.13.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.75 2.97-.75 1.39 0 1.78.75 2.99.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.41-3.64zM14.09 5.1c.63-.77 1.06-1.84.94-2.9-.91.04-2.01.61-2.67 1.37-.59.68-1.1 1.77-.96 2.81 1.01.08 2.05-.51 2.69-1.28z" />
              </svg>
              <h2 className="font-display text-3xl text-white">iPhone &amp; iPad</h2>
            </div>
            <p className="mt-3 text-sm text-zinc-400">
              There is no App Store version yet. Add the website to your Home
              Screen instead — it opens full-screen from its own icon, with no
              browser bars, and works the same way.
            </p>

            <Steps steps={IOS_STEPS} />

            <p className="mt-6 rounded-xl border border-white/10 bg-black/40 p-4 text-xs leading-relaxed text-zinc-400">
              It has to be Safari — Chrome on iPhone has no Add to Home Screen.
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-12 text-center">
          <p className="text-sm text-zinc-400">
            Trouble signing in? Your login is set up at the front desk and sent
            to you on WhatsApp.{" "}
            <Link href="/contact" className="font-semibold text-blue-500 hover:text-blue-400">
              Get in touch
            </Link>
            .
          </p>
        </Reveal>
      </section>
    </div>
  );
}
