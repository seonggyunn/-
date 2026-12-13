import { getUserId } from "@/lib/auth";
import { deleteUser } from "@/lib/db";
import { json, sameOrigin } from "@/lib/request";

/** 탈퇴: 사용자와 그 시상식, 받은 상장을 모두 지워요. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const uid = await getUserId();
  if (!uid) return json({ error: "로그인이 필요해요" }, 401);
  await deleteUser(uid);
  return json({ ok: true });
}
