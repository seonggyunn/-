import "server-only";
import postgres from "postgres";
import { randomInt } from "node:crypto";
import { cache } from "react";
import type { Base, Kind, Metal } from "./catalog";

// 서버에서만 접속해요. Supabase 의 Transaction pooler 주소를 쓰려면 prepare:false 가 필요해요.
const g = globalThis as unknown as { __awardSql?: postgres.Sql };
export const sql =
  g.__awardSql ??
  postgres(process.env.DATABASE_URL ?? "", { prepare: false, max: 5, idle_timeout: 20, connect_timeout: 10 });
if (process.env.NODE_ENV !== "production") g.__awardSql = sql;

export type Ceremony = { id: string; slug: string; ownerId: string; year: number; name: string };
/** 진열장에 보이는 정보. anon 이면 주인이 아닌 사람에게는 닉네임 대신 ANON_NAME 이 가요. */
export type PublicAward = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string; anon?: boolean };
export type FullAward = PublicAward & { title: string; message: string; createdAt: string; flagged: boolean };

/** 익명으로 보낸 상의 진열장 이름 */
export const ANON_NAME = "익명";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9]{6,16}$/;
export const isUuid = (s: string) => UUID.test(s);
export const isSlug = (s: string) => SLUG.test(s);

const SLUG_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
function newSlug() {
  let s = "";
  for (let i = 0; i < 8; i++) s += SLUG_CHARS[randomInt(SLUG_CHARS.length)];
  return s;
}

type CeremonyRow = { id: string; slug: string; owner_id: string; year: number; name: string };
const toCeremony = (r: CeremonyRow): Ceremony => ({ id: r.id, slug: r.slug, ownerId: r.owner_id, year: r.year, name: r.name });

/** 소셜 로그인 계정을 내부 사용자 id 로 바꿔요. 이름·이메일은 저장하지 않아요. */
export async function upsertUser(provider: string, providerAccountId: string): Promise<string> {
  const [row] = await sql<{ id: string }[]>`
    insert into users (provider, provider_account_id) values (${provider}, ${providerAccountId})
    on conflict (provider, provider_account_id) do update set provider = excluded.provider
    returning id`;
  return row.id;
}

export async function userExists(id: string) {
  if (!isUuid(id)) return false;
  const rows = await sql`select 1 from users where id = ${id}`;
  return rows.length > 0;
}

export async function deleteUser(id: string) {
  await sql`delete from users where id = ${id}`;
}

/** 같은 요청 안(페이지 + 메타데이터 + 미리보기)에서는 한 번만 조회해요. */
export const getCeremonyBySlug = cache(async (slug: string): Promise<Ceremony | null> => {
  if (!isSlug(slug)) return null;
  const [r] = await sql<CeremonyRow[]>`select id, slug, owner_id, year, name from ceremonies where slug = ${slug}`;
  return r ? toCeremony(r) : null;
});

export async function getCeremonyForOwner(ownerId: string, year: number): Promise<Ceremony | null> {
  if (!isUuid(ownerId)) return null;
  const [r] = await sql<CeremonyRow[]>`
    select id, slug, owner_id, year, name from ceremonies where owner_id = ${ownerId} and year = ${year}`;
  return r ? toCeremony(r) : null;
}

/** 시상식을 열어요. 이미 있으면 그걸 돌려줘요. */
export async function createCeremony(ownerId: string, year: number, name: string): Promise<Ceremony> {
  for (let tries = 0; tries < 5; tries++) {
    try {
      const [r] = await sql<CeremonyRow[]>`
        insert into ceremonies (slug, owner_id, year, name) values (${newSlug()}, ${ownerId}, ${year}, ${name})
        on conflict (owner_id, year) do nothing
        returning id, slug, owner_id, year, name`;
      if (r) return toCeremony(r);
      const existing = await getCeremonyForOwner(ownerId, year);
      if (existing) return existing;
    } catch (e) {
      // slug 가 우연히 겹친 경우만 다시 시도
      if ((e as { code?: string }).code !== "23505") throw e;
    }
  }
  throw new Error("시상식 주소를 만들지 못했어요");
}

