import type { Metadata } from "next";
import { Banner } from "@/components/Banner";
import { getUserId } from "@/lib/auth";
import { getAccountInfo } from "@/lib/account";
import { MAX_AWARDS } from "@/lib/catalog";
import { countAllAwards, getCeremonyBySlug, listAwards } from "@/lib/db";
import { ceremonyFromParams } from "@/lib/route";
import { ceremonyPath, SITE_URL } from "@/lib/site";
import { daysLeft, isUnlocked } from "@/lib/time";
import { CeremonyView } from "./CeremonyView";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ year: string; slug: string }>; searchParams: Promise<{ welcome?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return { title: "시상식을 찾을 수 없어요" };
  const title = `${c.name}님의 ${c.year} 연말 시상식`;
  const description = isUnlocked(c.year)
    ? "시상식이 열렸어요! 지금 상을 주면 바로 전달돼요."
    : "트로피와 상장을 수여해 주세요! 12월 31일에 한꺼번에 공개돼요.";
  const url = ceremonyPath(c.year, c.slug);
  return {
    title,
    description,
    alternates: { canonical: url },
    // 개인 시상식은 검색엔진에 올리지 않아요. 링크 미리보기(og)는 그대로 나와요.
    robots: { index: false, follow: false },
    openGraph: { title, description, url, type: "website", siteName: "어워드미", locale: "ko_KR" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CeremonyPage({ params, searchParams }: P) {
  const { year, slug } = await params;
  const c = await ceremonyFromParams(year, slug);
  const [uid, publicAwards, sp, all] = await Promise.all([getUserId(), listAwards(c.id), searchParams, countAllAwards(c.id)]);
  const isOwner = uid === c.ownerId;
  // 익명으로 보낸 상의 닉네임은 주인에게만 보여요 (같은 요청 안이라 DB 는 다시 읽지 않아요).
  const awards = isOwner ? await listAwards(c.id, true) : publicAwards;
  const account = isOwner && uid ? await getAccountInfo(uid) : undefined;
  return (
    <main className="scr">
      <Banner />
      <CeremonyView
        slug={c.slug}
        name={c.name}
        year={c.year}
        awards={awards}
        isOwner={isOwner}
        loggedIn={!!uid}
        unlocked={isUnlocked(c.year)}
        days={daysLeft(c.year)}
        welcome={isOwner && sp.welcome === "1"}
        siteUrl={SITE_URL}
        full={all >= MAX_AWARDS}
        account={account}
      />
    </main>
  );
}
