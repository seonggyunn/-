import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { json } from "@/lib/request";

/** 진열장 새로고침용: 누구나 볼 수 있는 정보(트로피 모양, 닉네임)만. 익명으로 보낸 상의 닉네임은 주인에게만. */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return json({ error: "시상식을 찾을 수 없어요" }, 404);
  let awards = await listAwards(c.id);
  // 익명 상이 있을 때만 주인인지 확인해요 (20초마다 부르는 요청이라 로그인 확인을 아껴요).
  if (awards.some((a) => a.anon) && (await getUserId()) === c.ownerId) awards = await listAwards(c.id, true);
  return json({ name: c.name, awards });
}
