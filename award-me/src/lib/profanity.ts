// 비속어·위험 내용 거르기.
// - hasProfanity: 진열장에 모두에게 보이는 이름(시상식 이름, 보낸 사람 닉네임)은 막아요.
// - needsCaution: 주인만 보는 상장 내용은 막지 않고 '주의' 표시만 해서, 공개 때 흐리게 보여줘요.
//   (친구끼리 장난스러운 말이 많아서 가벼운 말(존나·졸라 등)은 표시하지 않아요.)

const WORDS = [
  "시발", "씨발", "씨빨", "시빨", "ㅅㅂ", "ㅆㅂ", "씹", "병신", "븅신", "ㅂㅅ", "좆", "존나", "졸라", "ㅈㄴ",
  "개새", "개색", "새끼", "섹스", "애미", "애비", "느금", "니미", "엠창", "미친년", "미친놈", "지랄", "ㅈㄹ",
  "꺼져", "닥쳐", "fuck", "shit", "bitch", "sex",
  // 한글 자판 그대로 영문으로 친 것 (예: 시발 → tlqkf)
  "tlqkf", "tlqk", "qudtls", "qudtl", "whssk", "whffk", "wlfkf", "rotoRl", "Rjwu", "ekrcu",
  // 소리 나는 대로 영문
  "sibal", "ssibal", "shibal", "byungsin", "jonna", "jiral", "gaesaekki",
  // 자주 쓰는 변형
  "씨이발", "시이발", "시벌", "씨벌", "쉐끼", "새꺄", "개쉐", "싀발", "씨바", "쉬발", "씌발", "ㅄ", "병쉰", "쌔끼", "ㅗㅗ", "fck",
];

/** 상장 내용에서 '주의'로 표시할 심한 말 (욕설·성적인 말·패드립·위협·혐오) */
const HARSH = [
  "시발", "씨발", "씨빨", "시빨", "ㅅㅂ", "ㅆㅂ", "병신", "븅신", "ㅂㅅ", "좆", "개새", "개색", "섹스", "애미", "애비",
  "느금", "니미", "엠창", "미친년", "미친놈", "꺼져", "닥쳐", "fuck", "bitch",
  "tlqkf", "qudtls", "rotoRl", "sibal", "ssibal", "byungsin", "gaesaekki",
  "죽어라", "죽어버", "죽여버", "죽일거", "뒤져", "뒈져", "디져라", "자살해", "패드립", "한남충", "김치녀", "틀딱",
  "역겨워", "토나와", "꼴보기싫", "찐따", "장애인같", "정신병자",
];

// 라틴 글자와 똑같이 생긴 키릴 문자 (예: fuсk 의 с)
const LOOKALIKE: Record<string, string> = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x", к: "k", і: "i", ѕ: "s", ј: "j", ԁ: "d", ս: "u" };
// 욕이 들어 있지만 욕이 아닌 말 (먼저 지우고 검사해요)
const BENIGN = ["시발점", "새끼손가락", "새끼발가락", "애비게일", "니미츠", "졸라맨", "essex", "sussex"];
// 숫자·기호로 바꿔 쓴 영문 (s1bal, f*ck → fck 등)
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i" };

/**
 * 띄어쓰기·숫자·기호·보이지 않는 글자를 넣어 피하는 것까지 잡도록 글자만 남겨요.
 * NFKC: 조합형(자모를 따로 적은 한글)을 합치고, 전각 글자(ｆｕｃｋ)를 보통 글자로 바꿔요.
 */
const squash = (s: string) => {
  let t = s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u115F\u1160\u3164\uFFA0]/g, "")
    .replace(/[а-яёіѕјԁս]/g, (c) => LOOKALIKE[c] ?? c)
    // 영문 사이에 낀 숫자·기호만 글자로 바꿔요 (s1bal → sibal). 한글 옆 숫자는 그대로 지워요.
    .replace(/(?<=[a-z])[013457@$!]+(?=[a-z])/g, (m) => [...m].map((c) => LEET[c] ?? c).join(""))
    .replace(/[^\p{Script=Hangul}a-z]/gu, "");
  for (const b of BENIGN) t = t.split(b).join("");
  return t;
};

// 목록도 검사할 글과 똑같이 정리해요 (NFKC 로 바뀌는 자음 약어 ㅅㅂ·ㅄ 등이 서로 맞게).
const LIST = WORDS.map((w) => squash(w));
const HARSH_LIST = HARSH.map((w) => squash(w));

export function hasProfanity(s: string) {
  const t = squash(s);
  return LIST.some((w) => t.includes(w));
}

// 연락처·계좌·링크: 모르는 사람이 연락처를 남기거나 홍보·사기 링크를 넣는 경우
const PHONE = /01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/;
const ACCOUNT = /\d{3,6}-\d{2,6}-\d{3,8}|\d{11,16}/;
const LINK = /https?:\/\/|www\.|open\.kakao|t\.me\/|bit\.ly|[a-z0-9-]+\.(com|net|kr|me|io|ly|co|xyz|site|link|gg|app|shop)\b/i;
// 메신저 아이디: "카톡 아이디 abcd", "인스타: @abcd" 처럼 아이디라고 밝히거나 : 로 적은 것만 (그냥 "인스타 story" 는 아님)
const HANDLE = /(카톡|카카오톡?|인스타(그램)?|insta(gram)?|라인|텔레(그램)?|디엠|dm)\s*((아이디|id|아디)\s*[:：]?|[:：])\s*@?[a-z0-9._]{4,}/i;
// 홍보: "@abcd 팔로우 ㄱ", "맞팔 @abcd" 처럼 @아이디 바로 옆에 팔로우·디엠 같은 말이 있을 때 (그냥 "@민지 고마워" 는 아님)
const PROMO = /@[a-z0-9._]{3,}[^\n]{0,12}(팔로|맞팔|선팔|follow|구독|놀러와|들어와|디엠|dm)|(팔로|맞팔|선팔|follow|구독|디엠|dm)[^\n]{0,12}@[a-z0-9._]{3,}/i;

/** 상장 제목·이유가 공개 때 흐리게 보여줄 내용인지. 결과 순위에서는 상 이름만 따로 검사해요 (needsCaution(title)). */
export function needsCaution(...texts: string[]) {
  return texts.some((s) => {
    const t = squash(s);
    if (HARSH_LIST.some((w) => t.includes(w))) return true;
    const raw = s.normalize("NFKC");
    return PHONE.test(raw) || ACCOUNT.test(raw.replace(/\s/g, "")) || LINK.test(raw) || HANDLE.test(raw) || PROMO.test(raw);
  });
}