const listAwardRows = cache(async (ceremonyId: string) =>
  sql<{ id: string; kind: Kind; metal: Metal; base: Base; from_name: string; anon: boolean }[]>`
    select id, kind, metal, base, from_name, anon from awards
    where ceremony_id = ${ceremonyId} and hidden = false
    order by created_at asc limit 600`,
);

/**
 * 진열장 트로피 목록. 익명으로 보낸 상은 주인(forOwner)에게만 닉네임을 보여줘요.
 * 같은 요청 안에서는 DB 를 한 번만 읽어요.
 */
export async function listAwards(ceremonyId: string, forOwner = false): Promise<PublicAward[]> {
  const rows = await listAwardRows(ceremonyId);
  return rows.map((r) => ({
    id: r.id, kind: r.kind, metal: r.metal, base: r.base,
    fromName: r.anon && !forOwner ? ANON_NAME : r.from_name,
    ...(r.anon ? { anon: true } : {}),
  }));
}

/** 공개 후 주인이 한꺼번에 보는 상장 전체 */
export async function listCertificates(ceremonyId: string): Promise<FullAward[]> {
  const rows = await sql<{
    id: string; kind: Kind; metal: Metal; base: Base; from_name: string; title: string; message: string;
    created_at: Date; anon: boolean; flagged: boolean;
  }[]>`
    select id, kind, metal, base, from_name, title, message, created_at, anon, flagged from awards
    where ceremony_id = ${ceremonyId} and hidden = false
    order by created_at asc limit 600`;
  return rows.map((r) => ({
    id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name,
    title: r.title, message: r.message, createdAt: r.created_at.toISOString(),
    ...(r.anon ? { anon: true } : {}), flagged: r.flagged,
  }));
}

/** 진열장이 꽉 찼는지: 진열장에 보이는 트로피만 세요 (주인이 숨기거나 차단한 상은 자리를 비워요) */
export async function countAllAwards(ceremonyId: string) {
  const [r] = await sql<{ n: number }[]>`select count(*)::int as n from awards where ceremony_id = ${ceremonyId} and hidden = false`;
  return r.n;
}

export type AwardLimits = { clientCeremony: number; clientAll: number; ipCeremony: number; ipAll: number; ceremonyMinute: number; max: number };
export type InsertResult = { ok: true; id: string } | { ok: false; reason: "full" | "client" | "busy" };

/**
 * 도배 방지 한도를 확인하고 상장을 저장해요. 한 트랜잭션 안에서 세고 저장해서, 동시에 몰아 보내도 한도를 넘지 못해요.
 * 브라우저(쿠키) 단위로 촘촘하게, IP 단위로는 넉넉하게 세요 (학교 와이파이·통신사 공용 IP 를 여러 친구가 같이 쓰니까).
 * 주인이 차단한 브라우저가 보낸 상은 숨긴 채로 저장해요.
 */
