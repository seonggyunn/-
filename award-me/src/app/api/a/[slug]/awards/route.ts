import { MAX_AWARDS } from "@/lib/catalog";
import { awardCounts, getCeremonyBySlug, insertAward } from "@/lib/db";
import { ipHash, json, sameOrigin } from "@/lib/request";
import { validateAward } from "@/lib/validate";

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
  if (!v.ok) return json({ error: v.error }, 400);

  const ip = ipHash(req);
  const c = await awardCounts(ceremony.id, ip);
  if (c.sameCeremony >= 5 || c.sameIp >= 30)
    return json({ error: "상을 너무 많이 보냈어요. 잠시 후 다시 시도해 주세요" }, 429);
  if (c.total >= MAX_AWARDS) return json({ error: "이 시상식은 진열장이 가득 찼어요" }, 409);

  const id = await insertAward({ ceremonyId: ceremony.id, ...v.value, ipHash: ip });
  return json({ ok: true, id }, 201);
}
