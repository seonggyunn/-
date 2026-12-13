import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listHidden } from "@/lib/db";
import { json } from "@/lib/request";

/** 주인만: 숨긴 상 목록 (닉네임과 트로피, 차단한 사람인지). 상장 내용은 넣지 않아요. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return json({ error: "시상식을 찾을 수 없어요" }, 404);
  const uid = await getUserId();
  if (!uid || uid !== c.ownerId) return json({ error: "권한이 없어요" }, 403);
  return json({ hidden: await listHidden(c.id) });
}
