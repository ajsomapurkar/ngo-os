-- NGO OS · core operations schema (Phase 1 foundation)
-- Every tenant-owned row carries org_id. Row-level security is defense in depth;
-- the API still checks role and case assignment on every request.
-- The core schema is deliberately NOT exposed through Supabase's public REST API.

create schema if not exists core;

-- Role the API runs as. It can never bypass RLS.
-- Create a separate LOGIN role per environment and grant this one to it (see README).
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'app_api') then
    create role app_api nologin nobypassrls;
  end if;
end $$;

-- Tenant context, set per transaction by the API: set_config('app.org_id', <uuid>, true)
create or replace function core.current_org() returns uuid
language sql stable as $$
  select nullif(current_setting('app.org_id', true), '')::uuid
$$;

-- ---------- Organizations and identity ----------
create table core.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  created_at  timestamptz not null default now()
);

create table core.users (
  id            uuid primary key,              -- same id as the identity provider's user
  phone         text unique,
  display_name  text not null,
  created_at    timestamptz not null default now()
);

create table core.memberships (
  org_id      uuid not null references core.organizations(id),
  user_id     uuid not null references core.users(id),
  role        text not null check (role in ('field_worker','supervisor','program_manager','org_admin')),
  status      text not null default 'active' check (status in ('active','suspended','removed')),
  created_at  timestamptz not null default now(),
  primary key (org_id, user_id)
);

-- Lets the API resolve a user's role before tenant context exists, without broad read access.
create or replace function core.membership_role(p_user uuid, p_org uuid) returns text
language sql stable security definer set search_path = core as $$
  select role from core.memberships
  where user_id = p_user and org_id = p_org and status = 'active'
$$;

-- ---------- Beneficiaries and cases ----------
create table core.beneficiaries (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references core.organizations(id),
  display_code        text not null,           -- short code staff use instead of names on lists
  full_name           text not null,
  phone               text,
  preferred_language  text not null default 'kn',
  version             int  not null default 1,
  created_by          uuid not null references core.users(id),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (org_id, id),
  unique (org_id, display_code)
);

create table core.cases (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null,
  beneficiary_id  uuid not null,
  category        text not null,               -- from the NGO's sector pack
  status          text not null default 'open' check (status in ('open','in_progress','closed')),
  owner_user_id   uuid not null references core.users(id),
  closed_reason   text,
  version         int  not null default 1,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (org_id, id),
  -- composite FK: a case can only point at a beneficiary in the SAME organization
  foreign key (org_id, beneficiary_id) references core.beneficiaries(org_id, id)
);

create table core.visits (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null,
  case_id             uuid not null,
  visited_at          timestamptz not null,
  outcome             text not null,
  notes               text,
  client_mutation_id  uuid not null,           -- offline sync idempotency
  created_by          uuid not null references core.users(id),
  created_at          timestamptz not null default now(),
  foreign key (org_id, case_id) references core.cases(org_id, id),
  unique (org_id, client_mutation_id)
);

create table core.follow_up_tasks (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null,
  case_id      uuid not null,
  assignee_id  uuid not null references core.users(id),
  reason       text not null,
  due_at       timestamptz not null,
  status       text not null default 'open' check (status in ('open','done','cancelled')),
  created_at   timestamptz not null default now(),
  foreign key (org_id, case_id) references core.cases(org_id, id)
);

-- ---------- Reliability: audit, outbox, idempotency ----------
create table core.audit_events (
  id             bigint generated always as identity primary key,
  org_id         uuid not null references core.organizations(id),
  actor_user_id  uuid not null,
  action         text not null,                -- e.g. case.create, case.export
  target_type    text not null,
  target_id      uuid,
  request_id     text,
  created_at     timestamptz not null default now()
);

create or replace function core.block_audit_change() returns trigger
language plpgsql as $$
begin
  raise exception 'audit_events is append-only';
end $$;

create trigger audit_append_only
  before update or delete on core.audit_events
  for each row execute function core.block_audit_change();

create table core.outbox_events (
  id            bigint generated always as identity primary key,
  org_id        uuid not null references core.organizations(id),
  event_type    text not null,                 -- e.g. case.created
  aggregate_id  uuid not null,
  payload       jsonb not null default '{}',   -- opaque ids only, never personal data
  attempts      int  not null default 0,
  created_at    timestamptz not null default now(),
  processed_at  timestamptz
);
create index outbox_unprocessed on core.outbox_events (created_at) where processed_at is null;

create table core.idempotency_records (
  org_id        uuid not null references core.organizations(id),
  key           text not null,
  request_hash  text not null,
  response      jsonb not null,
  created_at    timestamptz not null default now(),
  primary key (org_id, key)
);

-- ---------- Indexes for common queries ----------
create index cases_owner_status on core.cases (org_id, owner_user_id, status);
create index visits_case on core.visits (org_id, case_id, visited_at desc);
create index tasks_assignee_due on core.follow_up_tasks (org_id, assignee_id, status, due_at);
create index audit_org_time on core.audit_events (org_id, created_at desc);

-- ---------- Row-level security ----------
do $$
declare t text;
begin
  foreach t in array array['beneficiaries','cases','visits','follow_up_tasks',
                           'audit_events','outbox_events','idempotency_records']
  loop
    execute format('alter table core.%I enable row level security', t);
    execute format('alter table core.%I force row level security', t);
    execute format(
      'create policy tenant_isolation on core.%I using (org_id = core.current_org()) with check (org_id = core.current_org())', t);
  end loop;
end $$;

alter table core.memberships enable row level security;
alter table core.memberships force row level security;
create policy tenant_isolation on core.memberships
  using (org_id = core.current_org()) with check (org_id = core.current_org());

-- ---------- Grants (least privilege, no deletes) ----------
grant usage on schema core to app_api;
grant select on core.organizations, core.users to app_api;
grant select, insert, update on core.memberships, core.beneficiaries, core.cases,
  core.visits, core.follow_up_tasks, core.outbox_events, core.idempotency_records to app_api;
grant select, insert on core.audit_events to app_api;
grant execute on function core.current_org(), core.membership_role(uuid, uuid) to app_api;
