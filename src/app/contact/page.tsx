import type { Metadata } from "next";
import Reveal from "@/components/motion/Reveal";
import ContactForm from "@/components/ContactForm";
import ContactDetails from "@/components/ContactDetails";
import { GYM_NAME } from "@/lib/nav";

export const metadata: Metadata = {
  title: `Contact | ${GYM_NAME}`,
  description:
    "Get in touch with Stellar Fitness Club — visit the gym, ask a question, or book your free first class.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <Reveal>
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-500">
          Get In Touch
        </p>
        <h1 className="font-display mt-4 text-5xl text-white sm:text-6xl">
          Contact us
        </h1>
        <p className="mt-4 max-w-2xl text-zinc-400">
          Questions about membership, classes, or coaching? Send us a message
          or stop by — we&apos;d love to show you around.
        </p>
      </Reveal>

      <div className="mt-12 grid gap-12 lg:grid-cols-3">
        <Reveal className="lg:col-span-2">
          <ContactForm />
        </Reveal>

        <Reveal direction="left" delay={0.1}>
          <ContactDetails />
        </Reveal>
      </div>
    </div>
  );
}
