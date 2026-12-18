-- 저녁 알림 기능을 없앤다: 알림 주소 표와 등록·해지 함수를 지운다(지울 때 운영 DB 에 등록된 주소는 0개였다).
drop function if exists public.push_subscribe(text, text, text);
drop function if exists public.push_unsubscribe(text);
drop function if exists public.push_endpoint_ok(text);
drop table if exists public.push_subscriptions;
