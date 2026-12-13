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
