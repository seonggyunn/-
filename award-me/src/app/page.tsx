import { redirect } from "next/navigation";
import { Banner } from "@/components/Banner";
import { LoginScreen } from "@/components/LoginScreen";
import { enabledProviders, getUserId } from "@/lib/auth";
import { getCeremonyForOwner, getLatestCeremonyForOwner, totalAwards } from "@/lib/db";
import { clip, LIMITS } from "@/lib/catalog";
import { cleanLine } from "@/lib/validate";
import { ceremonyPath } from "@/lib/site";
import { seasonYear } from "@/lib/time";

export const dynamic = "force-dynamic";

type SP = { error?: string; bye?: string; start?: string; name?: string };

export default async function Home({ searchParams }: { searchParams: Promise<SP> }) {
  const [uid, sp] = await Promise.all([getUserId(), searchParams]);
  // 친구에게 상을 주고 '나도 시상식 열기'로 왔으면, 그때 쓴 닉네임을 이름 칸에 미리 채워요.
  const name = clip(cleanLine(sp.name ?? ""), LIMITS.name);
  const newPath = name ? `/new?name=${encodeURIComponent(name)}` : "/new";
  if (uid) {
    const c = await getCeremonyForOwner(uid, seasonYear());
    if (c) redirect(ceremonyPath(c.year, c.slug));
    // 이번 시즌 시상식이 아직 없으면: 11월 전까지는 지난 시상식으로 (작년 상장을 다시 볼 수 있게), 11월부터는 새로 열기.
    const month = new Date(Date.now() + 9 * 3600_000).getUTCMonth() + 1;
    if (!name && month < 11) {
      const last = await getLatestCeremonyForOwner(uid);
      if (last) redirect(ceremonyPath(last.year, last.slug));
    }
    redirect(newPath);
  }
  const { error, bye } = sp;
  return (
    <main className="scr">
      <Banner />
      <LoginScreen providers={enabledProviders} error={!!error} bye={bye === "1"} autoStart={sp.start === "1" && !error} next={name ? newPath : "/"} total={await totalAwards().catch(() => 0)} />
    </main>
  );
}
