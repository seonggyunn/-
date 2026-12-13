import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { json } from "@/lib/request";

/** 진열장 새로고침용: 누구나 볼 수 있는 정보(트로피 모양, 닉네임)만 */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return json({ error: "시상식을 찾을 수 없어요" }, 404);
  return json({ name: c.name, awards: await listAwards(c.id) });
}
