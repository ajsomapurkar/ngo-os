-- NGO OS · team management: admins add staff with a role, change roles, suspend access.
-- Accounts are created by the API with Supabase's admin API (email + password, no emails sent);
-- this function records the profile and membership in the same organization.

alter table core.users add column if not exists email text;
create unique index if not exists users_email_unique on core.users (lower(email)) where email is not null;

create or replace function core.add_member(
  p_org uuid, p_user uuid, p_name text, p_email text, p_role text, p_actor uuid
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_role not in ('field_worker','supervisor','program_manager','org_admin') then
    raise exception 'Unknown role %', p_role;
  end if;

  insert into core.users (id, email, display_name)
  values (p_user, nullif(lower(trim(p_email)), ''), p_name)
  on conflict (id) do update
    set email = coalesce(core.users.email, excluded.email),
        display_name = case when core.users.display_name = 'New member'
                            then excluded.display_name else core.users.display_name end;

  perform set_config('app.org_id', p_org::text, true);
  insert into core.memberships (org_id, user_id, role, status)
  values (p_org, p_user, p_role, 'active')
  on conflict (org_id, user_id) do update set role = excluded.role, status = 'active';

  insert into core.audit_events (org_id, actor_user_id, action, target_type, target_id)
  values (p_org, coalesce(p_actor, p_user), 'member.add', 'user', p_user);
  perform set_config('app.org_id', '', true);
end $$;

revoke execute on function core.add_member(uuid, uuid, text, text, text, uuid) from public;
grant execute on function core.add_member(uuid, uuid, text, text, text, uuid) to app_api;
