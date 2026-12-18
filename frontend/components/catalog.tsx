import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Bookmark } from "lucide-react";
import { Button } from "./ui/button";
import { RequestCard } from "./request-card";
import { loadNeeds } from "@/lib/catalog";
export function Catalog({
  only,
  saved,
  toggle,
  reset,
}: {
  only: boolean;
  saved: string[];
  toggle: (id: string) => void;
  reset: () => void;
}) {
  const [search, setSearch] = useState("");
  const query = useQuery({
    queryKey: ["demo-needs"],
    queryFn: loadNeeds,
    retry: false,
    staleTime: 60000,
  });
  const matches = query.data?.filter(
    (item) =>
      (!only || saved.includes(item.id)) &&
      [item.title, item.category, item.area, item.groupName]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <div className="wrap">
      <div className="flex flex-wrap gap-5 justify-between items-end mb-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.15em] text-primary mb-2">
            Bengaluru · Sample requests
          </p>
          <h2 className="text-4xl lg:text-5xl tracking-[-.05em] font-bold">
            {only ? "Saved needs" : "Community needs"}
          </h2>
        </div>
        <label className="flex items-center gap-3 px-5 py-3 rounded-full border border-line bg-paper w-full sm:w-80 focus-within:ring-2 ring-primary">
          <Search size={20} />
          <input
            className="w-full min-w-0 focus-visible:outline-none placeholder:text-muted"
            type="search"
            aria-label="Search needs or areas"
            placeholder="Search needs or areas"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      {only && (
        <Button variant="outline" className="mb-5" onClick={reset}>
          View all needs
        </Button>
      )}
      {query.isPending ? (
        <div
          role="status"
          aria-label="Loading needs"
          className="grid md:grid-cols-3 gap-6"
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-2xl aspect-[1.65] mb-28 bg-line"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div role="alert" className="text-danger">
          Requests couldn’t load.{" "}
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : matches?.length ? (
        <div className="grid md:grid-cols-3 gap-7">
          <span className="sr-only" role="status">
            {matches.length} results
          </span>
          {matches.map((item) => (
            <RequestCard
              key={item.id}
              item={item}
              saved={saved.includes(item.id)}
              toggle={() => toggle(item.id)}
            />
          ))}
        </div>
      ) : (
        <div role="status" className="py-10 text-center">
          <Bookmark className="mx-auto" />
          <p className="my-4">
            {search
              ? "No matching requests."
              : only
                ? "No saved requests yet."
                : "No requests available yet."}
          </p>
          {search && (
            <Button variant="outline" onClick={() => setSearch("")}>
              Clear search
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
