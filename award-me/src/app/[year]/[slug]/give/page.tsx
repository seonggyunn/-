import type { Metadata } from "next";
import { Banner } from "@/components/Banner";
import { MAX_AWARDS } from "@/lib/catalog";
import { countAllAwards, getCeremonyBySlug } from "@/lib/db";
import { ceremonyFromParams } from "@/lib/route";
import { SITE_URL } from "@/lib/site";
import { isUnlocked } from "@/lib/time";
import { GiveFlow } from "./GiveFlow";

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
  const full = (await countAllAwards(c.id)) >= MAX_AWARDS;
  return (
    <main className="scr">
      <Banner />
      <GiveFlow slug={c.slug} name={c.name} year={c.year} unlocked={isUnlocked(c.year)} full={full} siteUrl={SITE_URL} />
    </main>
  );
}
