import Image from "next/image";

/**
 * Scrolling strip of real photos of the gym floor.
 *
 * Each slot is 176x112 (224x144 on sm), so the strip loads the pre-built
 * 560px WebP thumbnails from /gallery/thumb rather than the full-size JPEGs
 * the gallery page and the admin use — fourteen full frames came to ~3.5 MB,
 * which is a lot to ask of a phone on mobile data.
 */
export default function PhotoMarquee({ files }: { files: string[] }) {
  const loop = [...files, ...files];

  return (
    <div className="group overflow-hidden bg-black py-2">
      <div className="animate-photo-marquee flex w-max gap-2">
        {loop.map((file, i) => (
          <div
            key={`${file}-${i}`}
            className="relative h-28 w-44 flex-shrink-0 overflow-hidden sm:h-36 sm:w-56"
          >
            <Image
              src={`/gallery/thumb/${file.replace(/\.jpg$/, ".webp")}`}
              alt=""
              fill
              sizes="(min-width: 640px) 224px, 176px"
              className="object-cover grayscale transition-[filter] duration-500 hover:grayscale-0"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
