-- Pin search_path on helper functions (Supabase security advisor: function_search_path_mutable).
alter function core.current_org() set search_path = '';
alter function core.block_audit_change() set search_path = '';

-- Lets the admin (postgres) user switch to app_api, which the RLS test script needs.
grant app_api to postgres;
