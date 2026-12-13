// 트로피 종류·색·받침대와 입력 길이 제한. 서버와 브라우저가 함께 써요.

export const METALS = {
  gold: { n: "금", c: ["#fff3b0", "#f2c230", "#a8770a"] },
  silver: { n: "은", c: ["#ffffff", "#c7cfda", "#6f7a89"] },
  bronze: { n: "동", c: ["#ffd9b5", "#cd8547", "#7c4419"] },
  rose: { n: "로즈골드", c: ["#ffe4ea", "#ef9db1", "#a94c66"] },
} as const;

export const BASES = {
  wood: { n: "원목", c: ["#b47843", "#6b3d1f"] },
  marble: { n: "대리석", c: ["#f7f5f0", "#b9b2a6"] },
  velvet: { n: "벨벳", c: ["#d2384a", "#76121f"] },
} as const;

export const ITEMS = [
  { k: "cup", n: "우승컵", t: "올해의 MVP상" },
  { k: "star", n: "스타", t: "올해의 인싸상" },
  { k: "medal", n: "금메달", t: "올해의 갓생상" },
  { k: "crown", n: "왕관", t: "올해의 얼굴천재상" },
  { k: "mic", n: "마이크", t: "올해의 리액션상" },
  { k: "rosette", n: "리본 배지", t: "올해의 칭찬상" },
  { k: "cutlery", n: "수저", t: "올해의 밥친구상" },
  { k: "heart", n: "하트", t: "올해의 다정상" },
  { k: "clock", n: "알람시계", t: "올해의 지각왕상" },
] as const;

export const PRESETS = [
  "올해의 밥친구상", "올해의 지각왕상", "올해의 리액션상", "올해의 갓생상",
  "올해의 개그상", "올해의 다정상", "올해의 인싸상", "올해의 얼굴천재상",
  "올해의 MVP상", "올해의 칭찬상", "올해의 TMI상", "올해의 집순이상",
];

export type Kind = (typeof ITEMS)[number]["k"];
export type Metal = keyof typeof METALS;
export type Base = keyof typeof BASES;

export const LIMITS = { name: 8, title: 14, message: 500, from: 8, note: 30 } as const;
/** 시상식 하나에 놓일 수 있는 최대 트로피 수 */
export const MAX_AWARDS = 500;
/** 진열장 한 칸에 보이는 트로피 수 */
export const PER_PAGE = 12;

export const isKind = (v: unknown): v is Kind => ITEMS.some((i) => i.k === v);
// Object.hasOwn: "toString" 같은 객체 기본 이름이 통과하지 않게
export const isMetal = (v: unknown): v is Metal => typeof v === "string" && Object.hasOwn(METALS, v);
export const isBase = (v: unknown): v is Base => typeof v === "string" && Object.hasOwn(BASES, v);

/** 글자 수 (이모지 하나를 한 글자로 셈, DB의 char_length 와 같은 기준) */
export const len = (s: string) => Array.from(s).length;

/** 글자 수 제한에 맞게 자르기 (이모지를 반으로 자르지 않아요) */
export const clip = (s: string, max: number) => (len(s) > max ? Array.from(s).slice(0, max).join("") : s);

/** 마지막 글자 받침에 맞춰 을/를 */
export function josa(word: string) {
  const c = word.charCodeAt(word.length - 1) - 0xac00;
  return c >= 0 && c <= 11171 && c % 28 ? "을" : "를";
}
