import Image from "next/image";
import { COMPETITORS, COMPETITION_PERIOD } from "@/lib/competitions";
import { StaggerGroup, StaggerItem } from "@/components/motion/Stagger";

export default function CompetitorGrid({ priority = false }: { priority?: boolean }) {
  return (
    <StaggerGroup className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
      {COMPETITORS.map((c, i) => (
        <StaggerItem key={c.slug}>
          <figure className="group relative aspect-[9/16] overflow-hidden rounded-2xl border border-white/10 bg-zinc-950">
            <Image
              src={c.photo}
              alt={`${c.name} of Stellar Fitness Club on the competition stage, ${COMPETITION_PERIOD}`}
              fill
              priority={priority && i === 0}
              sizes="(min-width: 1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-4">
              <p className="font-display text-2xl leading-none text-white">
                {c.name}
              </p>
              <p className="mt-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-500">
                {c.number ? `No. ${c.number}` : "On stage"}
                {c.coach ? ` · Coach ${c.coach}` : ""}
              </p>
            </figcaption>
          </figure>
        </StaggerItem>
      ))}
    </StaggerGroup>
  );
}
