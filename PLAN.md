# ShareGrid delivery plan

0. Inspect the repository and define architecture and review gates.
1. Completed. Establish visual standards, responsive components, navigation and landing experience with a read-only API.
2. Completed locally. Integrate PostgreSQL/PostGIS, Flyway, registration, email verification, login, recovery, rotating JWTs, protected profiles, six role workspaces, persistent bookmarks and institution review.
3. Completed locally. Manage donor listings, uploads, handovers, expiry and pickup windows. Provide public discovery and personal contribution statistics.
4. Extend review with private document uploads and add institutional profiles, a directory and manager-owned requirements.
5. Match offers deterministically. Test concurrent pooling, duplicate requests and cancellation recovery.
6. Add Google Maps JavaScript clusters, Places autocomplete, custom markers and surplus pinning, PostGIS proximity, list filters and surplus safety checks through handoff.
7. Use Google Routes and Compute Route Matrix with Google Maps navigation links. Dispatch volunteers by capacity. Test reassignment, cancellation and delivery proof.
8. Track campaigns and deliver notifications with retry and dead-letter tests.
9. Build moderation, disputes and audited admin analytics from persisted activity.
10. Review accessibility, security, load and recovery. Automate deployment and rollback.

## Phase 1 acceptance criteria

- Retain the public landing page and use shared light and dark tokens for fields, controls, cards, dialogs and feedback.
- Exercise combined search and filters, saved requests, cancellation and confirmation, empty results, retry and pagination.
- Verify local image validation, previews and removal in isolated tests. Keep uploads and role navigation off public routes.
- Check six role-specific navigation configurations on mobile and desktop. Only the host may supply authorized links.
- Gate completion on production build, strict TypeScript, backend tests, keyboard paths, responsive review and automated accessibility scans. Record results in PROGRESS.md.
- Keep Phase 2 separate. It will supply real identity and authorization before enabling workspace routes.

## Phase 2 acceptance criteria

- Run Flyway against Compose PostgreSQL and validate isolated integration test migrations.
- Verify denied privilege escalation, failed authentication, token expiry, rotation, replay, logout, reset and per-account bookmarks.
- Check pending, rejection, correction, approval and audited decisions. Keep production administrator provisioning operator-controlled.
- Exercise the production frontend and local Mailpit in Edge and Firefox. Review role selection, account forms and mobile layouts with keyboard and axe checks.
- Keep the neighborhood list usable without Maps configuration. Implement provider adapters with quota and spend controls in phases 6 and 7.

## Phase 3 acceptance criteria

- Validate ownership, inventory, time windows, food declarations, private fields and bounded image decoding.
- Verify duplicate retries, competing edits, concurrent handovers and expiry processing in PostgreSQL.
- Exercise publishing, gallery navigation, editing, split pickups, cancellation, full collection, history, statistics and anonymous discovery in both supported browsers.
- Retain the existing dashboard and sample request flows. Keep reservations, institutional requirements and delivery assignments in their planned phases.