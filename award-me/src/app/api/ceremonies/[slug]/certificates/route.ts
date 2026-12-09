import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listCertificates } from "@/lib/db";
import { json } from "@/lib/request";
import { daysLeft, isUnlocked } from "@/lib/time";

/** 상장 모아보기: 시상식 주인만, 공개 시각 이후에만 */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return json({ error: "시상식을 찾을 수 없어요" }, 404);
  const uid = await getUserId();
  if (!uid || uid !== c.ownerId) return json({ error: "상장은 시상식 주인만 볼 수 있어요" }, 403);
  if (!isUnlocked(c.year)) return json({ error: "locked", daysLeft: daysLeft(c.year) }, 423);
  return json({ certificates: await listCertificates(c.id) });
}
