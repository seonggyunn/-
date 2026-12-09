import { getUserId } from "@/lib/auth";
import { getAwardWithOwner, setAwardHidden } from "@/lib/db";
import { json, sameOrigin } from "@/lib/request";
import { daysLeft, isUnlocked } from "@/lib/time";

type Ctx = { params: Promise<{ id: string }> };

/** 상장 내용 읽기: 시상식 주인만, 공개 시각 이후에만 */
export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const uid = await getUserId();
  const a = await getAwardWithOwner(id);
  if (!a || a.hidden) return json({ error: "상장을 찾을 수 없어요" }, 404);
  if (!uid || uid !== a.ownerId) return json({ error: "상장은 시상식 주인만 볼 수 있어요" }, 403);
  if (!isUnlocked(a.year)) return json({ error: "locked", daysLeft: daysLeft(a.year) }, 423);
  return json({
    id: a.id, kind: a.kind, metal: a.metal, base: a.base,
    title: a.title, message: a.message, fromName: a.fromName, createdAt: a.createdAt,
  });
}

/** 숨기기 / 되돌리기: 시상식 주인만 */
export async function PATCH(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const { id } = await ctx.params;
  const uid = await getUserId();
  const a = await getAwardWithOwner(id);
  if (!a) return json({ error: "상장을 찾을 수 없어요" }, 404);
  if (!uid || uid !== a.ownerId) return json({ error: "권한이 없어요" }, 403);
  let hidden: unknown;
  try {
    hidden = ((await req.json()) as { hidden?: unknown }).hidden;
  } catch {
    return json({ error: "잘못된 요청이에요" }, 400);
  }
  if (typeof hidden !== "boolean") return json({ error: "잘못된 요청이에요" }, 400);
  await setAwardHidden(id, hidden);
  return json({ ok: true });
}
