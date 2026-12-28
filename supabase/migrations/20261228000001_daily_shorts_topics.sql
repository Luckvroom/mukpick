-- 매일 숏츠에 요일별 주제(월 활용도 TOP 5, 화 ○○ 남았다면, 목 냉장고 유형 퀴즈)가 생겼다.
-- 주제 숏츠는 메뉴 하나가 아니므로 dish_slug 를 비울 수 있게 하고, 주제(kind)와 플랫폼별 글·고정 댓글(extras)을 둔다.
alter table public.daily_shorts alter column dish_slug drop not null;
alter table public.daily_shorts add column kind text not null default 'recipe'
  check (kind in ('recipe', 'topbuy', 'leftover', 'type'));
-- { youtube|naver|instagram: {title, description, hashtags}, pinned: 고정 댓글 글 | null, link?: 메뉴 주소 }
alter table public.daily_shorts add column extras jsonb not null default '{}'
  check (jsonb_typeof(extras) = 'object' and octet_length(extras::text) <= 16000);
