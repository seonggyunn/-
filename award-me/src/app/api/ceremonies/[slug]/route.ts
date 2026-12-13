import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, renameCeremony } from "@/lib/db";
import { json, sameOrigin } from "@/lib/request";
import { validateName } from "@/lib/validate";

/** 시상식 이름 바꾸기: 주인만. 링크와 받은 상은 그대로예요. */
export async function PATCH(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return json({ error: "시상식을 찾을 수 없어요" }, 404);
  const uid = await getUserId();
  if (!uid || uid !== c.ownerId) return json({ error: "권한이 없어요" }, 403);
  let body: { name?: unknown } | null;
  try {
    body = await req.json();
  } catch {
    return json({ error: "잘못된 요청이에요" }, 400);
  }
  const v = validateName(body?.name);
  if (!v.ok) return json({ error: v.error }, 400);
  await renameCeremony(c.id, v.value);
  return json({ ok: true, name: v.value });
}
