import { getUserId } from "@/lib/auth";
import { blockSender, getAwardWithOwner, unblockSender } from "@/lib/db";
import { json, sameOrigin } from "@/lib/request";

type Ctx = { params: Promise<{ id: string }> };

/** 주인만: 이 상장을 보낸 사람(브라우저)의 상을 모두 숨기고, 앞으로 보내는 상도 진열장에 올리지 않아요. */
export async function POST(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const { id } = await ctx.params;
  const [uid, a] = await Promise.all([getUserId(), getAwardWithOwner(id)]);
  if (!a) return json({ error: "상장을 찾을 수 없어요" }, 404);
  if (!uid || uid !== a.ownerId) return json({ error: "권한이 없어요" }, 403);
  const hidden = await blockSender(a.ceremonyId, a.id);
  return json({ ok: true, hidden });
}

/** 차단 되돌리기: 차단을 풀고, 차단할 때 숨긴 상장(hidden)을 다시 보이게 해요. */
export async function DELETE(req: Request, ctx: Ctx) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const { id } = await ctx.params;
  const [uid, a] = await Promise.all([getUserId(), getAwardWithOwner(id)]);
  if (!a) return json({ error: "상장을 찾을 수 없어요" }, 404);
  if (!uid || uid !== a.ownerId) return json({ error: "권한이 없어요" }, 403);
  let ids: unknown;
  try {
    ids = ((await req.json()) as { hidden?: unknown }).hidden;
  } catch {
    return json({ error: "잘못된 요청이에요" }, 400);
  }
  if (!Array.isArray(ids) || !ids.every((x) => typeof x === "string")) return json({ error: "잘못된 요청이에요" }, 400);
  await unblockSender(a.ceremonyId, a.id, ids as string[]);
  return json({ ok: true });
}
