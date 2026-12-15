-- 저녁 메뉴 알림(웹 푸시) 구독. 브라우저가 준 알림 주소와 암호화 키만 저장한다(누구인지는 저장하지 않는다).
-- 사용자는 함수로 적고 지우기만 하고, 읽기는 발송 스크립트(service_role)만 한다.
create table public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) between 20 and 1000),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{40,200}={0,2}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{8,100}={0,2}$'),
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
-- 정책이 없으므로 anon·authenticated 는 표를 직접 읽거나 쓸 수 없다
revoke all on public.push_subscriptions from anon, authenticated;

-- 알림 주소는 주요 브라우저 푸시 서버(크롬·엣지·파이어폭스·사파리)만 받는다(다른 서버로 요청을 보내게 하지 않는다).
create or replace function public.push_endpoint_ok(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(char_length(p_endpoint) between 20 and 1000
    and p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/', false)
$$;

revoke all on function public.push_endpoint_ok(text) from public, anon, authenticated;

-- 알림 켜기. 같은 주소면 키만 바꾼다. 무료 DB 를 지키려고 5만 개까지만 받는다.
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.push_endpoint_ok(p_endpoint) then
    raise exception 'invalid push endpoint' using errcode = '22023';
  end if;
  if not exists (select 1 from public.push_subscriptions s where s.endpoint = p_endpoint)
     and (select count(*) from public.push_subscriptions) >= 50000 then
    raise exception 'push subscriptions full' using errcode = '53400';
  end if;
  insert into public.push_subscriptions as s (endpoint, p256dh, auth) values (p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

revoke all on function public.push_subscribe(text, text, text) from public;
grant execute on function public.push_subscribe(text, text, text) to anon, authenticated;

-- 알림 끄기. 주소를 아는 사람(그 브라우저)만 지울 수 있다.
create or replace function public.push_unsubscribe(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint
$$;

revoke all on function public.push_unsubscribe(text) from public;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;
