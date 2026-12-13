import { NextResponse, type NextRequest } from "next/server";

// 대표 도메인 하나로 모으기 (colormytree.me 방식).
// www.○○.me, ○○.vercel.app 으로 들어와도 SITE_URL 의 주소로 영구 이동시켜요.
// 그래야 친구들이 복사하는 링크, 인스타 링크 스티커, 카톡 미리보기가 모두 같은 도메인으로 쌓여요.

const SITE = (process.env.SITE_URL || process.env.NEXTAUTH_URL || "").replace(/\/+$/, "");
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function enforce() {
  // Vercel 미리보기 배포(Preview)는 그대로 두고, 실제 서비스(Production)에서만 옮겨요.
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production";
  return process.env.NODE_ENV === "production";
}

export function proxy(req: NextRequest) {
  if (!SITE || !enforce()) return NextResponse.next();
  if (req.method !== "GET" && req.method !== "HEAD") return NextResponse.next();
  let target: URL;
  try {
    target = new URL(SITE);
  } catch {
    return NextResponse.next();
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  if (!host || host === target.host || LOCAL.test(host)) return NextResponse.next();
  const url = new URL(req.nextUrl.pathname + req.nextUrl.search, target);
  return NextResponse.redirect(url, 308);
}

export const config = {
  // 로그인 콜백과 빌드 파일은 건드리지 않아요.
  matcher: ["/((?!api/auth|_next/static|_next/image).*)"],
};
