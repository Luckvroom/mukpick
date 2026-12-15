begin;
select plan(14);

select ok(has_function_privilege('anon', 'public.push_subscribe(text,text,text)', 'execute'), 'anon can subscribe');
select ok(has_function_privilege('anon', 'public.push_unsubscribe(text)', 'execute'), 'anon can unsubscribe');
select ok(not has_function_privilege('anon', 'public.push_endpoint_ok(text)', 'execute'), 'anon cannot call the endpoint check directly');
select ok(not has_table_privilege('anon', 'public.push_subscriptions', 'select'), 'anon cannot read subscriptions');
select ok(not has_table_privilege('authenticated', 'public.push_subscriptions', 'select'), 'signed-in users cannot read subscriptions');

set local role anon;
select lives_ok($$select push_subscribe('https://fcm.googleapis.com/fcm/send/abc123def456', repeat('B', 87), 'authsecret12345678')$$, 'chrome endpoint accepted');
select lives_ok($$select push_subscribe('https://fcm.googleapis.com/fcm/send/abc123def456', repeat('C', 87), 'authsecret12345678')$$, 'same endpoint again updates the keys');
select lives_ok($$select push_subscribe('https://web.push.apple.com/QWERTYuiop1234567890', repeat('D', 87), 'authsecret12345678')$$, 'safari endpoint accepted');
select throws_ok($$select push_subscribe('https://evil.example.com/push/abc123def456', repeat('B', 87), 'authsecret12345678')$$, '22023', null, 'other servers are refused');
select throws_ok($$select push_subscribe('http://fcm.googleapis.com/fcm/send/abc123def456', repeat('B', 87), 'authsecret12345678')$$, '22023', null, 'plain http is refused');
select throws_ok($$select push_subscribe('https://fcm.googleapis.com/fcm/send/zzz999', 'not base64!', 'authsecret12345678')$$, '23514', null, 'broken key is refused');
select throws_ok($$select * from push_subscriptions$$, '42501', null, 'anon cannot read the table directly');
select push_unsubscribe('https://web.push.apple.com/QWERTYuiop1234567890');
reset role;

select is((select p256dh from push_subscriptions where endpoint = 'https://fcm.googleapis.com/fcm/send/abc123def456'), repeat('C', 87), 'keys were replaced, not duplicated');
select is((select count(*) from push_subscriptions)::int, 1, 'unsubscribe removed only that endpoint');

select * from finish();
rollback;
