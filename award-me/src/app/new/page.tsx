import { redirect } from "next/navigation";
import { Trophy } from "@/components/Trophy";
import { getUserId } from "@/lib/auth";
import { getCeremonyForOwner } from "@/lib/db";
import { ceremonyPath } from "@/lib/site";
import { seasonYear } from "@/lib/time";
import { NewForm } from "./NewForm";
import { clip, LIMITS } from "@/lib/catalog";
import { cleanLine } from "@/lib/validate";

export const dynamic = "force-dynamic";
export const metadata = { title: "내 시상식 열기" };

export default async function NewPage({ searchParams }: { searchParams: Promise<{ name?: string }> }) {
  const uid = await getUserId();
  if (!uid) redirect("/");
  const year = seasonYear();
  const c = await getCeremonyForOwner(uid, year);
  if (c) redirect(ceremonyPath(c.year, c.slug));
  return (
    <main className="scr">
      <div className="login">
        <h1>{year} 연말 시상식</h1>
        <p>친구들이 부를 이름을 정해주세요.<br />‘○○님의 시상식’으로 보여요.</p>
        <Trophy k="crown" m="gold" b="velvet" className="big" />
        <NewForm initial={clip(cleanLine((await searchParams).name ?? ""), LIMITS.name)} />
      </div>
    </main>
  );
}
