import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { linkPreviewImage, SAMPLE_TROPHIES } from "@/lib/og";

export const alt = "연말 시상식";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ year: string; slug: string }> }) {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  if (!c) {
    return linkPreviewImage({ title1: "올해 나에게", title2: "상을 줘!", sub: "친구들이 주는 연말 시상식", trophies: SAMPLE_TROPHIES });
  }
  const awards = await listAwards(c.id);
  return linkPreviewImage({
    title1: `${c.name}님의`,
    title2: `${c.year} 연말 시상식`,
    sub: "트로피와 상장을 수여해 주세요 · 12월 31일 공개",
    trophies: awards.length ? awards : SAMPLE_TROPHIES,
  });
}
