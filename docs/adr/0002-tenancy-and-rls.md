# ADR-0002: Shared database, tenant key on every row, RLS as defense in depth

- Status: Accepted
- Date: 2026-11-25

## Decision
- Every tenant-owned table has a non-null `org_id`. Child tables use composite foreign keys
  `(org_id, parent_id)` so a row can never point at another organization's parent.
- The API resolves the user's membership server-side from the verified token and the requested
  `X-Org-Id`. It then sets `app.org_id` with `set_config(..., true)` inside each transaction, so the
  setting cannot leak across pooled connections.
- RLS (enabled and forced) limits every query to `core.current_org()`.
- The API connects as a login role that inherits `app_api` (NOBYPASSRLS), never as `postgres`.
- Role and case-assignment checks stay in the API. RLS is the second layer, not the only one.

## Verification
`supabase/tests/rls_isolation.sql` and `apps/api/test/cases.integration.spec.ts` run in CI and cover:
no rows without context, no cross-tenant reads, inserts or updates, and an append-only audit log.

## Later
A dedicated database for large or high-assurance NGOs, only when a real customer needs it.
