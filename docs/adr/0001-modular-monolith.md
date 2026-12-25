# ADR-0001: Modular monolith with separate worker process

- Status: Accepted
- Date: 2026-11-25

## Context
Small team, one pilot NGO first, and a path to roughly 500,000 users. Estimated peak load is
1,000–2,000 writes a second, which one well-tuned Postgres primary handles.

## Decision
One NestJS codebase with strict domain modules (operations, impact, network, platform). It is deployed
as a stateless API container and a separate worker container from the same release. PostgreSQL is the
source of truth. Background work uses a transactional outbox and a Postgres-backed queue (pg-boss),
moving to a managed queue only when volume requires it.

## Consequences
- Simple to build, test and deploy; API copies scale horizontally.
- Modules must not read each other's tables. Cross-module calls go through services.
- A module is extracted into its own service only when there is a measured bottleneck and a named owner.
- No Kubernetes, Kafka or microservices until then.
