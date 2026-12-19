"use client";
import { useState, useRef } from "react";
import { ArrowLeft, LockKeyhole, MapPin, Pencil, Check } from "lucide-react";
import { type Owned, date, problem } from "@/lib/donations";
import { api } from "@/lib/account";
import { Details } from "./gallery";
import { Button } from "../ui/button";
import { Badge } from "../ui/surfaces";
import { Confirmation } from "../modal";
import { Field } from "../ui/fields";

export function Manage({
  item,
  refresh,
}: {
  item: Owned;
  refresh: () => Promise<unknown>;
}) {
  const [error, report] = useState("");
  const [busy, setBusy] = useState(false);
  const [amount, quantity] = useState("1");
  const keys = useRef(new Map<string, string>());
  const left = item.quantity - item.distributed;
  const open = item.status === "ACTIVE";
  async function change(action: "cancel" | "handover") {
    if (busy) return;
    const command = {
      action,
      amount: action === "cancel" ? 0 : item.partial ? Number(amount) : left,
      version: item.version,
    };
    const signature = JSON.stringify(command);
    if (!keys.current.has(signature))
      keys.current.set(signature, crypto.randomUUID());
    setBusy(true);
    report("");
    try {
      await api(
        "donations/" + item.id + "/activity",
        "POST",
        command,
        keys.current.get(signature),
      );
      await refresh();
      quantity("1");
    } catch (e) {
      report(problem(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-5xl mx-auto">
      <a
        href="/donations/mine"
        className="text-primary inline-flex gap-2 items-center font-bold"
      >
        <ArrowLeft size={18} />
        My donations
      </a>
      <div className="flex flex-wrap items-center gap-4 my-7">
        <h1 className="section-title break-words min-w-0">{item.title}</h1>
        <Badge className="bg-soft">{item.status}</Badge>
        {open && (
          <Button variant="outline" asChild>
            <a href={"/donations/edit/" + item.id}>
              <Pencil />
              Edit donation
            </a>
          </Button>
        )}
      </div>
      <div className="grid gap-8 md:grid-cols-2 md:gap-12 items-start">
        <Details item={item} />
        <div className="grid gap-6 min-w-0">
          <div className="rounded-feature bg-soft p-panel space-y-3 break-words">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <LockKeyhole size={18} />
              Private pickup
            </h2>
            <p>{item.address}</p>
            <p>{item.contact}</p>
            <a
              rel="noreferrer"
              target="_blank"
              className="inline-flex items-center gap-2 font-semibold underline text-primary"
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" +
                encodeURIComponent(item.address + ", " + item.area)
              }
            >
              <MapPin size={18} />
              Open in Google Maps
            </a>
          </div>
          {open && (
            <section className="space-y-4 border border-line rounded-feature p-panel">
              <h2 className="font-bold text-xl">Record a handover</h2>
              {new Date(item.available).getTime() > Date.now() ? (
                <p>Pickup opens {date(item.available)}.</p>
              ) : (
                <>
                  <p className="text-muted">
                    Only record items already collected. This reduces the
                    available quantity.
                  </p>
                  {item.partial && (
                    <Field
                      type="number"
                      label={"Quantity handed over (" + item.unit + ")"}
                      value={amount}
                      min={1}
                      max={left}
                      onChange={(e) => quantity(e.target.value)}
                    />
                  )}
                  <Confirmation
                    trigger={
                      <Button
                        disabled={
                          busy ||
                          (item.partial &&
                            (!Number.isInteger(Number(amount)) ||
                              Number(amount) < 1 ||
                              Number(amount) > left))
                        }
                      >
                        <Check />
                        Record pickup
                      </Button>
                    }
                    title="Confirm pickup?"
                    description={
                      "Record " +
                      (item.partial ? amount : left) +
                      " " +
                      item.unit +
                      " as collected. This cannot be undone."
                    }
                    action="Confirm pickup"
                    onConfirm={() => change("handover")}
                  />
                </>
              )}
              <Confirmation
                trigger={
                  <Button
                    variant="ghost"
                    className="text-danger px-3"
                    disabled={busy}
                  >
                    Cancel donation
                  </Button>
                }
                title="Cancel this donation?"
                description="Remove the remaining quantity from discovery. Previous pickups stay in your history."
                action="Confirm cancellation"
                onConfirm={() => change("cancel")}
              />
            </section>
          )}
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          <section>
            <h2 className="font-bold text-xl mb-5">Activity history</h2>
            <ol
              className="ml-2 border-l border-line space-y-6"
              aria-live="polite"
            >
              {item.history.map((entry) => (
                <li className="pl-5 relative" key={entry.version}>
                  <span className="absolute -left-1.5 top-1.5 size-3 rounded-full bg-primary" />
                  <strong>{entry.action}</strong>
                  <p className="text-muted text-sm">
                    {date(entry.occurred)} · {entry.distributed} of{" "}
                    {entry.quantity} collected
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
