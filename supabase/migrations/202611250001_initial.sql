-- =====================================================================
-- gmhp initial schema (Supabase / PostgreSQL 15+)
--
-- STATUS: NOT APPLIED. 이 migration은 향후 적용용 초안입니다.
--   - 아직 어떤 Supabase 프로젝트에도 실행/접속/검증하지 않았습니다.
--   - 적용 전 docs/SUPABASE.md 의 단계별 체크리스트를 따르세요.
--   - 개인정보 보관기간/동의 정책은 미확정입니다. 확정 후 보완하세요.
--
-- 보안 원칙
--   - 모든 테이블 RLS 활성화.
--   - 관리자 판정: auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'
--     (user_metadata 는 사용자가 직접 수정 가능하므로 절대 사용하지 않음)
--   - app_metadata.role 은 서버 신뢰 경로(service_role, 대시보드)에서만 설정.
--   - 고객/거래/포인트/리포트: 관리자만.
--   - CMS: 발행본(published)만 공개 읽기, 초안은 관리자만.
--   - 팝업: enabled + 기간 내만 공개 읽기, 전체는 관리자만.
--   - analytics_events: anon/authenticated 직접 INSERT 없음.
--     별도 rate-limited Edge Function(service_role, 서버측)만 기록.
--   - View 는 모두 security_invoker = true (RLS 우회 금지).
--   - SECURITY DEFINER 는 auth.users 가입 트리거 1개만, search_path 고정 +
--     EXECUTE revoke.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. 내부 스키마 (PostgREST API 에 노출하지 않음)
-- ---------------------------------------------------------------------
create schema if not exists app_private;
revoke all on schema app_private from public;
revoke all on schema app_private from anon, authenticated;


-- ---------------------------------------------------------------------
-- 1. Helper functions
-- ---------------------------------------------------------------------

-- 관리자 판정. SECURITY INVOKER (호출자 자신의 JWT claim 만 읽음).
create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

comment on function public.is_admin() is
  'True only when JWT app_metadata.role = admin. Never reads user_metadata.';

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- updated_at 자동 갱신 트리거 함수
create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function app_private.set_updated_at() from public, anon, authenticated;


-- ---------------------------------------------------------------------
-- 2. profiles  (auth.users 1:1, 역할 컬럼 없음)
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 50),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is
  'One row per auth user (id = auth.uid()). No role column: role lives only in app_metadata.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function app_private.set_updated_at();

-- 가입 시 profile 자동 생성. 유일한 SECURITY DEFINER.
--   - search_path 고정, 모든 객체 schema-qualified
--   - user_metadata 를 읽지 않음 (display_name 은 사용자가 이후 직접 설정)
--   - EXECUTE 권한 revoke (트리거로만 실행)
create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function app_private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();


-- ---------------------------------------------------------------------
-- 3. customers  (CRM / PII, 관리자 전용)
-- ---------------------------------------------------------------------
create table public.customers (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(btrim(name)) between 1 and 100),
  gender               text not null default 'unspecified'
                         check (gender in ('female', 'male', 'unspecified')),
  birth_year           smallint check (birth_year is null or birth_year between 1900 and 2100),
  grade                text not null default '일반'
                         check (grade in ('일반', '실버', '골드', 'VIP')),
  joined_at            timestamptz not null default now(),
  notes                text check (notes is null or char_length(notes) <= 2000),
  marketing_consent    boolean not null default false,
  -- 동의 시점 기록(증빙용). 동의 정책 확정 시 보완.
  marketing_consent_at timestamptz,
  archived             boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint customers_consent_at_requires_consent
    check (marketing_consent or marketing_consent_at is null)
);

comment on table public.customers is
  'CRM personal data. Admin only. Retention/consent policy NOT finalized.';

create index customers_archived_name_idx on public.customers (archived, name);
create index customers_joined_at_idx    on public.customers (joined_at);

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function app_private.set_updated_at();


-- ---------------------------------------------------------------------
-- 4. transactions  (금액 >= 0)
-- ---------------------------------------------------------------------
create table public.transactions (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete restrict,
  amount      integer not null check (amount >= 0),
  occurred_at timestamptz not null default now(),
  memo        text check (memo is null or char_length(memo) <= 500),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- point_ledger 복합 FK 용 (거래와 포인트의 고객 일치 보장)
  constraint transactions_id_customer_key unique (id, customer_id)
);

