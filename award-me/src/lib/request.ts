import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** IP 를 그대로 저장하지 않고 비밀값과 섞어 해시해요 (도배 방지에만 씀). */
export function ipHash(req: Request) {
  const xf = req.headers.get("x-forwarded-for") ?? "";
  const ip = xf.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${process.env.IP_SALT ?? ""}|${ip}`).digest("hex").slice(0, 32);
}

const CID = "am_cid";

/**
 * 브라우저마다 붙는 무작위 번호 (도배 방지용, 사람을 알아보는 데는 쓰지 않아요).
 * 없으면 새로 만들고, 응답에 붙일 Set-Cookie 값을 같이 돌려줘요.
 */
export function clientId(req: Request): { hash: string; setCookie?: string } {
  const m = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)am_cid=([a-f0-9]{32})/);
  const id = m?.[1] ?? randomBytes(16).toString("hex");
  const hash = createHash("sha256").update(`${process.env.IP_SALT ?? ""}|c|${id}`).digest("hex").slice(0, 32);
  if (m) return { hash };
  const secure = (req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "")) === "https";
  return { hash, setCookie: `${CID}=${id}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}` };
}

/** 다른 사이트에서 보낸 요청이면 false (브라우저가 Origin 을 붙여 보낼 때) */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
