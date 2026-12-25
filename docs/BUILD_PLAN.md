# Build plan

Two-week sprints from Monday 7 December 2026. The live tracker with status dropdowns is in the plan doc:
https://claude.ai/artifact/JRdqLEPkGDoQt7UTcDvQa7

## Phase 0 · Discover (Dec 2026 – Feb 2027)
- [x] S0 · Monorepo, CI, core schema + RLS, API/web/field skeletons *(started 25 Nov 2026)*
- [ ] S0 · Create dev + staging Supabase projects (Mumbai); connect CI secrets
- [ ] S0 · Pilot NGO outreach
- [ ] S1 · Discovery workshop, data inventory, first sector pack, Impact metric definitions
- [ ] S2 · Design tokens final; prototypes of 5 mobile tabs + web overview; test with 5 field staff
- [ ] S3 · Data model v1 review; ADRs 003–015 drafted
- [ ] S4 · OTP login + admin MFA wired to the API guard; cross-tenant test harness for every endpoint
- [ ] S5 · Flutter encrypted local store; **Gate 0**

## Phase 1 · Serve (Mar – Jun 2027)
- [ ] S6 · Intake + sector pack config engine v1
- [ ] S7 · Visits, follow-up tasks, offline queue + sync v1
- [ ] S8 · Triage rules + supervisor queue
- [ ] S9 · Consent, notices, retention jobs, privacy requests
- [ ] S10 · Impact Ledger v1 (rollups + small-number suppression)
- [ ] S11 · Security review, load test, restore test, monitoring, Kannada
- [ ] S12 · Training on synthetic data; pilot go-live
- [ ] S13 · Pilot support; **Gate 1**

## Phase 2 · Prove (Jul – Sep 2027)
- [ ] Funder reports, SMS adapter (DLT), voice capture, conflict review queue, second NGO + pack; **Gate 2**

## Phase 3 · Network (Oct – Dec 2027)
- [ ] Org-only feed, NGO verification, profiles + Impact badges, opportunity matcher, referrals; **Gate 3**

## Definition of done
Server-side validation + permission checks with cross-tenant tests · audit events · idempotent writes ·
no personal data in logs · localized strings, 48 px targets, low-data mode · behind a feature flag ·
contract + ADR updated · reviewed by a second engineer.
