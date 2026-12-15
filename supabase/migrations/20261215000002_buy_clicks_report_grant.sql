-- 관리자 클릭 보고서는 로그인한 사람만 부를 수 있게: Supabase 는 새 함수를 anon 에도 기본으로 열어 두므로 따로 거둔다.
-- (anon 이 불러도 표 권한이 없어 읽지 못했지만, 부를 수 있는 것 자체를 막는다)
revoke execute on function public.admin_buy_clicks(int) from anon;
