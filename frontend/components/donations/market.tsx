"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Plus, Soup, PackageOpen } from "lucide-react";
import { api } from "@/lib/account";
import {
  categories,
  categoryNames,
  problem,
  type Category,
  type Mine,
  type Results,
} from "@/lib/donations";
import { Skeleton, EmptyState, ErrorState, Pagination } from "../ui/surfaces";
import { SearchField } from "../ui/fields";
import { Button } from "../ui/button";
import { ListingCard } from "./gallery";

function Actions() {
  return (
    <div className="flex gap-3 flex-wrap">
      <Button asChild className="py-3">
        <a href="/donations/new">
          <Plus />
          New donation
        </a>
      </Button>
      <Button asChild variant="outline">
        <a href="/donations/food">
          <Soup />
          Share surplus food
        </a>
      </Button>
    </div>
  );
}
export function ContributionStats() {
  const stats = useQuery({
    queryKey: ["mine", 1],
    queryFn: () => api<Mine>("donations/mine"),
    refetchInterval: 30000,
  });
  if (stats.isError)
    return (
      <ErrorState
        message={problem(stats.error)}
        busy={stats.isFetching}
        retry={() => stats.refetch()}
      />
    );
  if (!stats.data) return <Skeleton className="h-36" />;
  const { total, completed, active, contributed } = stats.data;
  return (
    <section aria-label="Contribution statistics" className="space-y-4">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h2 className="font-bold text-2xl tracking-tight">
          Your contributions
        </h2>
        <a
          href="/donations/mine"
          className="text-primary font-semibold underline"
        >
          Donation history
        </a>
      </div>
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["Published", total],
          ["Active", active],
          ["With handovers", contributed],
          ["Completed", completed],
        ].map(([label, n]) => (
          <div
            key={label}
            className="bg-soft rounded-card p-4 flex flex-col-reverse"
          >
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-4xl font-bold tracking-tight">{n}</dd>
          </div>
        ))}
      </dl>
      <Actions />
    </section>
  );
}

export function Market({
  mine = false,
  donor,
  guest,
}: {
  mine?: boolean;
  donor: boolean;
  guest?: boolean;
}) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [q, setQuery] = useState("");
  const [category, choose] = useState("");
  const [ready, filter] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const response = useQuery({
    queryKey: ["market", mine, page, q, category, ready],
    queryFn: () =>
      api<Results>(
        mine
          ? "donations/mine?page=" + page
          : "donations?" +
              new URLSearchParams({
                q,
                category,
                page: String(page),
                ready: String(ready),
              }),
      ),
    refetchInterval: 30000,
  });
  const data = response.data;
  useEffect(() => {
    if (data && page > 1 && !data.items.length) setPage(1);
  }, [data, page]);
  return (
    <div className="space-y-8">
      {mine ? (
        <>
          <a href="/donations" className="font-semibold text-primary underline">
            Browse donations
          </a>
          <h1 className="section-title">My donations</h1>
          <ContributionStats />
        </>
      ) : (
        <>
          <section className="relative rounded-feature overflow-hidden bg-soft grid md:grid-cols-[1.3fr_1fr]">
            <div className="p-6 sm:p-9 lg:p-10">
              <p className="text-primary text-xs uppercase tracking-[.18em] font-bold">
                Community exchange
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-.055em] my-4">
                What’s <em className="display font-normal">available</em>
              </h1>
              <p className="text-muted max-w-sm mb-6">
                Explore items neighbors are sharing. Search by item or
                neighborhood and check the pickup window.
              </p>
              {donor ? (
                <>
                  <Actions />
                  <a
                    className="inline-block underline font-semibold py-3"
                    href="/donations/mine"
                  >
                    My donations
                  </a>
                </>
              ) : (
                <Button asChild className="py-3">
                  <a href={guest ? "/auth/login" : "/account"}>
                    {guest ? "Sign in to share" : "My account"}
                    <ArrowUpRight />
                  </a>
                </Button>
              )}
            </div>
            <img
              src="/6591162.jpg"
              alt=""
              className="w-full h-36 md:absolute md:inset-y-0 md:right-0 md:w-[43.45%] md:h-full object-cover object-[50%_60%]"
            />
          </section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <SearchField
              label="Search donations"
              value={search}
              onChange={(s) => setSearch(s.slice(0, 100))}
            />
            <label className="min-h-control flex gap-3 items-center font-semibold cursor-pointer">
              <input
                type="checkbox"
                className="size-5 accent-primary"
                checked={ready}
                onChange={(e) => {
                  filter(e.target.checked);
                  setPage(1);
                }}
              />
              Pickup open now
            </label>
          </div>
          <div
            role="group"
            aria-label="Donation category"
            className="flex gap-2 flex-wrap"
          >
            {["", ...categoryNames].map((name) => {
              const Icon = name
                ? categories[name as Category].icon
                : PackageOpen;
              return (
                <Button
                  key={name}
                  className="px-3 text-sm aria-pressed:bg-ink aria-pressed:text-paper"
                  variant="outline"
                  aria-pressed={category === name}
                  onClick={() => {
                    choose(name);
                    setPage(1);
                  }}
                >
                  <Icon />
                  {name || "All"}
                </Button>
              );
            })}
          </div>
        </>
      )}
      <section id="results" tabIndex={-1}>
        {response.isPending ? (
          <div
            role="status"
            aria-label="Loading donations"
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-64" />
            ))}
          </div>
        ) : response.isError ? (
          <ErrorState
            message={problem(response.error)}
            retry={() => response.refetch()}
            busy={response.isFetching}
          />
        ) : data?.items.length ? (
          <>
            <p role="status" className="text-muted mb-5">
              {data.total} {data.total === 1 ? "donation" : "donations"}
            </p>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {data.items.map((item) => (
                <ListingCard key={item.id} item={item} mine={mine} />
              ))}
            </div>
            <Pagination
              total={Math.ceil(data.total / 6)}
              page={page}
              onChange={(n) => {
                setPage(n);
                document.getElementById("results")?.focus();
              }}
            />
          </>
        ) : (
          <EmptyState
            icon={<PackageOpen className="mx-auto text-primary" size={40} />}
            message={
              mine
                ? "Your first donation will appear here."
                : q || ready || category
                  ? "No donations match these filters."
                  : "No active donations yet."
            }
          >
            {!mine && (q || ready || category) && (
              <Button
                variant="outline"
                onClick={() => {
                  choose("");
                  filter(false);
                  setSearch("");
                  setQuery("");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            )}
          </EmptyState>
        )}
      </section>
    </div>
  );
}
