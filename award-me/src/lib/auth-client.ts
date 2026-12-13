// 브라우저용 로그인·로그아웃. next-auth/react 대신 같은 요청만 직접 보내서 내려받는 코드를 줄여요 (약 10KB).

async function csrf() {
  const r = await fetch("/api/auth/csrf");
  return ((await r.json()) as { csrfToken: string }).csrfToken;
}

async function post(path: string, fields: Record<string, string>) {
  const r = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "X-Auth-Return-Redirect": "1" },
    body: new URLSearchParams({ ...fields, csrfToken: await csrf(), json: "true" }),
  });
  const j = (await r.json().catch(() => ({}))) as { url?: string };
  return j.url;
}

// 아이디·열쇠를 직접 보내는 방식(로그인 없이 시작, 아이디·비밀번호, 로컬 테스트 로그인)
const CREDENTIALS = new Set(["guest", "id", "dev"]);

/**
 * 카카오·네이버·구글은 해당 로그인 화면으로, 열쇠·아이디·테스트 로그인은 바로 로그인.
 * 아이디·비밀번호가 틀리는 등 실패하면 이동하지 않고 오류 코드("wrong", "locked" 등)를 돌려줘요.
 */
export async function signIn(provider: string, callbackUrl = "/", credentials: Record<string, string> = {}): Promise<string | null> {
  const path = CREDENTIALS.has(provider) ? `/api/auth/callback/${provider}` : `/api/auth/signin/${provider}`;
  const url = await post(path, { callbackUrl, ...credentials });
  if (url && CREDENTIALS.has(provider)) {
    const err = new URL(url, location.origin).searchParams.get("error");
    if (err) return err;
  }
  window.location.replace(url ?? callbackUrl);
  return null;
}

export async function signOut(callbackUrl = "/") {
  await post("/api/auth/signout", { callbackUrl });
  window.location.href = callbackUrl;
}
