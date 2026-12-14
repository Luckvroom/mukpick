-- 보안 점검(2026-12-14): 트리거에서만 쓰는 함수의 실행 권한을 API 역할에서 거둔다.
-- 트리거 함수는 PostgREST 로 직접 부를 수 없어 위험은 없었지만, 쓰지 않는 권한은 남기지 않는다.
-- 트리거는 함수 실행 권한 없이도 그대로 동작한다(권한은 트리거를 만들 때만 본다).
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.bump_catalog_version() from public, anon, authenticated;
