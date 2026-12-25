-- Synthetic data for local development only. Never put real beneficiary data here.
insert into core.organizations (id, name, slug) values
  ('11111111-1111-1111-1111-111111111111', 'Demo Seva Trust', 'demo-seva');

insert into core.users (id, phone, display_name) values
  ('22222222-2222-2222-2222-222222222221', '+910000000001', 'Demo Field Worker'),
  ('22222222-2222-2222-2222-222222222222', '+910000000002', 'Demo Supervisor');

insert into core.memberships (org_id, user_id, role) values
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222221', 'field_worker'),
  ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'supervisor');

insert into core.beneficiaries (id, org_id, display_code, full_name, preferred_language, created_by) values
  ('33333333-3333-3333-3333-333333333331', '11111111-1111-1111-1111-111111111111', 'DS-0001', 'Synthetic Beneficiary One', 'kn', '22222222-2222-2222-2222-222222222221'),
  ('33333333-3333-3333-3333-333333333332', '11111111-1111-1111-1111-111111111111', 'DS-0002', 'Synthetic Beneficiary Two', 'hi', '22222222-2222-2222-2222-222222222221');

insert into core.cases (org_id, beneficiary_id, category, owner_user_id) values
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333331', 'education.scholarship', '22222222-2222-2222-2222-222222222221'),
  ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333332', 'health.followup', '22222222-2222-2222-2222-222222222221');