create index transactions_customer_occurred_idx on public.transactions (customer_id, occurred_at desc);
create index transactions_occurred_at_idx       on public.transactions (occurred_at desc);
create index transactions_created_by_idx        on public.transactions (created_by);

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function app_private.set_updated_at();


-- ---------------------------------------------------------------------
-- 5. point_ledger  (append-only, signed nonzero, reason 필수)
-- ---------------------------------------------------------------------
create table public.point_ledger (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid not null references public.customers (id) on delete restrict,
  amount         integer not null check (amount <> 0),
  reason         text not null check (char_length(btrim(reason)) between 1 and 200),
  transaction_id uuid,
  created_by     uuid default auth.uid() references auth.users (id) on delete set null,
  created_at     timestamptz not null default now(),
  constraint point_ledger_transaction_fk
    foreign key (transaction_id, customer_id)
    references public.transactions (id, customer_id) on delete restrict
);

comment on table public.point_ledger is
  'Append-only point ledger. Corrections = new reversing entry. Prefer admin_grant_points().';

create index point_ledger_customer_created_idx on public.point_ledger (customer_id, created_at desc);
create index point_ledger_transaction_idx      on public.point_ledger (transaction_id, customer_id);
create index point_ledger_created_by_idx       on public.point_ledger (created_by);


