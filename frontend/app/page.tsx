"use client";
import { useState, useEffect } from "react";
import { MapPin, ArrowDown } from "lucide-react";
import { api, ApiError, type Account } from "@/lib/account";
import { Header } from "@/components/header";
import { Gallery } from "@/components/gallery";
import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/surfaces";
import { Catalog } from "@/components/catalog";

const key = "sharegrid.demo.saved";
export default function Home() {
  const [notice, notify] = useState("");
  const [only, setOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [member, setMember] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [temporary, warn] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("saved")) setOnly(true);
    api<Account>("me")
      .then((profile) => {
        setMember(true);
        setSaved(profile.bookmarks);
      })
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) {
          notify("Account unavailable. Reload to retry.");
          return;
        }
        setMember(false);
        try {
          const ids = JSON.parse(localStorage.getItem(key) || "[]");
          if (Array.isArray(ids))
            setSaved(ids.filter((id) => typeof id === "string"));
        } catch {
          warn(true);
        }
      });
  }, []);
  function toggle(id: string) {
    const next = saved.includes(id)
      ? saved.filter((v) => v !== id)
      : [...saved, id];
    update(
      next,
      next.length > saved.length ? "Request saved" : "Bookmark removed",
    );
  }
  async function update(next: string[], message: string) {
    if (member === null || saving) {
      notify("Please wait for your bookmarks to load.");
      return;
    }
    if (member) {
      setSaving(true);
      try {
        await api("bookmarks", "PUT", { ids: next });
        setSaved(next);
        notify(message);
      } catch {
        notify("Couldn’t save. Check your connection or sign in again.");
      } finally {
        setSaving(false);
      }
      return;
    }
    notify(message);
    setSaved(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  return (
    <>
      <Toast message={notice} dismiss={() => notify("")} />
      <Header signedIn={!!member} count={saved.length} show={setOnly} />
      <main>
        <section className="wrap grid md:grid-cols-[.96fr_1.04fr] gap-10 lg:gap-16 items-center py-10 lg:py-16">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary bg-soft py-2 px-4 rounded-full">
              <MapPin size={16} />
              Bengaluru, India
            </p>
            <h1 className="text-hero leading-[1.01] tracking-[-.07em] font-bold mt-5">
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
            clear={() => update([], "Bookmarks cleared")}
            reset={() => setOnly(false)}
          />
        </section>
        <section className="wrap py-16" id="guide">
          <h2 className="section-title mb-8">How it works</h2>
          <ol className="grid md:grid-cols-3 gap-8">
            {[
              "Search by item, organization or neighborhood.",
              "Open a request to check quantities and preferences.",
              "Bookmark requests here or sign in to save them across devices.",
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
