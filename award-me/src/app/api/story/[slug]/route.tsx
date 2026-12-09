import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { storyImage } from "@/lib/og";

/** 인스타 스토리에 올릴 시상식 이미지 (PNG 1080×1920) */
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return new Response("not found", { status: 404 });
  const awards = await listAwards(c.id);
  return storyImage({ name: c.name, year: c.year, count: awards.length, trophies: awards });
}
