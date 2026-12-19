"use client";
import { useState, useRef, useEffect } from "react";
import { Field } from "./fields";
import { Button } from "./button";
import { X } from "lucide-react";

function Preview({ file }: { file: File }) {
  const [src, set] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    set(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return src ? (
    <img
      className="size-16 rounded-card object-cover"
      src={src}
      alt={"Preview of " + file.name}
    />
  ) : null;
}

export function ImageUpload({
  files,
  onChange,
  maxFiles = 5,
  onBusy,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
  onBusy?: (busy: boolean) => void;
}) {
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function add(batch: File[]) {
    if (!batch.length) return;
    setError("");
    if (files.length + batch.length > maxFiles)
      return setError("Choose up to " + maxFiles + " images.");
    if (
      batch.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5242880,
      )
    )
      return setError("Choose JPEG, PNG or WebP images up to 5 MB each.");
    setBusy(true);
    onBusy?.(true);
    try {
      for (const file of batch) {
        const bitmap = await createImageBitmap(file);
        bitmap.close();
      }
      onChange([...files, ...batch]);
    } catch {
      setError("An image could not be read. Choose another file.");
    } finally {
      setBusy(false);
      onBusy?.(false);
    }
  }
  return (
    <div className="space-y-3">
      <Field
        ref={input}
        type="file"
        multiple
        label="Add photos"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        hint={`Up to ${maxFiles} JPEG, PNG or WebP files, 5 MB each.`}
        error={error}
        className="file:font-semibold file:text-primary file:mr-3 file:cursor-pointer"
        onChange={(event) => {
          const batch = Array.from(event.target.files ?? []);
          event.target.value = "";
          void add(batch);
        }}
      />
      <p className="text-sm text-muted" role="status">
        {busy ? "Checking images…" : files.length + " selected"}
      </p>
      {files.map((file, i) => (
        <div className="flex items-center gap-3" key={i}>
          <Preview file={file} />
          <span className="flex-1 truncate">{file.name}</span>
          <Button
            variant="ghost"
            disabled={busy}
            aria-label={"Remove " + file.name}
            onClick={() => {
              onChange(files.filter((_, index) => index !== i));
              setError("");
              input.current?.focus();
            }}
          >
            <X />
          </Button>
        </div>
      ))}
    </div>
  );
}
