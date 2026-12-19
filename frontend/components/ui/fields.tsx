"use client";
import { useId, type ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  hint,
  error,
  id,
  className,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string; error?: string }) {
  const generated = useId();
  const name = id ?? generated;
  return (
    <div className="grid gap-2 min-w-0">
      <label className="font-semibold" htmlFor={name}>
        {label}
      </label>
      {hint && (
        <span id={name + "-hint"} className="text-sm text-muted">
          {hint}
        </span>
      )}
      <input
        {...props}
        id={name}
        aria-invalid={!!error}
        aria-describedby={
          [hint && name + "-hint", error && name + "-error"]
            .filter(Boolean)
            .join(" ") || undefined
        }
        className={cn("field-control", className)}
      />
      <span
        id={name + "-error"}
        role="alert"
        className="text-sm text-danger empty:sr-only"
      >
        {error}
      </span>
    </div>
  );
}
export function SearchField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  return (
    <label className="flex items-center gap-3 px-5 py-3 rounded-full border border-muted bg-paper w-full sm:w-80 focus-within:ring-2 ring-primary">
      <Search size={20} />
      <input
        className="w-full min-w-0 focus-visible:[outline:none] placeholder:text-muted"
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
type Choice = {
  value: string;
  options: string[];
  onChange: (value: string) => void;
};
export function CategorySelect({ value, options, onChange }: Choice) {
  const group = useId();
  return (
    <fieldset className="grid grid-cols-2 w-full sm:w-auto sm:flex sm:flex-wrap gap-2 min-w-0">
      <legend className="sr-only">Category</legend>
      {["", ...options].map((option) => (
        <label key={option} className="cursor-pointer">
          <input
            type="radio"
            className="peer sr-only"
            checked={option === value}
            onChange={() => onChange(option)}
            name={group}
            value={option}
          />
          <span className="min-h-control w-full justify-center px-2 sm:px-4 rounded-full border border-line inline-flex items-center bg-paper text-sm font-semibold hover:bg-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-checked:bg-ink peer-checked:text-paper">
            {option || "All categories"}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
export function LocationSelect({ value, options, onChange }: Choice) {
  return (
    <select
      aria-label="Neighborhood"
      className="field-control rounded-full sm:w-auto cursor-pointer"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">All neighborhoods</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  );
}
