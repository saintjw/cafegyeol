-- 카페결 DB 구조 (나중에 Supabase로 옮길 때 사용). src/types/cafe.ts 와 같은 모양.

create table cities (
  id text primary key,            -- 'jeonju'
  province_id text not null,      -- 'jeonbuk'
  name text not null,
  intro text,
  sort int default 0
);

create table cafes (
  id text primary key,
  city_id text not null references cities(id),
  name text not null,
  category text,
  road_address text,
  address text,
  lat double precision,
  lng double precision,
  telephone text,
  website text,
  source text not null default 'naver' check (source in ('naver', 'manual')),
  status text not null default 'unvisited' check (status in ('unvisited', 'verified')),
  tags text[] not null default '{}',
  signature jsonb not null default '[]',   -- [{name, price, note}]
  menu jsonb not null default '[]',        -- [{title, items:[{name, price, note}]}]
  rating_taste numeric(2,1),
  rating_view numeric(2,1),
  rating_interior numeric(2,1),
  rating_mood numeric(2,1),
  comment text,
  hours text,
  parking text,
  verified_at date,
  hidden boolean not null default false,   -- 폐업·제외
  updated_at timestamptz not null default now()
);

create index cafes_city_idx on cafes (city_id) where not hidden;

create table cafe_photos (
  id bigserial primary key,
  cafe_id text not null references cafes(id) on delete cascade,
  path text not null,              -- Storage 경로 (직접 찍은 사진만)
  kind text default 'etc' check (kind in ('exterior', 'interior', 'view', 'menu', 'signature', 'etc')),
  sort int default 0
);

-- 앱은 읽기만, 수정은 관리자만
alter table cities enable row level security;
alter table cafes enable row level security;
alter table cafe_photos enable row level security;
create policy "public read" on cities for select using (true);
create policy "public read" on cafes for select using (not hidden);
create policy "public read" on cafe_photos for select using (true);
