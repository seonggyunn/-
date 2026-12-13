import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listAwards, listCertificates } from "@/lib/db";
import { resultImage, storyImage } from "@/lib/og";
import { summarize } from "@/lib/summary";
import { isUnlocked } from "@/lib/time";

/**
 * 인스타 스토리용 PNG (1080×1920)
 * - 기본: 트로피 진열장 + "나에게도 상을 줘!" (누구나 볼 수 있는 정보만)
 * - ?result=1: 공개 후 결과 (상 이름이 들어가서 주인만)
 */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return new Response("not found", { status: 404 });
  if (new URL(req.url).searchParams.get("result") === "1") {
    const uid = await getUserId();
    if (!uid || uid !== c.ownerId) return new Response("forbidden", { status: 403 });
    if (!isUnlocked(c.year)) return new Response("locked", { status: 423 });
    const list = await listCertificates(c.id);
    const s = summarize(list);
    return resultImage({ name: c.name, year: c.year, total: s.total, distinct: s.distinct, top: s.top, trophies: list });
  }
  const awards = await listAwards(c.id);
  return storyImage({ name: c.name, year: c.year, count: awards.length, trophies: awards });
}
