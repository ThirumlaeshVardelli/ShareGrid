"use client";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bookmark,
  CheckCircle,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Surface = { children: ReactNode; className?: string };
export function Card({ children, className }: Surface) {
  const reduce = useReducedMotion();
  return (
    <motion.article
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn("relative group rounded-card", className)}
    >
      {children}
    </motion.article>
  );
}
export function Badge({ children, className }: Surface) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 bg-paper rounded-full py-1.5 px-3 font-semibold text-sm",
        className,
      )}
    >
      {children}
    </span>
  );
}
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-card bg-line", className)}
    />
  );
}
export function EmptyState({
  message,
  children,
  icon = <Bookmark className="mx-auto" />,
}: {
  message: string;
  children?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="py-10 text-center">
      {icon}
      <p role="status" className="my-4">
        {message}
      </p>
      {children}
    </div>
  );
}
export function ErrorState({
  message,
  retry,
  busy,
}: {
  message: string;
  retry: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <p role="alert" className="text-danger">
        {message}
      </p>
      <Button variant="outline" disabled={busy} onClick={retry}>
        Try again
      </Button>
    </div>
  );
}
export function Toast({
  message,
  dismiss,
}: {
  message: string;
  dismiss: () => void;
}) {
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (paused || !message) return;
    const timer = setTimeout(dismiss, 4500);
    return () => clearTimeout(timer);
  }, [message, dismiss, paused]);
  return (
    <div
      onMouseEnter={() => pause(true)}
      onMouseLeave={() => pause(false)}
      onFocus={() => pause(true)}
      onBlur={() => pause(false)}
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-10 max-w-[94vw] w-max"
    >
      <div
        className={
          message
            ? "bg-ink text-paper flex items-center gap-3 rounded-card shadow-float pl-4 pr-1 py-1"
            : ""
        }
      >
        {message && <CheckCircle size={18} />}
        <span role="status" aria-atomic="true">
          {message}
        </span>
        {message && (
          <Button
            aria-label="Dismiss notification"
            variant="ghost"
            className="hover:bg-paper/20 focus-visible:outline-paper focus-visible:outline-offset-[-4px]"
            onClick={() => {
              pause(false);
              dismiss();
            }}
          >
            <X />
          </Button>
        )}
      </div>
    </div>
  );
}
export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (total < 2) return null;
  return (
    <nav
      aria-label="Results pages"
      className="flex justify-center items-center gap-4 mt-8"
    >
      <Button
        variant="outline"
        className="px-3"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft />
      </Button>
      <span role="status">
        Page {page} of {total}
      </span>
      <Button
        variant="outline"
        className="px-3"
        disabled={page >= total}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight />
      </Button>
    </nav>
  );
}
