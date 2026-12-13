// 브라우저에서만: 로그인 없이 시작한 주인의 "열쇠"를 이 기기에 보관해요.
// 열쇠 링크(/key#열쇠)를 다른 기기에서 열면 같은 시상식 주인으로 들어가요.

const STORE = "am_owner_key";
const SHAPE = /^[A-Za-z0-9_-]{40,64}$/;

export const isKey = (k: string) => SHAPE.test(k);

export function savedKey(): string | null {
  try {
    const k = localStorage.getItem(STORE);
    return k && isKey(k) ? k : null;
  } catch {
    return null;
  }
}

export function saveKey(k: string) {
  try {
    localStorage.setItem(STORE, k);
  } catch {}
}

export function forgetKey() {
  try {
    localStorage.removeItem(STORE);
  } catch {}
}

/** 무작위 32바이트 → 43자 열쇠 */
export function newKey() {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const keyLink = (origin: string, k: string) => `${origin}/key#${k}`;
