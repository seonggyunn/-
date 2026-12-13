import { isBase, isKind, isMetal, len, LIMITS, type Base, type Kind, type Metal } from "./catalog";
import { hasProfanity, needsCaution } from "./profanity";

// 제어문자, 보이지 않는 글자(제로폭·방향 바꿈·한글 채움 문자·점자 빈칸 등)
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u034F\u115F\u1160\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u2800\u3164\uFEFF\uFFA0]/g;
/** 글자나 숫자가 하나는 있어야 해요 (기호·공백만으로 된 이름 막기) */
const hasText = (s: string) => /[\p{L}\p{N}]/u.test(s);

/** 한 줄 텍스트: 제어문자 제거, 줄바꿈과 연속 공백을 한 칸으로 */
export const cleanLine = (v: unknown) => String(v ?? "").replace(CONTROL, "").replace(/\s+/g, " ").trim();
/** 여러 줄 텍스트: 제어문자 제거, 빈 줄은 최대 2개까지 */
export const cleanText = (v: unknown) =>
  String(v ?? "").replace(/\r\n?/g, "\n").replace(CONTROL, "").replace(/\n{3,}/g, "\n\n").trim();

export type AwardInput = {
  kind: Kind; metal: Metal; base: Base; title: string; message: string; fromName: string;
  /** 진열장에는 '익명'으로 (닉네임은 주인에게만) */
  anon: boolean;
  /** 심한 말·연락처·링크가 있어 공개 때 흐리게 보여줄 상장 */
  flagged: boolean;
};

export type AwardField = "trophy" | "title" | "message" | "fromName";

export function validateAward(body: unknown): { ok: true; value: AwardInput } | { ok: false; error: string; field: AwardField } {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!isKind(b.kind) || !isMetal(b.metal) || !isBase(b.base)) return { ok: false, error: "트로피를 다시 골라주세요", field: "trophy" };
  const title = cleanLine(b.title);
  const message = cleanText(b.message);
  const fromName = cleanLine(b.fromName);
  if (!title || len(title) > LIMITS.title) return { ok: false, error: `상 이름은 1~${LIMITS.title}자로 적어주세요`, field: "title" };
  if (!message || len(message) > LIMITS.message) return { ok: false, error: `수여 이유는 1~${LIMITS.message}자로 적어주세요`, field: "message" };
  if (!fromName || len(fromName) > LIMITS.from || !hasText(fromName)) return { ok: false, error: `닉네임은 1~${LIMITS.from}자로 적어주세요`, field: "fromName" };
  if (hasProfanity(fromName)) return { ok: false, error: "닉네임은 진열장에 모두에게 보여요. 비속어 없이 다른 닉네임을 써주세요", field: "fromName" };
  return {
    ok: true,
    value: { kind: b.kind, metal: b.metal, base: b.base, title, message, fromName, anon: b.anon === true, flagged: needsCaution(title, message) },
  };
}

export function validateName(v: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const name = cleanLine(v);
  if (!name || len(name) > LIMITS.name || !hasText(name)) return { ok: false, error: `이름은 1~${LIMITS.name}자로 적어주세요` };
  if (hasProfanity(name)) return { ok: false, error: "시상식 이름은 모두에게 보여요. 비속어 없이 다른 이름을 써주세요" };
  return { ok: true, value: name };
}
