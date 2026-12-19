import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { CategorySelect, LocationSelect, SearchField } from "./ui/fields";
import { EmptyState, ErrorState, Pagination, Skeleton } from "./ui/surfaces";
import { Confirmation } from "./modal";

import { Button } from "./ui/button";
import { RequestCard } from "./request-card";
import { loadNeeds } from "@/lib/catalog";
const pageSize = 6;
export function Catalog({
  only,
  saved,
  toggle,
  reset,
  clear,
}: {
  only: boolean;
  saved: string[];
  toggle: (id: string) => void;
  clear: () => void;
  reset: () => void;
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  const [requested, setPage] = useState(1);
  const heading = useRef<HTMLHeadingElement>(null);
  function focusResults() {
    heading.current?.focus();
  }
  function change(setter: (value: string) => void) {
    return (value: string) => {
      setter(value);
      setPage(1);
    };
  }
  const filtered = search || category || area;
  function resetFilters() {
    setSearch("");
    setCategory("");
    setArea("");
    setPage(1);
    focusResults();
  }
  const query = useQuery({
    queryKey: ["demo-needs"],
    queryFn: loadNeeds,
    retry: false,
    staleTime: 60000,
  });
  const matches = query.data?.filter(
    (item) =>
      (!category || item.category === category) &&
      (!area || item.area === area) &&
      (!only || saved.includes(item.id)) &&
      [item.title, item.category, item.area, item.groupName]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const options = (field: "area" | "category") =>
    Array.from(new Set(query.data?.map((item) => item[field]))).sort();
  const total = Math.ceil((matches?.length ?? 0) / pageSize);
  const page = Math.min(requested, Math.max(1, total));
  return (
    <div className="wrap">
      <div className="flex flex-wrap gap-5 justify-between items-end mb-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.15em] text-primary mb-2">
            Bengaluru · Sample requests
          </p>
          <h2 ref={heading} tabIndex={-1} className="section-title">
            {only ? "Saved needs" : "Community needs"}
          </h2>
        </div>

        <SearchField
          label="Search needs or areas"
          value={search}
          onChange={change(setSearch)}
        />
      </div>
      {only && (
        <div className="flex gap-4 mb-5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => {
              reset();
              document.getElementById("needs")?.focus();
            }}
          >
            View all needs
          </Button>
          {saved.length > 0 && (
            <Confirmation
              trigger={
                <Button variant="ghost" className="px-4">
                  Clear saved
                </Button>
              }
              title="Clear saved requests?"
              description="This will remove all your bookmarks from this saved list, including requests hidden by filters."
              action="Clear all"
              onConfirm={() => {
                clear();
                resetFilters();
              }}
              returnFocus={focusResults}
            />
          )}
        </div>
      )}
      {query.data?.length ? (
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <CategorySelect
            options={options("category")}
            value={category}
            onChange={change(setCategory)}
          />
          <LocationSelect
            options={options("area")}
            value={area}
            onChange={change(setArea)}
          />
        </div>
      ) : null}
      {query.isPending ? (
        <div
          role="status"
          aria-label="Loading needs"
          className="grid md:grid-cols-3 gap-7"
        >
          {[1, 2, 3].map((i) => (
            <div key={i}>
              <Skeleton className="aspect-[1.65]" />
              <Skeleton className="h-6 w-2/3 mt-4" />
              <Skeleton className="h-4 mt-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          message="Requests couldn’t load."
          busy={query.isFetching}
          retry={() => query.refetch()}
        />
      ) : matches?.length ? (
        <>
          <div className="grid md:grid-cols-3 gap-7">
            <span className="sr-only" role="status">
              {matches.length} results
            </span>
            {matches
              .slice((page - 1) * pageSize, page * pageSize)
              .map((item) => (
                <RequestCard
                  key={item.id}
                  item={item}
                  saved={saved.includes(item.id)}
                  toggle={() => {
                    toggle(item.id);
                    if (only) focusResults();
                  }}
                />
              ))}
          </div>
          <Pagination
            page={page}
            total={total}
            onChange={(next) => {
              setPage(next);
              focusResults();
              heading.current?.scrollIntoView();
            }}
          />
        </>
      ) : (
        <EmptyState
          message={
            filtered
              ? "No matching requests."
              : only
                ? "No saved requests yet."
                : "No requests available yet."
          }
        >
          {filtered && (
            <Button variant="outline" onClick={resetFilters}>
              {category || area ? "Reset filters" : "Clear search"}
            </Button>
          )}
        </EmptyState>
      )}
    </div>
  );
}
