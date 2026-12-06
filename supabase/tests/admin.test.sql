begin;
select plan(4);

insert into auth.users (id, email, last_sign_in_at) values
  ('44444444-4444-4444-4444-444444444444', 'user@test.local', now()),
  ('55555555-5555-5555-5555-555555555555', 'admin@test.local', now());
update profiles set role = 'admin' where id = '55555555-5555-5555-5555-555555555555';

set local role authenticated;
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
select throws_ok($$select * from admin_usage()$$, '42501', null, 'normal user cannot read usage');

set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
select is((select count(*) from admin_usage())::int, 1, 'admin gets one row');
select ok((select db_bytes from admin_usage()) > 0, 'db size is positive');
select ok((select monthly_active_users from admin_usage()) >= 2, 'counts recent sign-ins');
reset role;

select * from finish();
rollback;
