import { getUserId } from "@/lib/auth";
import { cleanLine } from "@/lib/validate";
import { clip, LIMITS } from "@/lib/catalog";
import { getAwardWithOwner } from "@/lib/db";
import { certImage } from "@/lib/og";
import { isUnlocked } from "@/lib/time";

/**
 * 공개 후 주인이 상장 한 장을 골라 스토리로 자랑하는 이미지 (1080×1920). 주인만.
 * ?msg=0 수여 이유 빼기, ?from=1 보낸 사람 닉네임 넣기(기본은 가림), ?note= 수상 소감
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const [uid, a] = await Promise.all([getUserId(), getAwardWithOwner(id)]);
  if (!a || a.hidden) return new Response("not found", { status: 404 });
  if (!uid || uid !== a.ownerId) return new Response("forbidden", { status: 403 });
  if (!isUnlocked(a.year)) return new Response("locked", { status: 423 });
  const q = new URL(req.url).searchParams;
  return certImage({
    name: a.ceremonyName,
    year: a.year,
    award: a,
    message: q.get("msg") === "0" ? "" : a.message,
    // 진열장에 익명으로 보낸 상은 닉네임을 넣지 않아요.
    from: q.get("from") === "1" && !a.anon ? a.fromName : "",
    note: clip(cleanLine(q.get("note") ?? ""), LIMITS.note),
  });
}
