// 진열장에 모두에게 보이는 이름(시상식 이름, 보낸 사람 닉네임)에만 쓰는 간단한 비속어 거르기.
// 상장 내용은 주인만 보고 숨길 수 있어서 거르지 않아요.

const WORDS = [
  "시발", "씨발", "씨빨", "시빨", "ㅅㅂ", "ㅆㅂ", "씹", "병신", "븅신", "ㅂㅅ", "좆", "존나", "졸라", "ㅈㄴ",
  "개새", "개색", "새끼", "섹스", "애미", "애비", "느금", "니미", "엠창", "미친년", "미친놈", "지랄", "ㅈㄹ",
  "꺼져", "닥쳐", "fuck", "shit", "bitch", "sex",
  // 한글 자판 그대로 영문으로 친 것 (예: 시발 → tlqkf)
  "tlqkf", "tlqk", "qudtls", "qudtl", "whssk", "whffk", "wlfkf", "rotoRl", "Rjwu", "ekrcu",
  // 소리 나는 대로 영문
  "sibal", "ssibal", "shibal", "byungsin", "jonna", "jiral", "gaesaekki",
];

/** 띄어쓰기·숫자·기호를 넣어 피하는 것까지 잡도록 글자만 남겨요 */
const squash = (s: string) => s.toLowerCase().replace(/[^\p{Script=Hangul}a-z]/gu, "");

const LIST = WORDS.map((w) => w.toLowerCase());

export function hasProfanity(s: string) {
  const t = squash(s);
  return LIST.some((w) => t.includes(w));
}
