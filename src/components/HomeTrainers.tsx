"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";

type ApiTrainer = {
  id: number;
  name: string;
  photoUrl: string | null;
  specialization: string | null;
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function HomeTrainers() {
  const [trainers, setTrainers] = useState<ApiTrainer[] | null>(null);

  useEffect(() => {
    fetch("/api/public/trainers")
      .then((res) => (res.ok ? res.json() : []))
      .then(setTrainers)
      .catch(() => setTrainers([]));
  }, []);

  if (trainers === null) {
    return (
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl bg-zinc-950" />
        ))}
      </div>
    );
  }

  if (trainers.length === 0) {
    return (
      <p className="mt-12 text-sm text-zinc-500">
        Our coaching team is being added — check back soon.
      </p>
    );
  }

  return (
    <StaggerGroup className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {trainers.slice(0, 4).map((trainer, i) => (
        <StaggerItem key={trainer.id}>
          <Link
            href={`/trainers/profile?id=${trainer.id}`}
            className="group relative block h-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 transition-all duration-300 hover:-translate-y-1.5 hover:border-blue-500/50 hover:shadow-[0_20px_40px_-20px_rgba(37,99,235,0.4)]"
          >
            {/* Portraits are not on file yet, so the no-photo state is designed
                rather than apologised for: a monogram panel in the club's blue,
                which reads as a deliberate card instead of a missing image. */}
            <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-br from-blue-950 via-zinc-950 to-black">
              <div className="absolute inset-0 opacity-[0.07] transition-opacity duration-300 group-hover:opacity-[0.14]">
                <Image
                  src="/brand/stellar-mark-800.webp"
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-contain p-4"
                />
              </div>
              {trainer.photoUrl ? (
                <Image
                  src={trainer.photoUrl}
                  alt={trainer.name}
                  fill
                  unoptimized
                  sizes="(min-width: 1024px) 25vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <span className="font-display relative text-6xl text-blue-500/80 transition-transform duration-300 group-hover:scale-110">
                  {initialsOf(trainer.name)}
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-zinc-950 to-transparent" />
            </div>

            <div className="relative p-5">
              <span className="font-display absolute -top-9 right-4 text-5xl text-white/10">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="font-bold text-white">{trainer.name}</h3>
              <p className="mt-1 text-xs uppercase tracking-wide text-zinc-500">
                {trainer.specialization || "Coach"}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-zinc-600 transition-colors group-hover:text-blue-500">
                Profile
                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  →
                </span>
              </span>
            </div>
          </Link>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
