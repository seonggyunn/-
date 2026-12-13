// 서비스 대표 주소. 공유 링크·링크 미리보기·로그인 콜백이 모두 이 주소를 써요.
// colormytree.me 처럼 짧은 전용 도메인 하나만 쓰고, 다른 주소(www, *.vercel.app)는 여기로 보내요.

/** 예: https://sangjwo.me (끝에 / 없이). 비어 있으면 들어온 주소를 그대로 써요. */
export const SITE_URL = (process.env.SITE_URL || process.env.NEXTAUTH_URL || "").replace(/\/+$/, "");

/** 시상식 주소: /{연도}/{아이디} */
export const ceremonyPath = (year: number, slug: string) => `/${year}/${slug}`;
