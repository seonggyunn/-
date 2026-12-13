import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listAwards, listCertificates } from "@/lib/db";
import { resultImage, storyImage } from "@/lib/og";
import { summarize } from "@/lib/summary";
import { needsCaution } from "@/lib/profanity";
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
    // 상 이름 자체에 심한 말·연락처·링크가 있는 상장은 결과 이미지 순위에 넣지 않아요.
    const s = summarize(list.filter((a) => !needsCaution(a.title)));
    return resultImage({ name: c.name, year: c.year, total: list.length, distinct: s.distinct, top: s.top, trophies: list });
  }
  const awards = await listAwards(c.id);
  return storyImage({ name: c.name, year: c.year, count: awards.length, trophies: awards });
}
