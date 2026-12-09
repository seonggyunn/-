import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Banner } from "@/components/Banner";
import { getUserId } from "@/lib/auth";
import { getCeremonyBySlug, listAwards } from "@/lib/db";
import { daysLeft, isUnlocked } from "@/lib/time";
import { CeremonyView } from "./CeremonyView";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return { title: "시상식을 찾을 수 없어요" };
  const title = `${c.name}님의 ${c.year} 연말 시상식`;
  const description = "트로피와 상장을 수여해 주세요! 12월 31일에 한꺼번에 공개돼요.";
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function CeremonyPage({ params, searchParams }: P) {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  if (!c) notFound();
  const [uid, awards, sp] = await Promise.all([getUserId(), listAwards(c.id), searchParams]);
  const isOwner = uid === c.ownerId;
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
      />
    </main>
  );
}
