"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, LogOut, Bookmark, ShieldCheck } from "lucide-react";
import { Workspace, workspaces, type Role } from "./workspace";
import { Button } from "./ui/button";
import { Field } from "./ui/fields";
import { Card, Badge, ErrorState, Skeleton } from "./ui/surfaces";
import { Confirmation } from "./modal";
import { api, ApiError, type Account } from "@/lib/account";

const covers: Record<Role, string> = {
  INDIVIDUAL_DONOR: "6591164",
  RECIPIENT: "6591162",
  BUSINESS_DONOR: "4110251",
  INSTITUTION_MANAGER: "notebooks",
  ADMIN: "6591154",
  VOLUNTEER: "6591154",
};
const actions: Record<Role, [string, string]> = {
  INDIVIDUAL_DONOR: ["Find your next contribution", "Explore community needs"],
  BUSINESS_DONOR: ["Plan a workplace collection", "Browse requested supplies"],
  RECIPIENT: ["Explore your neighborhood", "See local requests"],
  VOLUNTEER: ["Get to know local groups", "Explore the community"],
  INSTITUTION_MANAGER: ["Institution review", "View institution status"],
  ADMIN: ["Institution verification", "Review applications"],
};
type Application = {
  id: string;
  name: string;
  email: string;
  evidence: string;
};

