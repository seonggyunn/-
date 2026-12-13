import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { linkPreviewImage, SAMPLE_TROPHIES } from "@/lib/og";
import { isUnlocked } from "@/lib/time";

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
    sub: isUnlocked(c.year)
      ? "시상식이 열렸어요 · 지금 주면 바로 전달돼요"
      : awards.length ? `트로피 ${awards.length}개 도착 · 12월 31일 공개` : "첫 번째 상을 수여해 주세요 · 12월 31일 공개",
    // 아직 받은 게 없으면 빈 진열장 대신 우승컵 하나만 보여줘요.
    trophies: awards.length ? awards : [{ kind: "cup", metal: "gold", base: "velvet" }],
  });
}
