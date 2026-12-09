import "server-only";
import { createHash } from "node:crypto";

/** IP 를 그대로 저장하지 않고 비밀값과 섞어 해시해요 (도배 방지에만 씀). */
export function ipHash(req: Request) {
  const xf = req.headers.get("x-forwarded-for") ?? "";
  const ip = xf.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${process.env.IP_SALT ?? ""}|${ip}`).digest("hex").slice(0, 32);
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