import { ContributionStats } from "./donations/market";
export function Dashboard() {
  const query = useQuery({
    queryKey: ["profile"],
    queryFn: () => api<Account>("me"),
    retry: false,
  });
  const user = query.data;
  const [error, report] = useState("");
  const [notice, notify] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useQuery({
    queryKey: ["reviews"],
    queryFn: () => api<Application[]>("admin/institutions"),
    enabled: user?.role === "ADMIN",
    retry: false,
  });
  useEffect(() => {
    if (query.error instanceof ApiError && query.error.status === 401)
      location.replace("/auth/login");
  }, [query.error]);
  async function save(path: string, method: string, body?: unknown) {
    if (busy) return;
    setBusy(true);
    report("");
    notify("");
    try {
      await api(path, method, body);
      if (path === "auth/logout") {
        location.replace("/");
        return;
      }
      await query.refetch();
      if (user?.role === "ADMIN") await pending.refetch();
      notify(path === "me" ? "Profile updated" : "Review status updated");
    } catch {
      report("We couldn’t save that change. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (query.isError)
    return (
      <main className="wrap py-16">
        <ErrorState
          message="Couldn’t load your account."
          busy={query.isFetching}
          retry={() => query.refetch()}
        />
      </main>
    );
  if (!user)
    return (
      <main role="status" aria-label="Loading account" className="wrap py-12">
        <Skeleton className="h-48" />
      </main>
    );
  const [title, cta] = actions[user.role];
  const manager = user.role === "INSTITUTION_MANAGER",
    admin = user.role === "ADMIN";
  const target = manager || admin ? "#review" : "/#needs";
  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex items-center justify-between py-4">
          <a href="/" className="font-bold text-2xl tracking-tight">
            ShareGrid
          </a>
          <Button
            disabled={busy}
            variant="outline"
            onClick={() => save("auth/logout", "POST")}
          >
            <LogOut />
            Sign out
          </Button>
        </div>
      </header>
      <Workspace
        role={user.role}
        links={{
          profile: "#profile",
          donations: "/donations/mine",
          surplus: "/donations/food",
          discover: "/#needs",
          saved: "/?saved=1#needs",
          institution: "#review",
          verification: "#review",
          resources: "/#needs",
        }}
        active="profile"
      >
        <div className="space-y-6 pb-12">
          <Card className="bg-soft rounded-feature overflow-hidden grid md:grid-cols-[minmax(0,1fr)_30%]">
            <div className="p-panel sm:p-9 min-w-0">
              <Badge>{workspaces[user.role].title}</Badge>
              <h1 className="section-title my-5 break-words">
                Hello, <em className="display font-normal">{user.name}</em>
              </h1>
              <p className="mb-5 text-muted">{title}</p>
              <Button asChild>
                <a className="text-center" href={target}>
                  {cta}
                  <ArrowUpRight />
                </a>
              </Button>
            </div>
            <div className="relative hidden md:block">
              <Image
                fill
                alt=""
                unoptimized
                src={`/${covers[user.role]}.jpg`}
                className="object-cover"
              />
            </div>
          </Card>
          <a
            href="/?saved=1#needs"
            className="flex items-center gap-3 border border-line rounded-card p-5 hover:bg-soft"
          >
            <Bookmark />
            Saved requests
            <strong className="ml-auto">{user.bookmarks.length}</strong>
            <ArrowUpRight />
          </a>
          {["INDIVIDUAL_DONOR", "BUSINESS_DONOR"].includes(user.role) && (
            <ContributionStats />
          )}
          {(manager || admin) && (
            <section id="review" className="space-y-4">
              <h2 className="text-2xl font-bold break-words">
                {manager ? user.institution : "Pending applications"}
              </h2>
              {manager && (
                <>
                  <Badge className="bg-soft">{user.status}</Badge>
                  <p>
                    {user.status === "APPROVED"
                      ? "Your institution has been verified."
                      : user.status === "PENDING"
                        ? "An administrator will check your registration reference."
                        : "Submit a corrected registration reference for review."}
                  </p>
                  {user.status === "REJECTED" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        save(
                          "institution",
                          "PUT",
                          Object.fromEntries(new FormData(e.currentTarget)),
                        );
                      }}
                    >
                      <Field
                        label="Registration reference"
                        name="evidence"
                        required
                        maxLength={500}
                      />
                      <Button className="mt-4" disabled={busy} type="submit">
                        Resubmit
                      </Button>
                    </form>
                  )}
                </>
              )}
              {admin &&
                (pending.isPending ? (
                  <Skeleton className="h-28" />
                ) : pending.isError ? (
                  <ErrorState
                    message="Unable to load applications."
                    busy={pending.isFetching}
                    retry={() => pending.refetch()}
                  />
                ) : pending.data.length ? (
                  pending.data.map((item) => (
                    <Card
                      key={item.id}
                      className="border border-line p-panel space-y-3 break-words"
                    >
                      <h3 className="font-bold">{item.name}</h3>
                      <p>{item.email}</p>
                      <p>{item.evidence}</p>
                      <div className="flex flex-wrap gap-2">
                        {["Approve", "Reject"].map((label) => (
                          <Confirmation
                            key={label}
                            trigger={
                              <Button disabled={busy} variant="outline">
                                {label}
                              </Button>
                            }
                            action={label}
                            title={label + " application?"}
                            description="Check the reference with the issuing authority before deciding. This decision is recorded."
                            onConfirm={() =>
                              save("admin/institutions/" + item.id, "POST", {
                                approve: label === "Approve",
                              })
                            }
                          />
                        ))}
                      </div>
                    </Card>
                  ))
                ) : (
                  <p>No applications awaiting review.</p>
                ))}
            </section>
          )}
          <form
            id="profile"
            className="grid gap-4 max-w-lg"
            onSubmit={(e) => {
              e.preventDefault();
              save(
                "me",
                "PATCH",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            <h2 className="font-bold text-2xl">Your profile</h2>
            <p className="flex items-center gap-2 text-muted break-all">
              <ShieldCheck className="shrink-0" />
              {user.email}
            </p>
            <Field
              label="Display name"
              name="name"
              defaultValue={user.name}
              required
              pattern={".*\\S.*"}
              maxLength={80}
            />
            <Button
              className="justify-self-start"
              type="submit"
              disabled={busy}
            >
              {busy ? "Saving…" : "Save profile"}
            </Button>
          </form>
          <p role="status">{notice}</p>
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
        </div>
      </Workspace>
    </>
  );
}
