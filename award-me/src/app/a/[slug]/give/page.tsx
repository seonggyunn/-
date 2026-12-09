import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Banner } from "@/components/Banner";
import { getCeremonyBySlug } from "@/lib/db";
import { GiveFlow } from "./GiveFlow";

export const dynamic = "force-dynamic";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  return { title: c ? `${c.name}님에게 상 수여하기` : "시상식을 찾을 수 없어요", robots: { index: false } };
}

export default async function GivePage({ params }: P) {
  const { slug } = await params;
  const c = await getCeremonyBySlug(slug);
  if (!c) notFound();
  return (
    <main className="scr">
      <Banner />
      <GiveFlow slug={c.slug} name={c.name} year={c.year} />
    </main>
  );
}
