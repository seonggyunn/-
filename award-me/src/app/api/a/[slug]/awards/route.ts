import { randomUUID } from "node:crypto";
import { MAX_AWARDS } from "@/lib/catalog";
import { getCeremonyBySlug, insertAwardLimited } from "@/lib/db";
import { clientId, ipHash, json, sameOrigin } from "@/lib/request";
import { validateAward } from "@/lib/validate";

// 도배 방지 기준
const LIMIT = {
  clientCeremony: 5, // 한 브라우저가 한 시상식에 10분 동안
  clientAll: 30, // 한 브라우저가 1시간 동안 전체
  ipCeremony: 40, // 같은 IP(학교·회사 와이파이 등)에서 한 시상식에 10분 동안
  ipAll: 200, // 같은 IP 에서 1시간 동안 전체
  // 한 시상식에 1분 동안 (여러 IP 를 돌려 쓰는 도배 대비). 인기 계정이 스토리에 링크를 올리면 1분에 수백 명이
  // 몰릴 수 있어서 넉넉하게 둬요. 도배는 IP·브라우저 한도와 주인의 숨기기·차단이 막아요.
  ceremonyMinute: 200,
  max: MAX_AWARDS, // 진열장에 보이는 트로피 수
};

/** 친구가 상장을 수여해요. 로그인은 필요 없어요. */
export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const { slug } = await ctx.params;
  const ceremony = await getCeremonyBySlug(slug);
  if (!ceremony) return json({ error: "시상식을 찾을 수 없어요" }, 404);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "잘못된 요청이에요" }, 400);
  }
  // 사람에게는 보이지 않는 칸(website)에 무엇이든 들어 있으면 자동 프로그램이에요. 성공한 척하고 저장하지 않아요.
  const hp = body && typeof body === "object" ? (body as { website?: unknown }).website : undefined;
  if (hp !== undefined && hp !== null && hp !== "" && !(typeof hp === "string" && !hp.trim()))
    return json({ ok: true, id: randomUUID() }, 201);

  const v = validateAward(body);
  if (!v.ok) return json({ error: v.error, field: v.field }, 400);

  const client = clientId(req);
  // 세고 저장하는 것을 한 번에 해서 동시에 몰아 보내도 한도를 넘지 못해요.
  // 주인이 차단한 브라우저: 보낸 것처럼 보이지만 진열장에는 올라가지 않아요 (차단 사실을 알려 다툼을 키우지 않게).
  const r = await insertAwardLimited({ ceremonyId: ceremony.id, ...v.value, ipHash: ipHash(req), clientHash: client.hash }, LIMIT);
  if (!r.ok) {
    if (r.reason === "full") return json({ error: "이 시상식은 진열장이 가득 찼어요" }, 409);
    if (r.reason === "client") return json({ error: "이 시상식에는 10분 동안 5개까지 줄 수 있어요. 잠시 후 다시 시도해 주세요" }, 429);
    if (r.reason === "rush")
      return Response.json(
        { error: "지금 이 시상식에 상이 한꺼번에 몰리고 있어요. 1분쯤 뒤에 다시 눌러 주세요. 쓴 내용은 그대로 있어요" },
        { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } },
      );
    return json({ error: "지금 상이 너무 많이 몰리고 있어요. 잠시 후 다시 시도해 주세요" }, 429);
  }
  const res = json({ ok: true, id: r.id }, 201);
  if (client.setCookie) res.headers.append("Set-Cookie", client.setCookie);
  return res;
}
