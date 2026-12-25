-- NGO OS · staff invites and first-login activation
-- An org admin invites staff by phone or email. When that person signs in with a verified
-- phone/email (Supabase Auth OTP), the API calls core.activate_user() with the claims from
-- the VERIFIED token, which creates their profile and memberships. Nobody can join an
-- organization without an invite.

create or replace function core.normalize_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '')
$$;

create table core.staff_invites (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references core.organizations(id),
  phone             text,
  email             text,
  role              text not null check (role in ('field_worker','supervisor','program_manager','org_admin')),
  display_name      text not null,
  status            text not null default 'pending' check (status in ('pending','accepted','revoked')),
  expires_at        timestamptz not null default now() + interval '14 days',
  accepted_user_id  uuid references core.users(id),
  accepted_at       timestamptz,
  created_at        timestamptz not null default now(),
  check (phone is not null or email is not null)
);
create unique index staff_invites_pending_phone on core.staff_invites (org_id, core.normalize_phone(phone))
  where status = 'pending' and phone is not null;
create unique index staff_invites_pending_email on core.staff_invites (org_id, lower(email))
  where status = 'pending' and email is not null;

alter table core.staff_invites enable row level security;
alter table core.staff_invites force row level security;
create policy tenant_isolation on core.staff_invites
  using (org_id = core.current_org()) with check (org_id = core.current_org());

grant select, insert, update on core.staff_invites to app_api;

-- Called once per sign-in with claims from a verified token. Idempotent.
create or replace function core.activate_user(p_user uuid, p_phone text, p_email text)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := core.normalize_phone(p_phone);
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_name  text;
  v_count int := 0;
  r record;
begin
  if v_phone is null and v_email is null then
    return 0;
  end if;

  select i.display_name into v_name
  from core.staff_invites i
  where i.status = 'pending' and i.expires_at > now()
    and ((v_phone is not null and core.normalize_phone(i.phone) = v_phone)
      or (v_email is not null and lower(i.email) = v_email))
  order by i.created_at
  limit 1;

  insert into core.users (id, phone, display_name)
  values (p_user, case when v_phone is not null then '+' || v_phone end, coalesce(v_name, 'New member'))
  on conflict do nothing;

  if not exists (select 1 from core.users u where u.id = p_user) then
    raise exception 'This phone number is already linked to another account';
  end if;

  for r in
    select i.id, i.org_id, i.role
    from core.staff_invites i
    where i.status = 'pending' and i.expires_at > now()
      and ((v_phone is not null and core.normalize_phone(i.phone) = v_phone)
        or (v_email is not null and lower(i.email) = v_email))
    for update
  loop
    perform set_config('app.org_id', r.org_id::text, true);
    insert into core.memberships (org_id, user_id, role)
    values (r.org_id, p_user, r.role)
    on conflict (org_id, user_id) do nothing;
    update core.staff_invites
      set status = 'accepted', accepted_user_id = p_user, accepted_at = now()
      where id = r.id;
    insert into core.audit_events (org_id, actor_user_id, action, target_type, target_id)
    values (r.org_id, p_user, 'member.activate', 'staff_invite', r.id);
    v_count := v_count + 1;
  end loop;

  perform set_config('app.org_id', '', true);
  return v_count;
end $$;

-- Workspaces a signed-in user can open (for the workspace picker).
create or replace function core.my_memberships(p_user uuid)
returns table (org_id uuid, org_name text, role text)
language sql stable security definer set search_path = '' as $$
  select m.org_id, o.name, m.role
  from core.memberships m
  join core.organizations o on o.id = m.org_id
  where m.user_id = p_user and m.status = 'active'
  order by o.name
$$;

-- Security-definer functions: only the API role may call them.
revoke execute on function core.activate_user(uuid, text, text) from public;
revoke execute on function core.my_memberships(uuid) from public;
revoke execute on function core.membership_role(uuid, uuid) from public;
grant execute on function core.activate_user(uuid, text, text), core.my_memberships(uuid),
  core.membership_role(uuid, uuid), core.normalize_phone(text) to app_api;
