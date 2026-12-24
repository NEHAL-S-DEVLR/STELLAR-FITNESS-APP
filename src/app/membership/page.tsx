import type { Metadata } from "next";
import Link from "next/link";
import Reveal from "@/components/motion/Reveal";
import MembershipPlans from "@/components/MembershipPlans";
import { GYM_NAME } from "@/lib/nav";

export const metadata: Metadata = {
  title: `Membership | ${GYM_NAME}`,
  description:
    "Membership plans at Stellar Fitness Club — flexible pricing for gym floor, unlimited classes, and coached training access.",
};

export default function MembershipPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-500">
          Membership
        </p>
        <h1 className="font-display mt-4 text-5xl text-white sm:text-6xl">
          Simple, honest pricing
        </h1>
        <p className="mt-4 max-w-2xl text-zinc-400">
          What each plan costs and what it includes, straight from the club's
          own price list.
        </p>
      </Reveal>

      <MembershipPlans />

      <Reveal className="mt-10">
        <p className="text-sm text-zinc-500">
          Questions about a plan?{" "}
          <Link href="/faq" className="font-semibold text-blue-500">
            Check the FAQ
          </Link>{" "}
          or{" "}
          <Link href="/contact" className="font-semibold text-blue-500">
            contact us
          </Link>
          .
        </p>
      </Reveal>
    </div>
  );
}
