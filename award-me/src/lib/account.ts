import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { isUuid, sql } from "./db";

// 아이디·비밀번호로 저장하기.
// 로그인 없이 시작한 주인이 아이디를 만들어 두면, 다른 폰·브라우저에서도 '아이디로 로그인'으로 같은 시상식에 들어와요.
// 이메일이 없어서 비밀번호 찾기는 없어요. 대신 로그인된 기기(또는 열쇠 링크)에서 비밀번호를 바꿀 수 있어요.

export const USERNAME = /^[a-z0-9_]{4,16}$/;
export const PW_MIN = 6;
export const PW_MAX = 64;

/** 아이디는 소문자로 맞춰요 (Minji 와 minji 는 같은 아이디) */
export const normUsername = (v: unknown) => String(v ?? "").trim().toLowerCase();

export function checkUsername(v: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const u = normUsername(v);
  if (!USERNAME.test(u)) return { ok: false, error: "아이디는 영문 소문자·숫자·밑줄(_)로 4~16자예요" };
  return { ok: true, value: u };
}

export function checkPassword(v: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const p = typeof v === "string" ? v : "";
  if (p.length < PW_MIN || p.length > PW_MAX) return { ok: false, error: `비밀번호는 ${PW_MIN}~${PW_MAX}자로 적어주세요` };
  return { ok: true, value: p };
}

// scrypt: 비밀번호를 되돌릴 수 없게 변환해요 (같은 비밀번호도 사람마다 다른 값이 되도록 무작위 소금을 섞어요).
const N = 16384, R = 8, P = 1, LEN = 32;
const scryptAsync = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((res, rej) => scrypt(pw, salt, LEN, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scryptAsync(pw, salt);
  return `s1$${salt.toString("base64")}$${key.toString("base64")}`;
}

async function verifyPassword(pw: string, stored: string) {
  const [v, s, k] = stored.split("$");
  if (v !== "s1" || !s || !k) return false;
  const want = Buffer.from(k, "base64");
  const got = await scryptAsync(pw, Buffer.from(s, "base64"));
  return want.length === got.length && timingSafeEqual(want, got);
}

/** 이 사용자의 아이디 (없으면 null) */
export async function getUsername(userId: string): Promise<string | null> {
  if (!isUuid(userId)) return null;
  const [r] = await sql<{ username: string }[]>`select username from logins where user_id = ${userId}`;
  return r?.username ?? null;
}

/** 로그인한 사용자에게 아이디·비밀번호를 만들어요. */
export async function createLogin(userId: string, username: string, pw: string): Promise<"ok" | "taken" | "exists"> {
  const hash = await hashPassword(pw);
  try {
    const rows = await sql`
      insert into logins (user_id, username, pw_hash) values (${userId}, ${username}, ${hash})
      on conflict (user_id) do nothing returning user_id`;
    return rows.length ? "ok" : "exists";
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return "taken"; // 같은 아이디가 이미 있어요
    throw e;
  }
}

export async function changePassword(userId: string, pw: string) {
  const hash = await hashPassword(pw);
  const rows = await sql`update logins set pw_hash = ${hash} where user_id = ${userId} returning user_id`;
  return rows.length > 0;
}

// 틀린 비밀번호 제한: 같은 아이디 15분에 10번, 같은 IP 15분에 30번
const FAIL_USER = 10;
const FAIL_IP = 30;

const ipKey = (xff: string | undefined) =>
  createHash("sha256").update(`${process.env.IP_SALT ?? ""}|${(xff ?? "").split(",")[0].trim() || "unknown"}`).digest("hex").slice(0, 32);

/**
 * 아이디·비밀번호 확인. 맞으면 사용자 id, 틀리면 "wrong", 너무 많이 틀렸으면 "locked".
 * 없는 아이디도 틀린 비밀번호와 같은 시간·같은 답을 줘서, 어떤 아이디가 있는지 알아낼 수 없게 해요.
 */
export async function verifyLogin(usernameRaw: unknown, pwRaw: unknown, xff: string | undefined): Promise<string | "wrong" | "locked"> {
  const username = normUsername(usernameRaw);
  const uKey = username.slice(0, 32);
  const pw = typeof pwRaw === "string" ? pwRaw : "";
  const ip = ipKey(xff);
  // 확인하기 전에 '시도' 한 줄을 먼저 적고 세요. 동시에 몰아 보내도 자기 줄까지 세어지므로
  // 15분 동안 같은 아이디 10번, 같은 IP 30번보다 많이 비밀번호를 확인할 수 없어요.
  const [mine] = await sql<{ t: string }[]>`
    insert into login_fails (username, ip_hash) values (${uKey}, ${ip}) returning ctid::text as t`;
  const forget = () => sql`delete from login_fails where ctid = ${mine.t}::tid and username = ${uKey}`;
  const [c] = await sql<{ u: number; i: number }[]>`
    select
      (select count(*)::int from login_fails where username = ${uKey} and created_at > now() - interval '15 minutes') as u,
      (select count(*)::int from login_fails where ip_hash = ${ip} and created_at > now() - interval '15 minutes') as i`;
  if (c.u > FAIL_USER || c.i > FAIL_IP) {
    // 잠긴 동안의 시도는 세지 않아요 (잠금이 끝없이 늘어나지 않게).
    await forget();
    return "locked";
  }
  const [row] = USERNAME.test(username)
    ? await sql<{ user_id: string; pw_hash: string }[]>`select user_id, pw_hash from logins where username = ${username}`
    : [];
  // 없는 아이디도 같은 시간이 걸리게 가짜 값으로 한 번 계산해요.
  const ok = await verifyPassword(pw, row?.pw_hash ?? "s1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  if (row && ok) {
    await forget();
    return row.user_id;
  }
  // 가끔 오래된 기록을 정리해요.
  if (Math.random() < 0.05) await sql`delete from login_fails where created_at < now() - interval '1 day'`;
  return "wrong";
}

/** 주인 화면용: 아이디와, 로그인 없이 시작한 사용자인지 */
export async function getAccountInfo(userId: string): Promise<{ username: string | null; guest: boolean }> {
  if (!isUuid(userId)) return { username: null, guest: false };
  const [r] = await sql<{ provider: string; username: string | null }[]>`
    select u.provider, l.username from users u left join logins l on l.user_id = u.id where u.id = ${userId}`;
  return { username: r?.username ?? null, guest: r?.provider === "guest" };
}