-- ---------------------------------------------------------------------
-- 6. cms_revisions  (draft / published, jsonb content, version)
-- ---------------------------------------------------------------------
create table public.cms_revisions (
  id           uuid primary key default gen_random_uuid(),
  page_key     text not null check (page_key ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  status       text not null default 'draft' check (status in ('draft', 'published')),
  content      jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  version      integer not null check (version > 0),
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint cms_revisions_page_version_key unique (page_key, version)
);

comment on table public.cms_revisions is
  'Public site reads the highest published version per page_key. Drafts are admin only.';

create index cms_revisions_page_status_version_idx
  on public.cms_revisions (page_key, status, version desc);

create or replace function app_private.cms_set_published_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

revoke all on function app_private.cms_set_published_at() from public, anon, authenticated;

create trigger cms_revisions_set_published_at
  before insert or update on public.cms_revisions
  for each row execute function app_private.cms_set_published_at();

create trigger cms_revisions_set_updated_at
  before update on public.cms_revisions
  for each row execute function app_private.set_updated_at();


-- ---------------------------------------------------------------------
-- 7. popup_campaigns
-- ---------------------------------------------------------------------
create table public.popup_campaigns (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(btrim(title)) between 1 and 100),
  body       text check (body is null or char_length(body) <= 2000),
  -- https 절대 URL 또는 사이트 내부 경로만 허용 (javascript:, //host 차단)
  image_url  text check (image_url is null or (char_length(image_url) <= 1000
               and image_url ~ '^(https://[^[:space:]]+|/([^/[:space:]][^[:space:]]*)?)$')),
  target_url text check (target_url is null or (char_length(target_url) <= 1000
               and target_url ~ '^(https://[^[:space:]]+|/([^/[:space:]][^[:space:]]*)?)$')),
  start_at   timestamptz,          -- null = 시작 제한 없음
  end_at     timestamptz,          -- null = 종료 제한 없음
  enabled    boolean not null default false,
  frequency  text not null default 'session' check (frequency in ('session', 'day', 'always')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint popup_campaigns_period_check
    check (start_at is null or end_at is null or end_at > start_at)
);

create index popup_campaigns_active_idx on public.popup_campaigns (enabled, start_at, end_at);

create trigger popup_campaigns_set_updated_at
  before update on public.popup_campaigns
  for each row execute function app_private.set_updated_at();


-- ---------------------------------------------------------------------
-- 8. analytics_events  (pseudonymous, IP/query 미수집)
--    쓰기: 별도 rate-limited Edge Function(service_role)만. 직접 insert 정책 없음.
-- ---------------------------------------------------------------------
create table public.analytics_events (
  id            bigint generated always as identity primary key,
  visitor_id    uuid not null,     -- 동의 후 클라이언트 생성 랜덤 UUID (이메일/IP 파생 금지)
  session_id    uuid not null,     -- 세션 단위 랜덤 UUID
  event_name    text not null check (event_name ~ '^[a-z][a-z0-9_]{0,63}$'),
  -- 경로만 저장. query string / fragment(토큰 유입 가능) 금지
  path          text not null check (char_length(path) <= 512 and path ~ '^/[^?#[:space:]]*$'),
  label         text check (label is null or char_length(label) <= 200),
  channel       text check (channel is null or channel ~ '^[a-z0-9_-]{1,64}$'),
  -- 호스트명만 저장 (전체 referrer URL 금지)
  referrer_host text check (referrer_host is null or referrer_host ~ '^[a-z0-9.-]{1,253}$'),
  occurred_at   timestamptz not null default now(),
  duration_ms   integer check (duration_ms is null or duration_ms between 0 and 86400000),
  received_at   timestamptz not null default now()
  -- 의도적으로 ip, user_agent 원문, user_id, email 컬럼 없음
);

comment on table public.analytics_events is
  'Pseudonymous events. No IP / query strings. Insert only via rate-limited Edge Function after consent.';

create index analytics_events_occurred_idx      on public.analytics_events (occurred_at desc);
create index analytics_events_name_occurred_idx on public.analytics_events (event_name, occurred_at desc);
create index analytics_events_session_idx       on public.analytics_events (session_id);
create index analytics_events_visitor_idx       on public.analytics_events (visitor_id);


-- ---------------------------------------------------------------------
-- 9. Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.customers        enable row level security;
alter table public.transactions     enable row level security;
alter table public.point_ledger     enable row level security;
alter table public.cms_revisions    enable row level security;
alter table public.popup_campaigns  enable row level security;
alter table public.analytics_events enable row level security;

-- profiles: 본인 조회 / 본인 display_name 수정, 관리자 전체 조회
create policy profiles_select_self on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_select_admin on public.profiles
  for select to authenticated
  using ((select public.is_admin()));

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- insert/delete 정책 없음: 가입 트리거와 auth.users cascade 로만 관리.

-- customers: 관리자 전용
create policy customers_admin_all on public.customers
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- transactions: 관리자 전용
create policy transactions_admin_all on public.transactions
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- point_ledger: 관리자 조회/추가만 (update/delete 없음 = append-only)
create policy point_ledger_admin_select on public.point_ledger
  for select to authenticated
  using ((select public.is_admin()));

create policy point_ledger_admin_insert on public.point_ledger
  for insert to authenticated
  with check ((select public.is_admin()));

-- cms_revisions: 발행본 공개 읽기, 관리자 전체
create policy cms_published_read on public.cms_revisions
  for select to anon, authenticated
  using (status = 'published');

create policy cms_admin_all on public.cms_revisions
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- popup_campaigns: enabled + 기간 내 공개 읽기, 관리자 전체
create policy popup_active_read on public.popup_campaigns
  for select to anon, authenticated
  using (
    enabled
    and (start_at is null or start_at <= now())
    and (end_at   is null or end_at   >  now())
  );

create policy popup_admin_all on public.popup_campaigns
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- analytics_events: 관리자 조회만. insert 정책 없음 (service_role 은 RLS 우회).
create policy analytics_admin_select on public.analytics_events
  for select to authenticated
  using ((select public.is_admin()));


-- ---------------------------------------------------------------------
-- 10. Report views  (security_invoker = true -> 기반 테이블 RLS 적용)
-- ---------------------------------------------------------------------
create view public.customer_point_balances
with (security_invoker = true) as
select
  c.id                              as customer_id,
  c.name,
  c.grade,
  c.archived,
  coalesce(sum(pl.amount), 0)::bigint as balance,
  max(pl.created_at)                as last_point_activity_at
from public.customers c
left join public.point_ledger pl on pl.customer_id = c.id
group by c.id, c.name, c.grade, c.archived;

create view public.analytics_daily_summary
with (security_invoker = true) as
select
  (e.occurred_at at time zone 'Asia/Seoul')::date as day_kst,
  e.event_name,
  count(*)                     as events,
  count(distinct e.session_id) as sessions,
  count(distinct e.visitor_id) as visitors
from public.analytics_events e
group by 1, 2;


-- ---------------------------------------------------------------------
-- 11. admin_grant_points  (관리자 전용 포인트 적립/차감)
--     SECURITY INVOKER: 명시적 admin 검사 + 기반 테이블 RLS 이중 방어.
--     고객 행 잠금으로 동시 차감 경합 방지, 잔액 음수 차단.
-- ---------------------------------------------------------------------
create or replace function public.admin_grant_points(
  p_customer_id    uuid,
  p_amount         integer,
  p_reason         text,
  p_transaction_id uuid default null
)
returns public.point_ledger
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_balance bigint;
  v_row     public.point_ledger;
begin
  if not public.is_admin() then
    raise exception 'admin privileges required' using errcode = '42501';
  end if;

  if p_amount is null or p_amount = 0 then
    raise exception 'amount must be a nonzero integer' using errcode = '22023';
  end if;

  if p_reason is null or char_length(btrim(p_reason)) = 0 then
    raise exception 'reason is required' using errcode = '22023';
  end if;

  -- 고객 존재/보관 여부 확인 + 행 잠금 (동시 차감 직렬화)
  perform 1
    from public.customers c
   where c.id = p_customer_id
     and c.archived = false
     for update;
  if not found then
    raise exception 'customer not found or archived' using errcode = 'P0002';
  end if;

  if p_transaction_id is not null then
    perform 1
      from public.transactions t
     where t.id = p_transaction_id
       and t.customer_id = p_customer_id;
    if not found then
      raise exception 'transaction does not belong to customer' using errcode = '23503';
    end if;
  end if;

  select coalesce(sum(pl.amount), 0)
    into v_balance
    from public.point_ledger pl
   where pl.customer_id = p_customer_id;

  if v_balance + p_amount < 0 then
    raise exception 'insufficient point balance' using errcode = '23514';
  end if;

  insert into public.point_ledger (customer_id, amount, reason, transaction_id, created_by)
  values (p_customer_id, p_amount, btrim(p_reason), p_transaction_id, auth.uid())
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.admin_grant_points(uuid, integer, text, uuid) from public, anon;
grant execute on function public.admin_grant_points(uuid, integer, text, uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 12. Table / view / sequence privileges (defense in depth)
--     Supabase 기본 grant(ALL to anon, authenticated)를 걷어내고 최소권한만 부여.
--     TRUNCATE 는 RLS 를 적용받지 않으므로 반드시 제거.
-- ---------------------------------------------------------------------
revoke all on table
  public.profiles, public.customers, public.transactions, public.point_ledger,
  public.cms_revisions, public.popup_campaigns, public.analytics_events,
  public.customer_point_balances, public.analytics_daily_summary
from public, anon, authenticated;

revoke all on all sequences in schema public from public, anon, authenticated;

-- 공개 읽기 (RLS 가 published / 활성 팝업만 통과시킴)
grant select on public.cms_revisions   to anon, authenticated;
grant select on public.popup_campaigns to anon, authenticated;

-- profiles: 조회 + display_name 컬럼만 수정 (id 등 변경 불가)
grant select                 on public.profiles to authenticated;
grant update (display_name)  on public.profiles to authenticated;

-- 관리자 업무 테이블 (RLS 가 admin 만 통과)
grant select, insert, update, delete on public.customers       to authenticated;
grant select, insert, update, delete on public.transactions    to authenticated;
grant select, insert, update, delete on public.cms_revisions   to authenticated;
grant select, insert, update, delete on public.popup_campaigns to authenticated;
grant select, insert                 on public.point_ledger    to authenticated;
grant select                         on public.analytics_events to authenticated;

-- 리포트 view (security_invoker -> admin 만 행 조회)
grant select on public.customer_point_balances  to authenticated;
grant select on public.analytics_daily_summary  to authenticated;


-- ---------------------------------------------------------------------
-- 13. Storage buckets
--     site-public : 공개 사이트 사진(매장/계획 사진)만. PII 업로드 금지.
--     crm-private : CRM/PII 관련 파일. 비공개, 관리자만.
--     공개 버킷은 public URL 로 제공되므로 anon SELECT 정책을 만들지 않음
--     (목록 조회 차단).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('site-public', 'site-public', true,  5242880,
     array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('crm-private', 'crm-private', false, 10485760, null)
on conflict (id) do nothing;

-- site-public: 관리자만 업로드/수정/삭제/목록
create policy site_public_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'site-public' and (select public.is_admin()));

create policy site_public_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-public' and (select public.is_admin()));

create policy site_public_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-public' and (select public.is_admin()))
  with check (bucket_id = 'site-public' and (select public.is_admin()));

create policy site_public_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-public' and (select public.is_admin()));

-- crm-private: 관리자 전용 (공개 URL 없음, signed URL 은 관리자 세션에서만)
create policy crm_private_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'crm-private' and (select public.is_admin()));

create policy crm_private_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'crm-private' and (select public.is_admin()));

create policy crm_private_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'crm-private' and (select public.is_admin()))
  with check (bucket_id = 'crm-private' and (select public.is_admin()));

create policy crm_private_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'crm-private' and (select public.is_admin()));

-- end of migration
