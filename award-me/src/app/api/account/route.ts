import { changePassword, checkPassword, checkUsername, createLogin, getUsername } from "@/lib/account";
import { getUserId } from "@/lib/auth";
import { json, sameOrigin } from "@/lib/request";

async function body(req: Request) {
  try {
    const b = (await req.json()) as Record<string, unknown> | null;
    return b && typeof b === "object" ? b : null;
  } catch {
    return null;
  }
}

/** 아이디 만들기: 지금 로그인한 사람(로그인 없이 시작한 주인 포함)에게 아이디·비밀번호를 붙여요. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const uid = await getUserId();
  if (!uid) return json({ error: "먼저 내 시상식으로 들어와 주세요" }, 401);
  const b = await body(req);
  if (!b) return json({ error: "잘못된 요청이에요" }, 400);
  const u = checkUsername(b.username);
  if (!u.ok) return json({ error: u.error, field: "username" }, 400);
  const p = checkPassword(b.password);
  if (!p.ok) return json({ error: p.error, field: "password" }, 400);
  const r = await createLogin(uid, u.value, p.value);
  if (r === "taken") return json({ error: "이미 누가 쓰고 있는 아이디예요. 다른 아이디를 적어주세요", field: "username" }, 409);
  if (r === "exists") return json({ error: "이미 아이디가 있어요", username: await getUsername(uid) }, 409);
  return json({ ok: true, username: u.value }, 201);
}

/** 비밀번호 바꾸기: 로그인된 기기에서만 (비밀번호를 잊었으면 열쇠 링크로 들어와서 바꿀 수 있어요) */
export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return json({ error: "잘못된 요청이에요" }, 403);
  const uid = await getUserId();
  if (!uid) return json({ error: "먼저 내 시상식으로 들어와 주세요" }, 401);
  const b = await body(req);
  const p = checkPassword(b?.password);
  if (!p.ok) return json({ error: p.error, field: "password" }, 400);
  if (!(await changePassword(uid, p.value))) return json({ error: "아직 아이디가 없어요" }, 404);
  return json({ ok: true });
}
