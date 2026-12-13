import type { MetadataRoute } from "next";

// 첫 화면만 검색에 나오게 하고, 각자의 시상식 페이지는 검색엔진에 올리지 않아요 (페이지마다 noindex 도 붙어 있어요).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/"] } };
}
