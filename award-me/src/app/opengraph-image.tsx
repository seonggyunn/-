import { linkPreviewImage, SAMPLE_TROPHIES } from "@/lib/og";

export const alt = "올해 나에게 상을 줘! 친구들이 주는 연말 시상식";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image() {
  return linkPreviewImage({ title1: "올해 나에게", title2: "상을 줘!", sub: "친구들이 트로피와 상장을 주는 연말 시상식", trophies: SAMPLE_TROPHIES });
}
