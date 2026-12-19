"use client";
import { useQuery } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { api, type Account } from "@/lib/account";
import { type Owned, problem } from "@/lib/donations";
import { Button } from "../ui/button";
import { Skeleton, EmptyState, ErrorState } from "../ui/surfaces";
import { Market } from "./market";
import { Editor } from "./editor";
import { Manage } from "./manage";

export function DonationPage({ view, id }: { view: string; id?: string }) {
  const { theme, setTheme } = useTheme();
  const user = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<Account>("me"),
    retry: false,
  });
  const item = useQuery({
    queryKey: ["donation", id],
    queryFn: () => api<Owned>("donations/mine/" + id),
    enabled: !!id,
    retry: false,
    refetchInterval: view === "manage" ? 15000 : false,
    refetchOnWindowFocus: view !== "edit",
  });
  const donor = ["INDIVIDUAL_DONOR", "BUSINESS_DONOR"].includes(
    user.data?.role ?? "",
  );
  return (
    <>
      <header className="border-b border-line">
        <div className="wrap min-h-18 flex items-center gap-3 sm:gap-6">
          <a
            href="/"
            className="font-bold text-xl sm:text-2xl tracking-tight mr-auto"
          >
            ShareGrid
          </a>
          <a
            className="font-semibold text-sm hidden sm:block"
            href="/donations"
          >
            Discover
          </a>
          {donor && (
            <a
              href="/donations/mine"
              className="font-semibold text-sm hidden sm:block"
            >
              My donations
            </a>
          )}
          <Button
            variant="ghost"
            aria-label="Toggle dark mode"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Moon className="moon" />
            <Sun className="sun" />
          </Button>
          <Button asChild variant="outline" className="text-sm px-3">
            <a href={user.data ? "/account" : "/auth/login"}>
              {user.data ? "My account" : "Sign in"}
            </a>
          </Button>
        </div>
      </header>
      <main className="wrap py-8 sm:py-12">
        {view === "discover" ? (
          <Market donor={donor} guest={!user.data} />
        ) : user.isPending ? (
          <Skeleton className="h-80" />
        ) : !donor ? (
          <EmptyState
            message={
              user.data
                ? "Only individual and business donors can publish donations."
                : "Please sign in to continue."
            }
          >
            <a
              className="underline"
              href={user.data ? "/donations" : "/auth/login"}
            >
              {user.data ? "Discover donations" : "Sign in"}
            </a>
          </EmptyState>
        ) : view === "mine" ? (
          <Market mine donor />
        ) : id && item.isError ? (
          <ErrorState
            message={problem(item.error)}
            retry={() => item.refetch()}
            busy={item.isFetching}
          />
        ) : id && !item.data ? (
          <Skeleton className="h-80" />
        ) : view === "manage" && item.data ? (
          <Manage item={item.data} refresh={() => item.refetch()} />
        ) : (
          <Editor item={item.data} quick={view === "food"} />
        )}
      </main>
    </>
  );
}
