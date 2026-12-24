import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import CompetitorGrid from "@/components/CompetitorGrid";
import { COMPETITION_PERIOD } from "@/lib/competitions";
import { GYM_NAME } from "@/lib/nav";

export const metadata: Metadata = {
  title: `Competitions | ${GYM_NAME}`,
  description:
    "Members of Stellar Fitness Club, Bengaluru, who stepped on the bodybuilding and physique stage in December 2026.",
};

export default function CompetitionsPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-500">
          Competitions
        </p>
        <h1 className="font-display mt-4 text-5xl text-white sm:text-6xl">
          Our members on stage
        </h1>
        <p className="mt-4 max-w-2xl text-zinc-400">
          Four members of the club competed on the bodybuilding and physique
          stage in {COMPETITION_PERIOD}. Months of early mornings, coached
          programming and a hard prep — these are the photographs from the
          night.
        </p>
      </Reveal>

      <CompetitorGrid priority />

      <Reveal className="mt-16 rounded-2xl border border-white/10 bg-zinc-950 p-8">
        <h2 className="font-display text-3xl text-white">
          Thinking about competing?
        </h2>
        <p className="mt-3 max-w-2xl text-zinc-400">
          Competition prep is coached one-to-one and starts well before show
          day. Talk to the front desk or send us an enquiry and we&apos;ll put
          you with the right coach.
        </p>
        <Link
          href="/enquiry"
          className="mt-6 inline-block rounded-full bg-blue-600 px-8 py-3.5 text-sm font-bold uppercase tracking-wide text-white transition-all duration-300 hover:scale-105 hover:bg-blue-500 active:scale-95"
        >
          Talk to a coach
        </Link>
      </Reveal>
    </div>
  );
}
