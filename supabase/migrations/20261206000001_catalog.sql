-- 카탈로그: 모두 읽기, 관리자만 쓰기 (권한은 ..._rls.sql)
create table ingredient_groups (
  id text primary key,
  name text not null,
  sort int not null default 0
);

create table categories (
  id text primary key check (id in ('western', 'japanese', 'korean', 'diet', 'snack')),
  name text not null,
  sort int not null default 0
);

create table ingredients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  group_id text not null references ingredient_groups (id),
  shape text not null,
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  kcal_per_100g numeric check (kcal_per_100g >= 0),
  nutrition_source text not null default 'prototype-estimate',
  is_staple boolean not null default false,
  is_active boolean not null default true,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);

create table ingredient_aliases (
  alias text primary key,
  ingredient_id uuid not null references ingredients (id) on delete cascade
);

create table dishes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  category_id text not null references categories (id),
  kcal_per_serving int not null check (kcal_per_serving >= 0),
  kcal_note text,
  steps jsonb check (steps is null or jsonb_typeof(steps) = 'array'),
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- 재료 삭제는 막고(사용 중이면) 비활성화로 운영한다
create table dish_ingredients (
  dish_id uuid not null references dishes (id) on delete cascade,
  ingredient_id uuid not null references ingredients (id),
  is_key boolean not null default true,
  primary key (dish_id, ingredient_id)
);
create index dish_ingredients_ingredient_id_idx on dish_ingredients (ingredient_id);

-- v1 화면은 검색 링크만 만든다. 직접 넣는 링크(custom)는 v1.1
create table dish_links (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references dishes (id) on delete cascade,
  provider text not null check (provider in ('10000recipe', 'youtube', 'naver', 'custom')),
  url text,
  sort int not null default 0
);

create table day_themes (
  weekday smallint primary key check (weekday between 0 and 6),
  name text not null,
  theme text not null,
  category_ids text[] not null,
  max_kcal int
);

create table catalog_meta (
  id int primary key default 1 check (id = 1),
  version int not null default 1
);
insert into catalog_meta (id, version) values (1, 1);

create function bump_catalog_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.catalog_meta set version = version + 1 where id = 1;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['ingredient_groups', 'categories', 'ingredients', 'ingredient_aliases',
                           'dishes', 'dish_ingredients', 'dish_links', 'day_themes'] loop
    execute format('create trigger %I after insert or update or delete on %I
                    for each statement execute function bump_catalog_version()', t || '_bump_version', t);
  end loop;
end $$;
