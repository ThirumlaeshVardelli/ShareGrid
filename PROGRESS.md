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

## Phase 3 complete for local development

Started from 0b611f3. No staged changes. The pre-existing unrelated root file remains untouched.

- Applied Flyway V3 to PostgreSQL. Added donor-only publishing, editing, cancellation, partial and full collection, a versioned activity timeline, automatic expiry and transactional outbox references. Public discovery uses server search, category and pickup filters, and six-item pages. Personal statistics count actual listings and handovers.
- Added category-specific details for food, groceries, clothes, books, furniture and essentials. The surplus workflow uses two steps. The editor shows local previews, supports retaining and removing existing photos, and checks time windows before submission.
- Stored normalized images in PostgreSQL and isolated address and contact fields from discovery. Google Maps directions are available to the owner through an explicit external link. Embedded maps and routing remain deferred.
- Maven package passed all 12 tests against PostgreSQL. Donation tests cover simultaneous identical creation, mismatched idempotency keys, concurrent edits and pickups, status transitions, cross-owner access, role denial, invalid deadlines, expiry, image format spoofing, upload limits, metadata removal, private fields, search and pagination.
- The Next production build and standalone TypeScript check passed. Edge passed 25 of 25 Playwright tests in 30.3 seconds. Firefox passed 25 of 25 in 49.0 seconds. Browser coverage includes two new donation journeys and the previous account, component and accessibility checks. Reviewed screenshot layouts at 375, 768, 1280 and 1440 pixels for donation pages. Shortened the desktop discovery hero after visual review. Phone and desktop market screenshots include dark and light themes. No physical device or manual screen reader certification.
- Confirmed the application and development inbox respond locally. Browser test donations were completed or cancelled. The public list was empty after verification. The original demo requests remain separate.

## Next work and limits

Phase 4 is pending. Donor-recorded handovers are self-reported. No recipient reservation, assignment or delivery tracking has been added. Food suitability is a donor declaration with time validation. A public description or photo can still disclose personal information if the donor puts it there. Production media moderation, malware scanning, rate and storage quotas, retention and outbox delivery remain outstanding. See README.md for local review.