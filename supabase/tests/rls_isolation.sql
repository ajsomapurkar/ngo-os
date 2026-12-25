-- Cross-tenant isolation tests. Run after migrations; fails loudly on any leak.
begin;

insert into core.organizations (id, name, slug) values
  ('00000000-0000-0000-0000-00000000000a', 'Test NGO A', 'test-a'),
  ('00000000-0000-0000-0000-00000000000b', 'Test NGO B', 'test-b');
insert into core.users (id, display_name) values
  ('00000000-0000-0000-0000-0000000000a1', 'Worker A'),
  ('00000000-0000-0000-0000-0000000000b1', 'Worker B');
insert into core.beneficiaries (org_id, display_code, full_name, created_by) values
  ('00000000-0000-0000-0000-00000000000a', 'A-001', 'Synthetic Person A', '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000000b', 'B-001', 'Synthetic Person B', '00000000-0000-0000-0000-0000000000b1');

set local role app_api;

-- 1. No tenant context -> no rows
do $$ begin
  if (select count(*) from core.beneficiaries) <> 0 then
    raise exception 'FAIL: rows visible without tenant context';
  end if;
end $$;

-- 2. Tenant A sees only its own rows
select set_config('app.org_id', '00000000-0000-0000-0000-00000000000a', true);
do $$ begin
  if (select count(*) from core.beneficiaries) <> 1
     or exists (select 1 from core.beneficiaries where display_code = 'B-001') then
    raise exception 'FAIL: tenant A can see tenant B data';
  end if;
end $$;

-- 3. Tenant A cannot write into tenant B
do $$ begin
  begin
    insert into core.beneficiaries (org_id, display_code, full_name, created_by)
    values ('00000000-0000-0000-0000-00000000000b', 'B-999', 'Injected', '00000000-0000-0000-0000-0000000000a1');
    raise exception 'FAIL: cross-tenant insert succeeded';
  exception when insufficient_privilege then
    null; -- expected: RLS with-check violation
  end;
end $$;

-- 4. Tenant A cannot update tenant B rows (update silently matches nothing)
update core.beneficiaries set full_name = 'Hacked' where display_code = 'B-001';
select set_config('app.org_id', '00000000-0000-0000-0000-00000000000b', true);
do $$ begin
  if exists (select 1 from core.beneficiaries where full_name = 'Hacked') then
    raise exception 'FAIL: cross-tenant update succeeded';
  end if;
end $$;

-- 5. Audit log is append-only
insert into core.audit_events (org_id, actor_user_id, action, target_type)
values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'test.event', 'test');
do $$ begin
  begin
    update core.audit_events set action = 'tampered';
    raise exception 'FAIL: audit event was modified';
  exception when insufficient_privilege or raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
end $$;

select 'All RLS isolation tests passed' as result;
rollback;
