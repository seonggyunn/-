import type { Metadata } from "next";
import { Banner } from "@/components/Banner";
import { MAX_AWARDS } from "@/lib/catalog";
import { countAllAwards, getCeremonyBySlug } from "@/lib/db";
import { ceremonyFromParams } from "@/lib/route";
import { ceremonyPath, SITE_URL } from "@/lib/site";
import { isUnlocked } from "@/lib/time";
import { GiveFlow } from "./GiveFlow";
import Link from "next/link";
import { Trophy } from "@/components/Trophy";
import { getUserId } from "@/lib/auth";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ year: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  return { title: c ? `${c.name}님에게 상 수여하기` : "시상식을 찾을 수 없어요", robots: { index: false, follow: false } };
}

export default async function GivePage({ params }: P) {
  const { year, slug } = await params;
  const c = await ceremonyFromParams(year, slug, "/give");
  const [count, uid] = await Promise.all([countAllAwards(c.id), getUserId()]);
  const full = count >= MAX_AWARDS;
  // 주인이 자기 수여 페이지를 열면: 상은 친구들이 주는 거라 안내만 해요.
  if (uid === c.ownerId) {
    return (
      <main className="scr">
        <div className="done">
          <Trophy k="crown" m="gold" b="velvet" className="big" />
          <h2>여기는 내 시상식이에요</h2>
          <p>상은 친구들이 주는 거예요.<br />시상식 링크를 친구들에게 보내 보세요!</p>
        </div>
        <div className="acts">
          <Link className="btn hot" href={ceremonyPath(c.year, c.slug)}>내 시상식으로 가기</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="scr">
      <Banner />
      <GiveFlow slug={c.slug} name={c.name} year={c.year} unlocked={isUnlocked(c.year)} full={full} siteUrl={SITE_URL} />
    </main>
  );
}
