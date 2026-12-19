# Working on ShareGrid

Read PLAN.md, ARCHITECTURE.md and PROGRESS.md before editing. Preserve other work. Build one increment at a time. Label and isolate examples. Connect visible controls to working behavior.

Follow DESIGN.md. Review hierarchy, contrast, reduced motion, keyboard focus, touch targets, errors and empty results on mobile and desktop in both themes. Run README.md checks against the API. Record results, limitations and next steps in PROGRESS.md before marking anything complete.

Use replaceable Google Maps Platform adapters for visualization, Places discovery and Routes calculations. Keep matching and authorized spatial data in PostGIS. Never implement a navigation engine or infer verification from Places. Preserve list access without keys, enforce quota and billing safeguards and keep server credentials private.

Use a dedicated local Compose database and Mailpit for QA. Run the Maven wrapper from backend. Preserve migrations already applied. Add new numbered migrations for schema changes. Keep secrets in ignored local environment files or deployment secrets. Never log passwords or email links. Validate the active database session and current role on the server. Exercise denial cases when changing authorization.