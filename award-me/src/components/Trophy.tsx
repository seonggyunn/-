import type { Base, Kind, Metal } from "@/lib/catalog";
import { trophySvg } from "@/lib/trophy";

/** 트로피 그림. SVG 는 고정된 모양만 담고 사용자 글자는 들어가지 않아요. */
export function Trophy({ k, m, b, className }: { k: Kind; m: Metal; b: Base; className?: string }) {
  return <span className={className ? `tro ${className}` : "tro"} dangerouslySetInnerHTML={{ __html: trophySvg(k, m, b) }} />;
}
