create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '먹픽러' check (char_length(nickname) between 1 and 20),
  role text not null default 'user' check (role in ('user', 'admin')),
  age_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create table fridge_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  ingredient_id uuid references ingredients (id),
  custom_name text check (custom_name is null or char_length(custom_name) between 1 and 12),
  name_snapshot text not null,
  added_at timestamptz not null default now(),
  expires_on date,   -- v1.1
  quantity text,     -- v1.1
  check ((ingredient_id is null) <> (custom_name is null)),
  unique (user_id, ingredient_id),
  unique (user_id, custom_name)
);

create table favorites (
  user_id uuid not null references auth.users (id) on delete cascade,
  dish_id uuid not null references dishes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, dish_id)
);

create table weekly_picks (
  user_id uuid not null references auth.users (id) on delete cascade,
  week_start date not null,
  weekday smallint not null check (weekday between 0 and 6),
  dish_id uuid not null references dishes (id) on delete cascade,
  primary key (user_id, week_start, weekday)
);

-- 누가 넣었는지는 저장하지 않는다
create table custom_ingredient_stats (
  name text primary key check (char_length(name) between 1 and 12),
  count int not null default 0
);
