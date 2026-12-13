-- 어워드미 (연말 시상식) 데이터베이스 스키마
-- Supabase SQL Editor 에 붙여넣어 한 번 실행하거나, `npm run db:migrate` 로 실행하세요.
-- 여러 번 실행해도 안전해요.

create table if not exists users (
  id                  uuid primary key default gen_random_uuid(),
  provider            text not null,
  provider_account_id text not null,
  created_at          timestamptz not null default now(),
  unique (provider, provider_account_id)
);

create table if not exists ceremonies (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  owner_id   uuid not null references users(id) on delete cascade,
  year       int  not null,
  name       text not null check (char_length(name) between 1 and 8),
  created_at timestamptz not null default now(),
  unique (owner_id, year)
);

create table if not exists awards (
  id          uuid primary key default gen_random_uuid(),
  ceremony_id uuid not null references ceremonies(id) on delete cascade,
  kind        text not null,
  metal       text not null,
  base        text not null,
  title       text not null check (char_length(title) between 1 and 14),
  message     text not null check (char_length(message) between 1 and 500),
  from_name   text not null check (char_length(from_name) between 1 and 8),
  ip_hash     text not null,
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);

create index if not exists awards_ceremony_idx on awards (ceremony_id, created_at);
create index if not exists awards_ip_idx on awards (ip_hash, created_at);

-- Supabase 를 쓰는 경우: 브라우저용 공개 API(anon key)로는 아무것도 읽거나 쓸 수 없게 막아둡니다.
-- 이 앱은 서버에서만 DATABASE_URL 로 접속해요.
alter table users      enable row level security;
alter table ceremonies enable row level security;
alter table awards     enable row level security;

-- 2026-12 추가: 브라우저 단위 도배 방지 (같은 와이파이·통신사 IP 를 쓰는 친구들이 막히지 않게)
alter table awards add column if not exists client_hash text;
create index if not exists awards_client_idx on awards (client_hash, created_at);

-- 2026-12 추가 (유사 서비스 비교 후 보완)
-- flagged: 상장 제목·이유에 심한 욕설·위협, 연락처·계좌·링크가 있으면 표시해 두고, 공개 때 흐리게 보여줘요.
-- anon: 보낸 사람이 '진열장에는 익명'을 고르면 닉네임은 주인에게만 보여요.
alter table awards add column if not exists flagged boolean not null default false;
alter table awards add column if not exists anon boolean not null default false;
create index if not exists awards_recent_idx on awards (ceremony_id, created_at desc);

-- 주인이 차단한 보낸 사람 (브라우저 단위). 차단된 브라우저가 보낸 상은 진열장에 올라가지 않아요.
create table if not exists blocks (
  ceremony_id uuid not null references ceremonies(id) on delete cascade,
  client_hash text not null,
  created_at  timestamptz not null default now(),
  primary key (ceremony_id, client_hash)
);
alter table blocks enable row level security;

-- 2026-12 추가: 아이디·비밀번호로 저장하기 (로그인 없이 시작한 주인이 다른 기기에서도 들어올 수 있게)
-- 비밀번호는 되돌릴 수 없게 변환(scrypt)한 값만 저장해요. 사용자를 지우면(탈퇴) 함께 지워져요.
create table if not exists logins (
  user_id    uuid primary key references users(id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_]{4,16}$'),
  pw_hash    text not null,
  created_at timestamptz not null default now()
);
-- 비밀번호를 여러 번 틀리는 것을 막기 위한 실패 기록 (하루 지나면 지워요)
create table if not exists login_fails (
  username   text not null,
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index if not exists login_fails_user_idx on login_fails (username, created_at);
create index if not exists login_fails_ip_idx on login_fails (ip_hash, created_at);
alter table logins      enable row level security;
alter table login_fails enable row level security;

-- 2026-12 추가: 도배 한도 확인과 저장을 DB 안에서 쿼리 한 번으로.
-- Supabase 공유 풀러(트랜잭션 모드)에서는 여러 쿼리를 이어 보내는 방식이 쿼리를 멈추게 할 수 있어서,
-- 앱은 트랜잭션(BEGIN … COMMIT) 없이 이 함수를 한 번 부르고 쿼리를 하나씩만 보내요.
-- 같은 시상식 → 같은 IP → 같은 브라우저 순서로 줄을 세워서(advisory lock) 동시에 몰아 보내도 한도를 넘지 못해요.
create or replace function award_insert_limited(
  p_ceremony uuid, p_kind text, p_metal text, p_base text, p_title text, p_message text, p_from text,
  p_ip text, p_client text, p_anon boolean, p_flagged boolean,
  lim_client_cer int, lim_client_all int, lim_ip_cer int, lim_ip_all int, lim_minute int, lim_max int
) returns table (award_id uuid, reason text)
language plpgsql volatile
set search_path = public
as $$
declare
  n_client_cer int; n_client_all int; n_ip_cer int; n_ip_all int; n_shown int; n_minute int; is_blocked boolean;
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtext('c:' || p_ceremony::text));
  perform pg_advisory_xact_lock(hashtext('i:' || p_ip));
  perform pg_advisory_xact_lock(hashtext('b:' || p_client));
  -- 줄을 선 뒤에 세요 (VOLATILE 함수라 문장마다 최신 상태를 봐요).
  select
    (select count(*) from awards a where a.ceremony_id = p_ceremony and a.client_hash = p_client and a.created_at > now() - interval '10 minutes'),
    (select count(*) from awards a where a.client_hash = p_client and a.created_at > now() - interval '1 hour'),
    (select count(*) from awards a where a.ceremony_id = p_ceremony and a.ip_hash = p_ip and a.created_at > now() - interval '10 minutes'),
    (select count(*) from awards a where a.ip_hash = p_ip and a.created_at > now() - interval '1 hour'),
    (select count(*) from awards a where a.ceremony_id = p_ceremony and a.hidden = false),
    (select count(*) from awards a where a.ceremony_id = p_ceremony and a.created_at > now() - interval '1 minute'),
    exists (select 1 from blocks b where b.ceremony_id = p_ceremony and b.client_hash = p_client)
  into n_client_cer, n_client_all, n_ip_cer, n_ip_all, n_shown, n_minute, is_blocked;
  if n_shown >= lim_max then return query select null::uuid, 'full'::text; return; end if;
  if n_client_cer >= lim_client_cer then return query select null::uuid, 'client'::text; return; end if;
  if n_client_all >= lim_client_all or n_ip_cer >= lim_ip_cer or n_ip_all >= lim_ip_all then
    return query select null::uuid, 'busy'::text; return;
  end if;
  if n_minute >= lim_minute then return query select null::uuid, 'rush'::text; return; end if;
  insert into awards (ceremony_id, kind, metal, base, title, message, from_name, ip_hash, client_hash, anon, flagged, hidden)
  values (p_ceremony, p_kind, p_metal, p_base, p_title, p_message, p_from, p_ip, p_client, p_anon, p_flagged, is_blocked)
  returning awards.id into new_id;
  return query select new_id, null::text;
end;
$$;
-- 브라우저용 공개 API(anon key)로는 부를 수 없게 해요. 서버(DATABASE_URL)만 써요.
revoke all on function award_insert_limited(uuid, text, text, text, text, text, text, text, text, boolean, boolean, int, int, int, int, int, int) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function award_insert_limited(uuid, text, text, text, text, text, text, text, text, boolean, boolean, int, int, int, int, int, int) from anon, authenticated;
  end if;
end $$;
