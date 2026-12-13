import "server-only";
import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import { cache } from "react";
import { createHash } from "node:crypto";
import KakaoProvider from "next-auth/providers/kakao";
import NaverProvider from "next-auth/providers/naver";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { upsertUser, userExists } from "./db";
import { verifyLogin } from "./account";
import { SITE_URL } from "./site";

// SITE_URL 만 넣어도 로그인 콜백 주소가 대표 도메인으로 잡히게 해요.
if (!process.env.NEXTAUTH_URL && SITE_URL) process.env.NEXTAUTH_URL = SITE_URL;

/** 로컬 개발에서만 켤 수 있는 테스트 로그인. 운영 빌드(next build/start)에서는 항상 꺼져요. */
export const devLoginEnabled = process.env.NODE_ENV !== "production" && process.env.ENABLE_DEV_LOGIN === "1";

const env = process.env;
export const enabledProviders = {
  kakao: !!(env.KAKAO_CLIENT_ID && env.KAKAO_CLIENT_SECRET),
  naver: !!(env.NAVER_CLIENT_ID && env.NAVER_CLIENT_SECRET),
  google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  dev: devLoginEnabled,
  /** 로그인 없이 시작 (기기에 저장한 열쇠로 주인 확인). 항상 켜져 있어요. */
  guest: true,
};

/** 열쇠 모양: 영문·숫자·-_ 40~64자 (브라우저에서 무작위 32바이트로 만들어요) */
export const GUEST_KEY = /^[A-Za-z0-9_-]{40,64}$/;
export type EnabledProviders = typeof enabledProviders;

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    id: "guest",
    name: "로그인 없이 시작",
    credentials: { key: { label: "열쇠", type: "text" } },
    async authorize(c) {
      const key = String(c?.key ?? "");
      if (!GUEST_KEY.test(key)) return null;
      // 열쇠 자체는 저장하지 않고, 되돌릴 수 없는 해시만 사용자 번호로 써요.
      return { id: createHash("sha256").update(`guest|${key}`).digest("hex") };
    },
  }),
];
// 아이디·비밀번호 (로그인 없이 시작한 뒤 '아이디 만들기'로 저장한 사람)
providers.push(
  CredentialsProvider({
    id: "id",
    name: "아이디로 로그인",
    credentials: { username: { label: "아이디", type: "text" }, password: { label: "비밀번호", type: "password" } },
    async authorize(c, req) {
      const h = (req?.headers ?? {}) as Record<string, string | undefined>;
      const r = await verifyLogin(c?.username, c?.password, h["x-forwarded-for"] ?? h["x-real-ip"]);
      // 오류 문구는 주소에 ?error= 로 붙어 돌아가요 (화면에서 알맞은 안내로 바꿔요).
      if (r === "locked") throw new Error("locked");
      if (r === "wrong") throw new Error("wrong");
      return { id: r };
    },
  }),
);
if (enabledProviders.kakao)
  providers.push(KakaoProvider({ clientId: env.KAKAO_CLIENT_ID!, clientSecret: env.KAKAO_CLIENT_SECRET! }));
if (enabledProviders.naver)
  providers.push(NaverProvider({ clientId: env.NAVER_CLIENT_ID!, clientSecret: env.NAVER_CLIENT_SECRET! }));
if (enabledProviders.google)
  providers.push(GoogleProvider({ clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! }));
if (devLoginEnabled)
  providers.push(
    CredentialsProvider({
      id: "dev",
      name: "테스트 로그인",
      credentials: { name: { label: "이름", type: "text" } },
      async authorize(c) {
        const n = String(c?.name || "tester").replace(/[^a-z0-9-]/gi, "").slice(0, 20) || "tester";
        return { id: n };
      },
    }),
  );

export const authOptions: NextAuthOptions = {
  providers,
  secret: env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 90 },
  pages: { signIn: "/", error: "/" },
  callbacks: {
    // 로그인 뒤 이동은 우리 사이트 안으로만. 주소 모양이 이상해도 오류 대신 첫 화면으로 보내요.
    async redirect({ url, baseUrl }) {
      try {
        if (url.startsWith("/") && !url.startsWith("//")) return `${baseUrl}${url}`;
        if (new URL(url).origin === new URL(baseUrl).origin) return url;
      } catch {}
      return baseUrl;
    },
    async jwt({ token, account, user }) {
      // 아이디로 로그인: 이미 내부 사용자 id 라서 그대로 써요.
      if (account?.provider === "id" && user?.id) {
        token.uid = user.id;
        return token;
      }
      if (account) {
        // 카카오/네이버/구글이 주는 고유번호만 써서 내부 사용자 id 를 만들어요. 이름·이메일·사진은 버려요.
        token.uid = await upsertUser(account.provider, account.providerAccountId);
        delete token.name;
        delete token.email;
        delete token.picture;
      }
      return token;
    },
    async session({ session, token }) {
      return { expires: session.expires, user: { id: (token.uid as string) ?? null } } as typeof session;
    },
  },
};

/** 로그인한 사용자의 내부 id. 탈퇴했거나 로그인하지 않았으면 null */
export const getUserId = cache(async (): Promise<string | null> => {
  const s = await getServerSession(authOptions);
  const id = (s?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  return (await userExists(id)) ? id : null;
});
