import Image from "next/image";
import { useState, useRef } from "react";
import { gsap } from "gsap";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
const photos = [
  ["6591154", "Volunteers sorting vegetables into grocery boxes"],
  ["6591162", "A bag of fresh groceries changing hands"],
  ["6591164", "Volunteer carrying a donation box"],
];
export function Gallery() {
  const [index, set] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  function move(delta: number) {
    set((i) => (i + delta + photos.length) % photos.length);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      gsap.fromTo(
        frame.current,
        { scale: 1.045 },
        { scale: 1, duration: 0.55, overwrite: true },
      );
  }
  return (
    <div role="region" aria-label="Community photos" className="relative">
      <div className="relative aspect-[1.23] overflow-hidden rounded-feature bg-soft">
        <div ref={frame} className="absolute inset-0">
          {photos.map(([id, alt], i) => (
            <Image
              key={id}
              unoptimized
              priority={i === 0}
              fill
              src={`/${id}.jpg`}
              alt={alt}
              aria-hidden={i !== index}
              className={`object-cover transition-opacity duration-300 ${i === index ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
        <div className="absolute bottom-5 right-5 flex gap-2">
          {[-1, 1].map((d) => (
            <Button
              key={d}
              variant="ghost"
              className="bg-paper"
              aria-label={d === 1 ? "Next photo" : "Previous photo"}
              onClick={() => move(d)}
            >
              {d === 1 ? <ArrowRight /> : <ArrowLeft />}
            </Button>
          ))}
        </div>
        <span aria-live="polite" className="sr-only">
          {photos[index][1]}
        </span>
      </div>
      <svg
        viewBox="0 0 100 100"
        aria-hidden
        className="absolute w-[21%] -left-[6%] bottom-[8%] -rotate-12"
      >
        <path
          fill="var(--color-sun)"
          d={
            Array.from({ length: 32 }, (_, i) => {
              const r = i % 2 ? 43 : 50;
              return (
                (i ? "L" : "M") +
                (50 + r * Math.cos((i * Math.PI) / 16)) +
                " " +
                (50 + r * Math.sin((i * Math.PI) / 16))
              );
            }).join("") + "Z"
          }
        />
        <path
          d="M50 72C14 42 31 19 49 43C70 14 87 43 50 72Z"
          fill="none"
          stroke="#10392a"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
