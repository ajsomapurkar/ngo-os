<<<<<<< HEAD
# NGO OS

Operations and verified impact for NGOs: **Serve → Prove → Fund → Partner.**
Full strategy and plan: https://claude.ai/artifact/JRdqLEPkGDoQt7UTcDvQa7

## What is in this repo (Sprint 0)

| Path | What | Status |
|---|---|---|
| `apps/api` | NestJS modular monolith: health, JWT + membership guard, tenant-scoped DB access, idempotent case create/list | Builds; 7 tests pass |
| `apps/web` | Next.js supervisor/admin portal shell | Builds |
| `apps/mobile` | **Expo (React Native) app**: sign-in, role-based Home, Community, Map, Profile, Settings | Typecheck clean; 56 tests pass; Android bundle builds |
| `apps/field` | Earlier Flutter shell (replaced by `apps/mobile`) | Not maintained |
| `packages/contracts` | OpenAPI v1 contract | — |
| `packages/tokens` | Design tokens (colours, type, spacing) | — |
| `supabase/migrations` | Core schema with row-level security | Applied and tested on Postgres 16 |
| `supabase/tests` | Cross-tenant isolation tests | Pass |
| `docs/` | Build plan and ADRs | — |

## Run it locally

Needs Node 20+, pnpm 9 (`npm i -g pnpm`), Docker or a Supabase project, and Flutter (stable) for the field app.

1. **Database.** Create a Supabase project in the **Mumbai (ap-south-1)** region, or run Postgres 16 locally. In the SQL editor, run `supabase/migrations/0001_core_schema.sql`, then `supabase/seed.sql` (synthetic data only).
2. **API login role.** The API must never use the `postgres` user, because it would bypass RLS. Run:
   ```sql
   create role app_api_login login password 'choose-a-strong-one' in role app_api;
   ```
3. **Environment.** Copy `.env.example` to `apps/api/.env` and fill in `DATABASE_URL` (as `app_api_login`) and `SUPABASE_JWT_SECRET` (Supabase → Settings → API → JWT secret).
4. **Install and run.**
   ```bash
   pnpm install
   pnpm --filter @ngo-os/api dev     # http://localhost:4000/health
   pnpm --filter @ngo-os/web dev     # http://localhost:3000
   ```
5. **Field app.**
   ```bash
   cd apps/field
   flutter create . --platforms=android   # generates the android/ folder once
   flutter run
   ```

## Tests

```bash
pnpm test                                        # unit tests
TEST_DATABASE_URL=postgresql://app_api_login:...@host:5432/postgres pnpm --filter @ngo-os/api test   # + integration
psql "$ADMIN_URL" -f supabase/tests/rls_isolation.sql   # cross-tenant checks
```

## Try the API

Every `/v1` call needs `Authorization: Bearer <Supabase access token>` and `X-Org-Id: <workspace id>`.
Creating a case also needs an `Idempotency-Key` header; retrying with the same key returns the original case.

```bash
curl -X POST localhost:4000/v1/cases \
  -H "Authorization: Bearer $TOKEN" \
  -H "X-Org-Id: 11111111-1111-1111-1111-111111111111" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H "Content-Type: application/json" \
  -d '{"beneficiaryId":"33333333-3333-3333-3333-333333333331","category":"education.scholarship"}'
```

## Rules that never bend

- Real beneficiary data never goes into dev or staging. Seed and test data are synthetic.
- No personal data in logs, metrics or queue payloads.
- Every tenant table has `org_id` and RLS. Every new endpoint gets a cross-tenant test.
- Case, audit and outbox writes commit in one transaction.
- Network/community code never reads `core.*` tables, only the Impact aggregates.
=======
# ngo-os
>>>>>>> ngo-os/main
