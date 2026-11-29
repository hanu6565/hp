-- =====================================================================
-- gmhp stores (지점) migration -- DRAFT / NOT APPLIED
--   - 어떤 Supabase 프로젝트에도 실행/접속/검증하지 않았습니다.
--   - 적용 전 docs/STORES.md 체크리스트를 따르고, 기존 202611250001_initial.sql 이 먼저 적용되어 있어야 합니다.
-- 정책: 쓰기 = JWT app_metadata.role in ('staff','admin') 만 / 읽기 = anon 은 published 지점만.
--   user_metadata 는 사용자가 수정 가능하므로 절대 사용하지 않음.
-- =====================================================================

create or replace function public.is_staff_or_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') in ('staff', 'admin'), false);
$$;
revoke all on function public.is_staff_or_admin() from public, anon;
grant execute on function public.is_staff_or_admin() to authenticated;

create table public.stores (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  address     text not null check (char_length(btrim(address)) between 1 and 200),
  phone       text not null default '' check (phone = '' or (phone ~ '^[0-9+()\s-]+$' and char_length(phone) <= 30)),
  hours       text not null default '' check (char_length(hours) <= 200),
  note        text not null default '' check (char_length(note) <= 500),
  published   boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
  -- 지도 URL/iframe 컬럼은 의도적으로 없음: 앱이 name+address 로 query 기반 URL 을 생성.
);

create index stores_published_sort_idx on public.stores (published, sort_order);

create trigger stores_set_updated_at
  before update on public.stores
  for each row execute function app_private.set_updated_at();

alter table public.stores enable row level security;

-- anon/authenticated 공개 읽기: published 만
create policy stores_public_read on public.stores
  for select to anon, authenticated
  using (published = true);

-- staff/admin: 전체 읽기 및 쓰기
create policy stores_staff_read on public.stores
  for select to authenticated
  using ((select public.is_staff_or_admin()));
create policy stores_staff_insert on public.stores
  for insert to authenticated
  with check ((select public.is_staff_or_admin()));
create policy stores_staff_update on public.stores
  for update to authenticated
  using ((select public.is_staff_or_admin()))
  with check ((select public.is_staff_or_admin()));
create policy stores_staff_delete on public.stores
  for delete to authenticated
  using ((select public.is_staff_or_admin()));

revoke all on public.stores from anon, authenticated;
grant select on public.stores to anon;
grant select, insert, update, delete on public.stores to authenticated;

-- 초기 주소만 시드(전화/영업시간은 출처 충돌로 공란). 적용 시 주석 해제 검토.
-- insert into public.stores (name, address, published, sort_order) values
--   ('종로점',   '대구광역시 중구 중앙대로81길 43 1층', true, 1),
--   ('신월성점', '대구광역시 달서구 조암로 67',          true, 2),
--   ('범어점',   '대구광역시 수성구 범어천로 47',        true, 3);
