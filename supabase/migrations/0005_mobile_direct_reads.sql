-- Read endpoints the mobile app can call straight from Supabase, so an installed APK works on
-- any network without a self-hosted API. They return the same JSON shapes as the API's
-- /v1/me/activate, /v1/me and /v1/cases, and apply the same rules:
--   * identity comes only from the verified Supabase JWT (auth.uid(), auth.jwt()), never arguments
--   * invites are matched on the token's verified email/phone (as the API does)
--   * a caller sees an organization only through an active membership
--   * field workers see only their own cases; supervisors and above see the whole organization
-- Writes (case creation with idempotency, audit and outbox) stay in the API.

create or replace function public.mobile_activate()
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_accepted int;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  v_accepted := core.activate_user(
    v_uid,
    nullif(auth.jwt() ->> 'phone', ''),
    nullif(auth.jwt() ->> 'email', '')
  );
  return jsonb_build_object(
    'userId', v_uid,
    'acceptedInvites', coalesce(v_accepted, 0),
    'workspaces', coalesce((select jsonb_agg(to_jsonb(m)) from core.my_memberships(v_uid) m), '[]'::jsonb)
  );
end $$;

create or replace function public.mobile_me()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'userId', v_uid,
    'workspaces', coalesce((select jsonb_agg(to_jsonb(m)) from core.my_memberships(v_uid) m), '[]'::jsonb)
  );
end $$;

create or replace function public.mobile_cases(p_org uuid, p_status text default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  if p_status is not null and p_status not in ('open', 'in_progress', 'closed') then
    raise exception 'Unknown status' using errcode = '22023';
  end if;

  select m.role into v_role
  from core.memberships m
  where m.user_id = v_uid and m.org_id = p_org and m.status = 'active';
  if v_role is null then
    raise exception 'No access to this workspace' using errcode = '42501';
  end if;

  -- Same tenant context the API sets, so the tables' RLS policies apply here too.
  perform set_config('app.org_id', p_org::text, true);

  return jsonb_build_object('cases', coalesce((
    select jsonb_agg(to_jsonb(c) order by c.created_at desc)
    from (
      select id, beneficiary_id, category, status, owner_user_id, version, created_at
      from core.cases
      where org_id = p_org
        and (v_role in ('supervisor', 'program_manager', 'org_admin') or owner_user_id = v_uid)
        and (p_status is null or status = p_status)
      order by created_at desc
      limit 100
    ) c
  ), '[]'::jsonb));
end $$;

revoke all on function public.mobile_activate(), public.mobile_me(), public.mobile_cases(uuid, text) from public, anon;
grant execute on function public.mobile_activate(), public.mobile_me(), public.mobile_cases(uuid, text) to authenticated;