export async function insertAwardLimited(a: {
  ceremonyId: string; kind: Kind; metal: Metal; base: Base; title: string; message: string; fromName: string;
  ipHash: string; clientHash: string; anon: boolean; flagged: boolean;
}, lim: AwardLimits): Promise<InsertResult> {
  return sql.begin(async (tx) => {
    // 같은 시상식 → 같은 IP → 같은 브라우저 순서로 줄을 세워요 (늘 같은 순서라 서로 기다리다 멈추지 않아요).
    await tx`select pg_advisory_xact_lock(hashtext(${"c:" + a.ceremonyId}))`;
    await tx`select pg_advisory_xact_lock(hashtext(${"i:" + a.ipHash}))`;
    await tx`select pg_advisory_xact_lock(hashtext(${"b:" + a.clientHash}))`;
    const [r] = await tx<{ c_cer: number; c_all: number; ip_cer: number; ip_all: number; shown: number; minute: number; blocked: boolean }[]>`
      select
        (select count(*)::int from awards where ceremony_id = ${a.ceremonyId} and client_hash = ${a.clientHash} and created_at > now() - interval '10 minutes') as c_cer,
        (select count(*)::int from awards where client_hash = ${a.clientHash} and created_at > now() - interval '1 hour') as c_all,
        (select count(*)::int from awards where ceremony_id = ${a.ceremonyId} and ip_hash = ${a.ipHash} and created_at > now() - interval '10 minutes') as ip_cer,
        (select count(*)::int from awards where ip_hash = ${a.ipHash} and created_at > now() - interval '1 hour') as ip_all,
        (select count(*)::int from awards where ceremony_id = ${a.ceremonyId} and hidden = false) as shown,
        (select count(*)::int from awards where ceremony_id = ${a.ceremonyId} and created_at > now() - interval '1 minute') as minute,
        exists (select 1 from blocks where ceremony_id = ${a.ceremonyId} and client_hash = ${a.clientHash}) as blocked`;
    if (r.shown >= lim.max) return { ok: false, reason: "full" } as const;
    if (r.c_cer >= lim.clientCeremony) return { ok: false, reason: "client" } as const;
    if (r.c_all >= lim.clientAll || r.ip_cer >= lim.ipCeremony || r.ip_all >= lim.ipAll || r.minute >= lim.ceremonyMinute)
      return { ok: false, reason: "busy" } as const;
    const [row] = await tx<{ id: string }[]>`
      insert into awards (ceremony_id, kind, metal, base, title, message, from_name, ip_hash, client_hash, anon, flagged, hidden)
      values (${a.ceremonyId}, ${a.kind}, ${a.metal}, ${a.base}, ${a.title}, ${a.message}, ${a.fromName}, ${a.ipHash}, ${a.clientHash},
              ${a.anon}, ${a.flagged}, ${r.blocked})
      returning id`;
    return { ok: true, id: row.id } as const;
  });
}

/**
 * 보낸 사람 차단: 이 상장을 보낸 브라우저가 이 시상식에 보낸 상을 모두 숨기고, 앞으로 보내는 상도 진열장에 올리지 않아요.
 * 숨긴 상장 id 목록을 돌려줘요 (되돌리기용).
 */
export async function blockSender(ceremonyId: string, awardId: string): Promise<string[]> {
  return sql.begin(async (tx) => {
    const [a] = await tx<{ client_hash: string | null }[]>`select client_hash from awards where id = ${awardId} and ceremony_id = ${ceremonyId}`;
    if (!a) return [];
    if (!a.client_hash) {
      await tx`update awards set hidden = true where id = ${awardId}`;
      return [awardId];
    }
    await tx`insert into blocks (ceremony_id, client_hash) values (${ceremonyId}, ${a.client_hash}) on conflict do nothing`;
    const rows = await tx<{ id: string }[]>`
      update awards set hidden = true
      where ceremony_id = ${ceremonyId} and client_hash = ${a.client_hash} and hidden = false
      returning id`;
    return rows.map((r) => r.id);
  });
}

/**
 * 차단 풀기: 차단을 지우고, 그 브라우저가 이 시상식에 보낸 상과 넘겨받은 상장(ids)을 다시 보이게 해요.
 * 다른 시상식의 상장 id 가 섞여 와도 이 시상식 것만 바꿔요.
 */
export async function unblockSender(ceremonyId: string, awardId: string, ids: string[]) {
  const safe = ids.filter(isUuid).slice(0, 600);
  await sql.begin(async (tx) => {
    const [a] = await tx<{ client_hash: string | null }[]>`select client_hash from awards where id = ${awardId} and ceremony_id = ${ceremonyId}`;
    if (a?.client_hash) {
      // 차단을 풀면 그 사람(브라우저)이 이 시상식에 보낸 상이 모두 다시 보여요. 따로 숨기고 싶은 건 다시 하나씩 숨기면 돼요.
      await tx`delete from blocks where ceremony_id = ${ceremonyId} and client_hash = ${a.client_hash}`;
      await tx`update awards set hidden = false where ceremony_id = ${ceremonyId} and client_hash = ${a.client_hash}`;
    }
    if (safe.length) await tx`update awards set hidden = false where ceremony_id = ${ceremonyId} and id = any(${tx.array(safe)}::uuid[])`;
  });
}

