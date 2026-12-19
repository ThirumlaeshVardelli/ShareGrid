"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "./ui/button";

const sections = {
  profile: "Your profile",
  discover: "Explore needs",
  donations: "Donations",
  offers: "Offers",
  saved: "Saved requests",
  resources: "Find resources",
  requests: "My requests",
  institution: "Institution",
  requirements: "Requirements",
  campaigns: "Campaigns",
  surplus: "Surplus food",
  pickups: "Pickups",
  availability: "Availability",
  assignments: "Assignments",
  deliveries: "Deliveries",
  verification: "Verification",
  reports: "Reports",
  analytics: "Analytics",
};
type Section = keyof typeof sections;
export const workspaces = {
  INDIVIDUAL_DONOR: {
    title: "Individual donor",
    order: ["discover", "donations", "offers", "saved"],
    layout: "reading",
  },
  RECIPIENT: {
    title: "Recipient",
    order: ["resources", "requests", "saved"],
    layout: "reading",
  },
  INSTITUTION_MANAGER: {
    title: "Institution manager",
    order: ["institution", "requirements", "offers", "campaigns"],
    layout: "wide",
  },
  BUSINESS_DONOR: {
    title: "Business donor",
    order: ["surplus", "pickups", "donations", "offers"],
    layout: "wide",
  },
  VOLUNTEER: {
    title: "Volunteer",
    order: ["assignments", "availability", "deliveries"],
    layout: "field",
  },
  ADMIN: {
    title: "Administrator",
    order: ["analytics", "verification", "reports"],
    layout: "wide",
  },
} as const satisfies Record<
  string,
  { title: string; order: readonly Section[]; layout: string }
>;
export type Role = keyof typeof workspaces;
const layouts = {
  reading: "max-w-4xl",
  wide: "max-w-none",
  field: "max-w-2xl mx-auto",
};

// The host supplies verified role and already-authorized destinations.
export function Workspace({
  role,
  links,
  active,
  children,
}: {
  role: Role;
  links: Partial<Record<Section, string>>;
  active: Section;
  children: ReactNode;
}) {
  const config = workspaces[role];
  const [open, set] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <div className="wrap py-panel grid gap-panel lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside
        className="min-w-0"
        onKeyDown={(event) => {
          if (open && event.key === "Escape") {
            set(false);
            button.current?.focus();
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) set(false);
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <strong>{config.title}</strong>
          <Button
            ref={button}
            className="lg:hidden"
            aria-expanded={open}
            aria-controls={id}
            aria-label="Workspace menu"
            variant="ghost"
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        <nav
          id={id}
          aria-label={config.title}
          className={`${open ? "grid" : "hidden"} lg:grid gap-1`}
        >
          {([...config.order, "profile"] as Section[]).map(
            (key) =>
              links[key] && (
                <a
                  key={key}
                  href={links[key]}
                  onClick={() => set(false)}
                  aria-current={key === active ? "page" : undefined}
                  className="min-h-control px-4 py-3 rounded-card hover:bg-soft aria-[current=page]:bg-soft aria-[current=page]:font-bold aria-[current=page]:text-primary"
                >
                  {sections[key]}
                </a>
              ),
          )}
        </nav>
      </aside>
      <main className={`w-full min-w-0 ${layouts[config.layout]}`}>
        {children}
      </main>
    </div>
  );
}
