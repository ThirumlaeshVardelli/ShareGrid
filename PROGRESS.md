# Progress

## Phase 0 complete

Workspace empty including hidden files. No Git metadata, application, manifests or tests. Node 22.16, npm 10.9, Java 24 and Docker CLI available. No global Maven. Documented architecture, roadmap and review process.

## Phase 1 complete

Initialized Git. Added DESIGN.md, Next.js, TypeScript, Tailwind, shadcn-compatible Button, Radix dialog, local fonts and photography, header, themes, Framer Motion cards and a GSAP photo gallery. Search, details, browser bookmarks, loading, retry and empty states use a Spring Boot demo catalog via Next and TanStack Query. Spring Security restricts access to GET on the demo path. No database, production data, authentication or writes yet.

## Initial verification

- Maven package and one MockMvc test passed. Next production build and TypeScript passed.
- Four Edge Playwright tests passed against the production build and running API. Checked search, empty results, bookmarks after reload, keyboard dialog focus, theme, gallery, mobile navigation and recovery from an intercepted 503.
- Reviewed screenshot layouts at 375, 768 and 1440 pixels across themes. Kept the test server independent after slow Windows teardown. Repeat run completed in 14 seconds.

## Foundation review

- Reused the existing public page, buttons, Radix dialog and request cards. Added shared theme and layout tokens, validated fields, local image selection and removal, search, category and neighborhood controls, badges, result states, toasts, confirmation and pagination.
- Composed filters over the demo response. Clear saved requires confirmation. The three fictional requests fit on one page. A test-only expanded response checks page navigation.
- Defined six ordered role menus and responsive reading, wide and field layouts. They require destinations from the host. Component tests run through an intercepted browser fixture without adding routes to the deployed app.
- Reviewed light and dark screenshots across phone, tablet, laptop and large desktop sizes. Changed mobile categories to two columns and corrected accessible bookmark naming after axe flagged a mismatch. Verified focus trapping, Escape, focus restoration, form error descriptions and mobile menu keyboard order.
- Production build, TypeScript, Maven (one MockMvc test) and 17 Edge browser tests passed. Discovery widths were 320, 375, 768, 1280, 1440 and 1920px. The browser suite includes seven axe scans per run.

- Firefox rerun passed all 17 tests including axe checks. Automated checks cover accessible names and keyboard paths. Physical devices and manual screen reader testing remain release checks.

## Phase 2 complete for local development · 19 December 2026

- Started Docker Compose PostgreSQL 16 with PostGIS 3.5 and Mailpit. Confirmed both Flyway migrations succeeded in the database. The database volume and ignored .env persist between runs.
- Added Spring Security session validation, signed access and rotating refresh cookies, replay revocation, PBKDF2 hashing, per-address throttles, one-time verification and recovery emails, profile editing, account bookmarks and logout. Guests keep separate browser bookmarks.
- Added five self-service roles, operator-controlled administrator access, six role configurations on the protected account page, and institution reference review with rejection, correction, approval and audit records. Membership does not imply institutional verification.
- Removed the unused MapLibre dependency. Documented Google Maps Platform adapters and deployment controls for phases 6 and 7. Neighborhood search and filtering work without provider credentials.
- Maven package passed six tests on PostgreSQL, including isolated identity migrations, blocked escalation, failed login, expiration, replay, logout, reset, account isolation, review, expired links, throttling and SMTP rollback. A temporary Mailpit failure during development led to a rollback and retry regression test. Restarted the API from the packaged JAR.
- Production Next build and strict TypeScript passed. Edge and Firefox each passed 23 Playwright tests with axe scans. Real local delivery through Mailpit covered verification and password reset. Browser checks included protected account redirects, profile edits, saved requests after reload, logout and the pending manager review boundary. The full administrator decision flow was exercised at the API layer.
- Reviewed login, role choice and registration at 375, 768, 1280 and 1920px, plus account screenshots at 375 and 1280px. Automated keyboard and accessibility checks do not replace manual assistive technology or physical device testing.

## Next work and limits

Phase 3 begins donation management. The public catalog remains three labeled examples. Current role views expose account, discovery and review features only. Private document uploads belong to Phase 4. Browser tests leave labeled test submissions and test accounts in the local demo database. Do not approve test submissions. Production SMTP, HTTPS and ingress configuration, managed secrets, Google credentials and cloud quota settings have not been exercised. See README.md and ARCHITECTURE.md.