export type HiddenAward = PublicAward & { blocked: boolean; createdAt: string };

/** 주인용: 숨긴 상 목록 (차단한 사람이 보낸 것인지 함께) */
export async function listHidden(ceremonyId: string): Promise<HiddenAward[]> {
  const rows = await sql<{ id: string; kind: Kind; metal: Metal; base: Base; from_name: string; anon: boolean; blocked: boolean; created_at: Date }[]>`
    select a.id, a.kind, a.metal, a.base, a.from_name, a.anon, a.created_at,
           exists (select 1 from blocks b where b.ceremony_id = a.ceremony_id and b.client_hash = a.client_hash) as blocked
    from awards a where a.ceremony_id = ${ceremonyId} and a.hidden = true
    order by a.created_at desc limit 300`;
  return rows.map((r) => ({
    id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name,
    ...(r.anon ? { anon: true } : {}), blocked: r.blocked, createdAt: r.created_at.toISOString(),
  }));
}

/** 주인의 가장 최근 시상식 (지난 시즌 시상식으로 돌아갈 때) */
export async function getLatestCeremonyForOwner(ownerId: string): Promise<Ceremony | null> {
  if (!isUuid(ownerId)) return null;
  const [r] = await sql<CeremonyRow[]>`
    select id, slug, owner_id, year, name from ceremonies where owner_id = ${ownerId} order by year desc limit 1`;
  return r ? toCeremony(r) : null;
}

/** 지금까지 수여된 트로피 수 (첫 화면 표시용, 1분 동안 기억) */
let totalCache: { at: number; n: number } | null = null;
export async function totalAwards() {
  if (totalCache && Date.now() - totalCache.at < 60_000) return totalCache.n;
  const [r] = await sql<{ n: number }[]>`select count(*)::int as n from awards where hidden = false`;
  totalCache = { at: Date.now(), n: r.n };
  return r.n;
}

export async function renameCeremony(id: string, name: string) {
  await sql`update ceremonies set name = ${name} where id = ${id}`;
}

type AwardWithOwner = FullAward & { ownerId: string; year: number; hidden: boolean; ceremonyId: string; ceremonyName: string; slug: string };

/** 상장 하나와 그 시상식 주인 (주인 확인용) */
export async function getAwardWithOwner(id: string): Promise<AwardWithOwner | null> {
  if (!isUuid(id)) return null;
  const [r] = await sql<{
    id: string; kind: Kind; metal: Metal; base: Base; from_name: string; title: string; message: string;
    created_at: Date; hidden: boolean; anon: boolean; flagged: boolean; owner_id: string; year: number; ceremony_id: string; name: string; slug: string;
  }[]>`
    select a.id, a.kind, a.metal, a.base, a.from_name, a.title, a.message, a.created_at, a.hidden, a.anon, a.flagged,
           c.owner_id, c.year, c.id as ceremony_id, c.name, c.slug
    from awards a join ceremonies c on c.id = a.ceremony_id where a.id = ${id}`;
  if (!r) return null;
  return {
    id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name, title: r.title, message: r.message,
    createdAt: r.created_at.toISOString(), hidden: r.hidden, ownerId: r.owner_id, year: r.year,
    ...(r.anon ? { anon: true } : {}), flagged: r.flagged, ceremonyId: r.ceremony_id, ceremonyName: r.name, slug: r.slug,
  };
}

export async function setAwardHidden(id: string, hidden: boolean) {
  await sql`update awards set hidden = ${hidden} where id = ${id}`;
}
