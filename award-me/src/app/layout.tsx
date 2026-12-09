import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Nanum_Myeongjo } from "next/font/google";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

// 제목·상장 글꼴만 우리 서버에서 내려줘요 (외부 CSS 요청 없음, 필요한 글자 조각만 받음).
// 본문은 휴대폰 기본 한글 글꼴(애플 SD 산돌고딕 Neo, 본고딕 등)을 써서 내려받을 게 없어요.
const display = Black_Han_Sans({ weight: "400", display: "swap", preload: false, variable: "--font-display", fallback: ["sans-serif"] });
const serif = Nanum_Myeongjo({ weight: ["700", "800"], display: "swap", preload: false, variable: "--font-serif", fallback: ["serif"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL || "http://localhost:3000"),
  title: "올해 나에게 상을 줘! · 연말 시상식",
  description: "친구들이 트로피와 상장을 수여해 주는 연말 시상식. 12월 31일에 한꺼번에 공개돼요.",
  openGraph: { type: "website", locale: "ko_KR", siteName: "어워드미" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1c1e2c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${display.variable} ${serif.variable}`}>
      <body>
        <div className="app">{children}</div>
      </body>
    </html>
  );
}
