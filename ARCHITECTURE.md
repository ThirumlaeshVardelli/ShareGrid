# ShareGrid architecture

Next.js App Router proxies same-origin /api/v1 requests to a Spring Boot modular monolith. Zod validates responses and TanStack Query manages request state. A demo profile isolates read-only examples.

## Planned modules

Identity, institutions, donations, requirements, allocation, delivery, campaigns, messaging and reporting own their JPA repositories. Communicate through application services and DTOs. Spring Security validates JWTs. Services enforce role and institution ownership. Rotate refresh credentials, audit decisions, scan private uploads and restrict exact addresses to authorized assignments.

## Planned consistency

Use PostgreSQL migrations for foreign keys, quantity checks, unique actor and idempotency keys, optimistic versions and PostGIS GiST indexes. Interest changes no inventory. Acceptance locks inventory and requirement rows in stable order, checks remaining quantity and expiry and writes allocation and outbox together. Reverse allocations once on cancellation. Test races with Testcontainers. Redis caches public reads only. Relay outbox events to Kafka with deduplication, bounded retry and dead letters.
