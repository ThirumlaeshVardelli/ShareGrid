"use client";
import { useState, useRef, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, LockKeyhole, X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { api } from "@/lib/account";
import {
  categoryNames,
  categories,
  date,
  imageUrl,
  problem,
  type Category,
  type Owned,
} from "@/lib/donations";
import { Field } from "../ui/fields";
import { ImageUpload } from "../ui/image-upload";
import { Button } from "../ui/button";

function local(value?: string | null) {
  if (!value) return "";
  const time = new Date(value);
  return new Date(time.getTime() - time.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
async function upload(file: File) {
  if (file.type !== "image/webp") return file;
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width * bitmap.height > 24000000) throw Error();
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject()),
        "image/jpeg",
        0.86,
      ),
    );
  } finally {
    bitmap.close();
  }
}

export function Editor({ item, quick }: { item?: Owned; quick: boolean }) {
  const [step, go] = useState(quick || item ? 1 : 0);
  const [category, choose] = useState<Category>(item?.category ?? "Food");
  const [form, set] = useState({
    title: item?.title ?? "",
    description: item?.description ?? "",
    detail: item?.detail ?? "",
    unit: item?.unit ?? "meals",
    quantity: String(item?.quantity ?? 1),
    area: item?.area ?? "",
    address: item?.address ?? "",
    contact: item?.contact ?? "",
    available: local(item?.available ?? new Date().toISOString()),
    pickup_end: local(item?.pickup_end),
    expiry: local(item?.expiry),
    prepared: local(item?.prepared),
  });
  const [partial, split] = useState(item?.partial ?? false);
  const [kept, retain] = useState(
    item?.photos.split(",").filter(Boolean) ?? [],
  );
  const [files, select] = useState<File[]>([]);
  const [checking, check] = useState(false);
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const key = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const Icon = categories[category].icon;
  const food = category === "Food";
  const perishable = food || category === "Groceries";
  const steps = ["Category", "Details", "Pickup", "Review"];
  const stage = quick ? ["Food & pickup", "Review"] : steps.slice(item ? 1 : 0);
  const current = quick ? (step === 3 ? 1 : 0) : step - (item ? 1 : 0);
  function move(next: number) {
    report("");
    go(next);
    requestAnimationFrame(() => {
      heading.current?.focus();
      heading.current?.scrollIntoView({ block: "center" });
    });
  }
  function bind(name: keyof typeof form) {
    return {
      value: form[name],
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
      ) => {
        key.current = "";
        report("");
        set({ ...form, [name]: e.target.value });
      },
    };
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || checking || step === 0) return;
    if (
      step === 1 &&
      [form.title, form.description, form.detail].some((value) => !value.trim())
    ) {
      report("Enter a title, description and category details.");
      return;
    }
    if (step === 1 && !quick) {
      move(2);
      return;
    }
    const available = new Date(form.available),
      end = new Date(form.pickup_end),
      expiry = perishable ? new Date(form.expiry) : end;
    const prepared = food ? new Date(form.prepared) : null;
    if (!form.address.trim() || !form.area.trim() || !form.contact.trim()) {
      report("Enter a neighborhood and private pickup details.");
      return;
    }
    if (!(end > available) || end.getTime() <= Date.now()) {
      report("Pickup must close after it opens and in the future.");
      return;
    }
    if (end > expiry) {
      report("Close pickup on or before the expiry time.");
      return;
    }
    if (prepared && (prepared > available || prepared.getTime() > Date.now())) {
      report(
        "Preparation must be in the past and no later than pickup opening.",
      );
      return;
    }
    if (step !== 3) {
      move(3);
      return;
    }
    wait(true);
    report("");
    try {
      const data = new FormData();
      data.append(
        "draft",
        new Blob(
          [
            JSON.stringify({
              ...form,
              safe: new FormData(e.currentTarget).has("safe"),
              category,
              partial,
              quantity: Number(form.quantity),
              available,
              pickup_end: end,
              expiry,
              prepared,
              version: item?.version ?? 0,
              images: kept,
            }),
          ],
          { type: "application/json" },
        ),
      );
      for (const file of files)
        data.append("photos", await upload(file), "photo");
      key.current ||= crypto.randomUUID();
      const result = await api<{ id: string }>(
        item ? "donations/" + item.id + "/edit" : "donations",
        "POST",
        data,
        key.current,
      );
      location.replace("/donations/manage/" + result.id);
    } catch (e) {
      report(problem(e));
      wait(false);
    }
  }
  if (item && item.status !== "ACTIVE")
    return (
      <p>
        This listing has closed.{" "}
        <a href="/donations/mine" className="underline">
          View history
        </a>
      </p>
    );
  return (
    <div className="max-w-5xl mx-auto">
      <a
        className="inline-flex gap-2 items-center font-semibold mb-6 text-primary"
        href={item ? "/donations/manage/" + item.id : "/donations/mine"}
      >
        <ArrowLeft size={18} />
        My donations
      </a>
      <div className="grid gap-7 lg:grid-cols-[.75fr_1.25fr] lg:gap-14 items-start">
        <aside className="bg-soft rounded-feature overflow-hidden lg:sticky lg:top-6">
          <div className="p-6 sm:p-8">
            <p className="text-sm font-bold text-primary mb-3">
              Step {current + 1} of {stage.length} · {stage[current]}
            </p>
            <h1 ref={heading} tabIndex={-1} className="section-title">
              {item
                ? "Edit donation"
                : quick
                  ? "Share surplus food"
                  : step === 0
                    ? "What can you give?"
                    : step === 3
                      ? "Ready to share?"
                      : step === 2
                        ? "Plan pickup"
                        : "Tell us more"}
            </h1>
            <div className="flex gap-2 mt-5">
              {stage.map((label, i) => (
                <span
                  key={label}
                  className={
                    "flex-1 h-1.5 rounded-full transition-colors " +
                    (i <= current ? "bg-primary" : "bg-line")
                  }
                />
              ))}
            </div>
            {step > 0 && (
              <p className="flex items-center gap-3 mt-6">
                <Icon />
                {category} · {form.quantity} {form.unit}
              </p>
            )}
          </div>
          <img
            src={quick ? "/6591162.jpg" : "/6591164.jpg"}
            alt=""
            className="hidden lg:block h-56 w-full object-cover"
          />
        </aside>
        <motion.form
          key={step}
          onSubmit={submit}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-5 min-w-0"
        >
          {step === 0 && (
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {categoryNames.map((c) => {
                const Symbol = categories[c].icon;
                return (
                  <button
                    key={c}
                    type="button"
                    className="group rounded-card border border-line p-3 sm:p-7 text-left hover:bg-soft hover:border-primary transition"
                    onClick={() => {
                      choose(c);
                      key.current = "";
                      if (c !== category)
                        set({ ...form, unit: categories[c].unit, detail: "" });
                      move(1);
                    }}
                  >
                    <Symbol className="size-9 mb-7 text-primary transition-transform group-hover:-translate-y-1" />
                    <span className="font-bold flex justify-between items-center">
                      {c}
                      <ArrowRight size={16} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {step === 1 && (
            <>
              <Field
                label="Donation title"
                required
                maxLength={90}
                pattern=".*\S.*"
                {...bind("title")}
              />
              <Field
                label={food ? "Food description" : "Description"}
                required
                maxLength={800}
                hint="Public information only. Keep contact details and street addresses private."
                {...bind("description")}
              />
              <Field
                label={categories[category].label}
                placeholder={categories[category].hint}
                required
                maxLength={200}
                {...bind("detail")}
              />
              {food && (
                <Field
                  label="Prepared at"
                  type="datetime-local"
                  max={local(new Date().toISOString())}
                  required
                  {...bind("prepared")}
                />
              )}
              <div className="grid grid-cols-2 gap-4">
                <Field
                  type="number"
                  min={(item?.distributed ?? 0) + 1}
                  max={1000000}
                  required
                  label="Total quantity"
                  {...bind("quantity")}
                />
                <label className="grid gap-2 font-semibold">
                  Unit
                  <select
                    className="field-control"
                    disabled={!!item?.distributed}
                    {...bind("unit")}
                  >
                    {[
                      "items",
                      "kg",
                      "litres",
                      "meals",
                      "packs",
                      "sets",
                      "books",
                    ].map((u) => (
                      <option key={u}>{u}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="flex gap-3 items-center min-h-control">
                <input
                  className="size-5 accent-primary"
                  type="checkbox"
                  disabled={!!item?.distributed}
                  checked={partial}
                  onChange={(e) => {
                    key.current = "";
                    split(e.target.checked);
                  }}
                />
                Allow partial pickups
              </label>
              {kept.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {kept.map((id, i) => (
                    <div className="relative" key={id}>
                      <img
                        src={imageUrl(id)}
                        alt={"Existing photo " + (i + 1)}
                        className="rounded-card object-cover size-24"
                      />
                      <Button
                        variant="ghost"
                        className="absolute right-1 top-1 bg-paper"
                        aria-label={"Remove existing photo " + (i + 1)}
                        onClick={() => {
                          key.current = "";
                          retain(kept.filter((v) => v !== id));
                        }}
                      >
                        <X />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              {kept.length < 5 && (
                <ImageUpload
                  files={files}
                  maxFiles={5 - kept.length}
                  onBusy={check}
                  onChange={(list) => {
                    key.current = "";
                    select(list);
                  }}
                />
              )}
            </>
          )}
          {(step === 2 || (quick && step === 1)) && (
            <>
              <h2 className="text-xl font-bold">Pickup window</h2>
              <Field
                label="Neighborhood"
                hint="Only this general area appears publicly."
                required
                maxLength={80}
                {...bind("area")}
              />
              <Field
                type="datetime-local"
                label="Pickup opens"
                hint={
                  "Local time · " +
                  Intl.DateTimeFormat().resolvedOptions().timeZone
                }
                required
                {...bind("available")}
              />
              <Field
                type="datetime-local"
                label="Pickup closes"
                required
                {...bind("pickup_end")}
              />
              {perishable && (
                <Field
                  type="datetime-local"
                  label={food ? "Safe collection deadline" : "Grocery expiry"}
                  required
                  max={food && item ? local(item.expiry) : undefined}
                  hint={
                    food && item
                      ? "You can shorten the original deadline."
                      : undefined
                  }
                  {...bind("expiry")}
                />
              )}
              <div className="bg-soft p-5 rounded-card grid gap-4 min-w-0">
                <p className="font-semibold flex gap-2 items-center">
                  <LockKeyhole size={18} />
                  Private pickup details
                </p>
                <Field
                  label="Pickup address"
                  required
                  maxLength={300}
                  {...bind("address")}
                />
                <Field
                  label="Pickup contact"
                  required
                  maxLength={120}
                  {...bind("contact")}
                />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="text-3xl tracking-tight font-bold break-words">
                {form.title}
              </h2>
              <p className="break-words">{form.description}</p>
              <dl className="grid gap-3 break-words">
                {[
                  [categories[category].label, form.detail],
                  ["Pickup", form.area],
                  [
                    "Window",
                    date(form.available) + " – " + date(form.pickup_end),
                  ],
                  ...(food ? [["Prepared", date(form.prepared)]] : []),
                  ...(perishable ? [["Expiry", date(form.expiry)]] : []),
                  [
                    "Collection",
                    partial ? "Partial pickups allowed" : "Collect together",
                  ],
                  ["Photos", String(kept.length + files.length)],
                  ["Private address", form.address],
                  ["Private contact", form.contact],
                ].map(([label, v]) => (
                  <div key={label} className="border-b border-line pb-3">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              {perishable && (
                <label className="flex gap-3">
                  <input
                    required
                    name="safe"
                    type="checkbox"
                    className="size-5 shrink-0 accent-primary"
                  />
                  I confirm this food has been safely stored and is suitable to
                  share.
                </label>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="text-danger">
              {error}
            </p>
          )}
          {step > 0 && (
            <div className="flex justify-between gap-2 flex-wrap">
              {current > 0 && (
                <Button
                  disabled={busy || checking}
                  variant="outline"
                  onClick={() => move(quick ? 1 : step - 1)}
                >
                  Back
                </Button>
              )}
              <Button
                className="ml-auto"
                type="submit"
                disabled={busy || checking}
              >
                {busy
                  ? "Saving…"
                  : step === 3
                    ? item
                      ? "Save changes"
                      : "Publish donation"
                    : step === 1 && !quick
                      ? "Continue"
                      : "Review donation"}
                {step === 3 ? <Check /> : <ArrowRight />}
              </Button>
            </div>
          )}
        </motion.form>
      </div>
    </div>
  );
}
