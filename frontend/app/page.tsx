"use client";
import { useState, useEffect } from "react";
import { MapPin, ArrowDown } from "lucide-react";
import { Header } from "@/components/header";
import { Gallery } from "@/components/gallery";
import { Button } from "@/components/ui/button";
import { Catalog } from "@/components/catalog";

const key = "sharegrid.demo.saved";
export default function Home() {
  const [only, setOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [temporary, warn] = useState(false);
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(ids))
        setSaved(ids.filter((id) => typeof id === "string"));
    } catch {
      warn(true);
    }
  }, []);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((v) => v !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  return (
    <>
      <Header count={saved.length} show={setOnly} />
      <main>
        <section className="wrap grid md:grid-cols-[.96fr_1.04fr] gap-10 lg:gap-16 items-center py-10 lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary bg-soft py-2 px-4 rounded-full">
              <MapPin size={16} />
              Bengaluru, India
            </p>
            <h1 className="text-[clamp(3.45rem,7.25vw,6.5rem)] leading-[1.01] tracking-[-.07em] font-bold mt-5">
              Give more.
              <br />
              <em className="display relative font-normal tracking-[-.045em]">
                Waste less.
                <svg
                  viewBox="0 0 400 20"
                  className="absolute w-[92%] -bottom-1 left-2"
                  aria-hidden
                >
                  <path
                    fill="var(--color-sun)"
                    d="M0 15Q150 -9 395 9Q406 12 393 15Q202 6 4 20Z"
                  />
                </svg>
              </em>
            </h1>
            <p className="mt-7 mb-7 text-muted text-lg lg:text-xl max-w-[27rem]">
              Connect with local organizations and find out which food, clothing
              and supplies they need.
            </p>
            <Button asChild>
              <a href="#needs" onClick={() => setOnly(false)}>
                Explore community needs <ArrowDown />
              </a>
            </Button>
          </div>
          <Gallery />
        </section>
        <section
          id="needs"
          className="border-y border-line py-12 bg-soft/40"
          tabIndex={-1}
        >
          {temporary && (
            <p role="alert" className="wrap">
              Bookmarks will last until you reload this page.
            </p>
          )}
          <Catalog
            key={String(only)}
            only={only}
            saved={saved}
            toggle={toggle}
            reset={() => setOnly(false)}
          />
        </section>
        <section className="wrap py-16" id="guide">
          <h2 className="text-4xl font-bold tracking-tight mb-8">
            How it works
          </h2>
          <ol className="grid md:grid-cols-3 gap-8">
            {[
              "Search by item, organization or neighborhood.",
              "Open a request to check quantities and preferences.",
              "Bookmark requests to revisit them on this device.",
            ].map((text, i) => (
              <li key={text} className="flex gap-4">
                <span className="text-primary font-bold">0{i + 1}</span>
                {text}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
