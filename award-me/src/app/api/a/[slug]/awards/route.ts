import { MAX_AWARDS } from "@/lib/catalog";
import { awardCounts, getCeremonyBySlug, insertAward } from "@/lib/db";
import { clientId, ipHash, json, sameOrigin } from "@/lib/request";
import { validateAward } from "@/lib/validate";

// 도배 방지 기준
const LIMIT = {
  clientCeremony: 5, // 한 브라우저가 한 시상식에 10분 동안
  clientAll: 30, // 한 브라우저가 1시간 동안 전체
  ipCeremony: 40, // 같은 IP(학교·회사 와이파이 등)에서 한 시상식에 10분 동안
  ipAll: 200, // 같은 IP 에서 1시간 동안 전체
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
  const v = validateAward(body);
  if (!v.ok) return json({ error: v.error, field: v.field }, 400);

  const ip = ipHash(req);
  const client = clientId(req);
  const c = await awardCounts(ceremony.id, ip, client.hash);
  if (c.total >= MAX_AWARDS) return json({ error: "이 시상식은 진열장이 가득 찼어요" }, 409);
  if (c.clientCeremony >= LIMIT.clientCeremony)
    return json({ error: "이 시상식에는 10분 동안 5개까지 줄 수 있어요. 잠시 후 다시 시도해 주세요" }, 429);
  if (c.clientAll >= LIMIT.clientAll || c.ipCeremony >= LIMIT.ipCeremony || c.ipAll >= LIMIT.ipAll)
    return json({ error: "지금 상이 너무 많이 몰리고 있어요. 잠시 후 다시 시도해 주세요" }, 429);

  const id = await insertAward({ ceremonyId: ceremony.id, ...v.value, ipHash: ip, clientHash: client.hash });
  const res = json({ ok: true, id }, 201);
  if (client.setCookie) res.headers.append("Set-Cookie", client.setCookie);
  return res;
}
