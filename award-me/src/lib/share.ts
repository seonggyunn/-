// 브라우저에서만 쓰는 공유·복사 도우미

function legacyCopy(text: string) {
  try {
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function copyText(text: string) {
  const ok = await navigator.clipboard?.writeText(text).then(() => true, () => false);
  return !!ok || legacyCopy(text);
}

/** 휴대폰 공유창(카톡·DM 등)을 열고, 안 되면 링크를 복사해요. */
export async function shareLink(url: string, title: string, text: string): Promise<"shared" | "aborted" | "copied" | "failed"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "aborted";
    }
  }
  return (await copyText(url)) ? "copied" : "failed";
}

/**
 * 주인 재방문 알림: 지난번에 마지막으로 본 트로피 뒤로 몇 개가 새로 왔는지.
 * 개수만 비교하면 숨긴 만큼 새 상을 놓쳐서, 마지막으로 본 트로피 id 를 기억해요.
 */
export function newSince(slug: string, awards: { id: string }[]): number {
  try {
    const raw = localStorage.getItem(`seen:${slug}`);
    if (raw === null) return 0;
    const v = JSON.parse(raw) as { last?: string; n?: number } | number;
    if (typeof v === "number") return Math.max(0, awards.length - v);
    const i = v.last ? awards.findIndex((a) => a.id === v.last) : -1;
    if (i >= 0) return awards.length - i - 1;
    return Math.max(0, awards.length - (v.n ?? awards.length));
  } catch {
    return 0;
  }
}
export function markSeen(slug: string, awards: { id: string }[]) {
  try {
    localStorage.setItem(`seen:${slug}`, JSON.stringify({ last: awards.at(-1)?.id ?? "", n: awards.length }));
  } catch {}
}

/** 이 브라우저에서 내가 준 트로피 id 목록 (로그인 없이 ‘내가 준 상’ 표시용) */
export function givenIds(slug: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(`given:${slug}`) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function rememberGiven(slug: string, id: string) {
  try {
    localStorage.setItem(`given:${slug}`, JSON.stringify([...givenIds(slug), id].slice(-50)));
  } catch {}
}
