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
export type PublicAward = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string };
export type FullAward = PublicAward & { title: string; message: string; createdAt: string };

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

export const listAwards = cache(async (ceremonyId: string): Promise<PublicAward[]> => {
  const rows = await sql<{ id: string; kind: Kind; metal: Metal; base: Base; from_name: string }[]>`
    select id, kind, metal, base, from_name from awards
    where ceremony_id = ${ceremonyId} and hidden = false
    order by created_at asc limit 600`;
  return rows.map((r) => ({ id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name }));
});

/** 공개 후 주인이 한꺼번에 보는 상장 전체 */
export async function listCertificates(ceremonyId: string): Promise<FullAward[]> {
  const rows = await sql<{ id: string; kind: Kind; metal: Metal; base: Base; from_name: string; title: string; message: string; created_at: Date }[]>`
    select id, kind, metal, base, from_name, title, message, created_at from awards
    where ceremony_id = ${ceremonyId} and hidden = false
    order by created_at asc limit 600`;
  return rows.map((r) => ({
    id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name,
    title: r.title, message: r.message, createdAt: r.created_at.toISOString(),
  }));
}

/** 진열장이 꽉 찼는지 (숨긴 것도 자리를 차지해요) */
export async function countAllAwards(ceremonyId: string) {
  const [r] = await sql<{ n: number }[]>`select count(*)::int as n from awards where ceremony_id = ${ceremonyId}`;
  return r.n;
}

/**
 * 도배 방지용 최근 개수.
 * 브라우저(쿠키) 단위로 촘촘하게, IP 단위로는 넉넉하게 세요.
 * 학교 와이파이나 통신사 공용 IP 를 여러 친구가 같이 쓰는 경우가 많아서예요.
 */
export async function awardCounts(ceremonyId: string, ipHash: string, clientHash: string) {
  const [r] = await sql<{ c_cer: number; c_all: number; ip_cer: number; ip_all: number; total: number }[]>`
    select
      (select count(*)::int from awards where ceremony_id = ${ceremonyId} and client_hash = ${clientHash} and created_at > now() - interval '10 minutes') as c_cer,
      (select count(*)::int from awards where client_hash = ${clientHash} and created_at > now() - interval '1 hour') as c_all,
      (select count(*)::int from awards where ceremony_id = ${ceremonyId} and ip_hash = ${ipHash} and created_at > now() - interval '10 minutes') as ip_cer,
      (select count(*)::int from awards where ip_hash = ${ipHash} and created_at > now() - interval '1 hour') as ip_all,
      (select count(*)::int from awards where ceremony_id = ${ceremonyId}) as total`;
  return { clientCeremony: r.c_cer, clientAll: r.c_all, ipCeremony: r.ip_cer, ipAll: r.ip_all, total: r.total };
}

export async function renameCeremony(id: string, name: string) {
  await sql`update ceremonies set name = ${name} where id = ${id}`;
}

export async function insertAward(a: {
  ceremonyId: string; kind: Kind; metal: Metal; base: Base; title: string; message: string; fromName: string; ipHash: string; clientHash: string;
}) {
  const [r] = await sql<{ id: string }[]>`
    insert into awards (ceremony_id, kind, metal, base, title, message, from_name, ip_hash, client_hash)
    values (${a.ceremonyId}, ${a.kind}, ${a.metal}, ${a.base}, ${a.title}, ${a.message}, ${a.fromName}, ${a.ipHash}, ${a.clientHash})
    returning id`;
  return r.id;
}

/** 상장 하나와 그 시상식 주인 (주인 확인용) */
export async function getAwardWithOwner(id: string): Promise<(FullAward & { ownerId: string; year: number; hidden: boolean }) | null> {
  if (!isUuid(id)) return null;
  const [r] = await sql<{
    id: string; kind: Kind; metal: Metal; base: Base; from_name: string; title: string; message: string;
    created_at: Date; hidden: boolean; owner_id: string; year: number;
  }[]>`
    select a.id, a.kind, a.metal, a.base, a.from_name, a.title, a.message, a.created_at, a.hidden, c.owner_id, c.year
    from awards a join ceremonies c on c.id = a.ceremony_id where a.id = ${id}`;
  if (!r) return null;
  return {
    id: r.id, kind: r.kind, metal: r.metal, base: r.base, fromName: r.from_name, title: r.title, message: r.message,
    createdAt: r.created_at.toISOString(), hidden: r.hidden, ownerId: r.owner_id, year: r.year,
  };
}

export async function setAwardHidden(id: string, hidden: boolean) {
  await sql`update awards set hidden = ${hidden} where id = ${id}`;
}
