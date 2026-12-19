# ShareGrid architecture

Next.js App Router proxies same-origin /api/v1 requests to a Spring Boot modular monolith. Zod validates responses and TanStack Query manages request state. A demo profile isolates read-only examples.

## Module boundaries

Identity, institutions, donations, requirements, allocation, delivery, campaigns, messaging and reporting own their JPA repositories. Communicate through application services and DTOs. Spring Security validates JWTs. Services enforce role and institution ownership. Rotate refresh credentials, audit decisions, scan private uploads and restrict exact addresses to authorized assignments.

## Planned consistency

Use PostgreSQL migrations for foreign keys, quantity checks, unique actor and idempotency keys, optimistic versions and PostGIS GiST indexes. Interest changes no inventory. Acceptance locks inventory and requirement rows in stable order, checks remaining quantity and expiry and writes allocation and outbox together. Reverse allocations once on cancellation. Test races with Testcontainers. Redis caches public reads only. Relay outbox events to Kafka with deduplication, bounded retry and dead letters.

## Geography decision

PostgreSQL and PostGIS own authorized coordinates, proximity queries and resource matching. Keep provider objects outside domain DTOs. Phase 6 will implement a map renderer with Google Maps JavaScript API and an address search adapter with Places autocomplete and discovery. A Places result is an unverified suggestion. Only an audited ShareGrid review can verify an institution. Require explicit authorization before retaining locations and apply provider storage and attribution rules.

Phase 7 will use a backend travel adapter for Routes API Compute Routes and Compute Route Matrix. Request only necessary fields for authorized pickups and deliveries. Use Google Maps direction links for volunteer navigation. Never implement a routing or navigation engine.

Use separate projects per environment. Restrict NEXT_PUBLIC_GOOGLE_MAPS_KEY to exact website referrers and Maps JavaScript and Places APIs. Restrict GOOGLE_ROUTES_KEY to server egress IPs and Routes API. Keep the latter in server secrets. Set per-API quotas, budget alerts, usage monitoring and a kill switch before enabling billing. Bound matrix sizes, throttle requests, debounce suggestions and cancel stale lookups. On missing config, timeout, denied permissions or quota exhaustion retain the filtered location list and omit unavailable route times and distances.

References include [key restrictions](https://developers.google.com/maps/api-security-best-practices), [cost controls](https://developers.google.com/maps/billing-and-pricing/manage-costs) and [matrix requests](https://developers.google.com/maps/documentation/routes/compute_route_matrix).

## Identity and session boundaries

Phase 2 uses Spring JDBC with parameterized statements for transactional account operations, PostgreSQL conditional updates and Flyway migrations. Later domain modules may use JPA. Spring Security accepts short-lived signed JWT access cookies only with a live database session and a verified account. The database supplies the current role. Refresh JWTs rotate atomically and expire with their session after 14 days. Replay revokes the session. Logout deletes the session, and password reset deletes every session for that account.

HttpOnly cookies use SameSite=Lax and Secure outside local demo. Writes require the X-ShareGrid header, reject cross-site fetches and rely on same-origin browser enforcement. Never enable permissive CORS. Web Locks coordinate refresh across tabs. Passwords use Spring PBKDF2 with per-password salt. Single-use email actions expire after 30 minutes and store only digests. Links use fragments and require deliberate submission.

The account page checks cookies before rendering its shell. The API controls access to all account data. Guests use browser bookmarks and members use database bookmarks. No automatic transfer occurs on shared devices. Institution records begin pending and decisions require an administrator. Email verification and institution verification are independent.

Identity throttles count registration, credential and email requests in PostgreSQL across instances. Ten-minute buckets permit five registrations, fifteen login attempts and four resend or recovery requests per normalized address. Enforce IP and global limits at the ingress as well. SMTP is synchronous in Phase 2. Delivery failure rolls back the pending action and registration. Move delivery to an outbox with retries in the messaging phase.

## Donation aggregate

V3 adds a Spring JDBC donation module with separate public fields, owner-only pickup data and normalized image bytes. Public queries project explicit fields and omit owner IDs. Donor reads and writes use the authenticated UUID. The only directions link is on the private owner page. Opening it sends the destination to Google. No Google API key or geographic inference is involved.

A listing starts ACTIVE, including scheduled listings. Discovery excludes closed pickup windows immediately. Pickup end cannot exceed expiry. Every write checks the current version. An owner can edit, cancel or record an actual collection. Partial collections require explicit opt-in. Distributed quantity never decreases and cannot exceed total. Unit changes stop after the first collection. The final handover marks COMPLETED. CANCELLED, EXPIRED and COMPLETED are terminal.

Each command claims a unique actor and request key with a fingerprint of target, inputs and image bytes. Identical retries return the original ID. Key reuse with different input returns 409. A row lock serializes owner validation and version checks. Failed commands roll back the command key, row, photos and events together. A 30-second job closes up to 500 due rows per batch using SKIP LOCKED.

The event stream records actor, action, version, totals and time. A trigger inserts an outbox reference transactionally. It contains no address or image. Future Kafka consumers can deduplicate by event ID and order by donation version. No Kafka publisher runs yet. Introduce separate reservation and allocation records under the same inventory lock before supporting matching. Available stock must subtract open reservations as well as handovers. Institution interest must not allocate stock. Delivery assignments must check access before retrieving pickup data.

Donors can attach five JPEG or PNG files up to 5 MiB each. The browser converts WebP to JPEG. The server checks detected format against the declared MIME type, limits dimensions and decoded pixels, decodes and re-encodes JPEG without input metadata, and never uses original filenames. Media IDs are random and access is checked on each request. Production hardening still includes abuse moderation, media quotas, malware scanning and retention policy.
