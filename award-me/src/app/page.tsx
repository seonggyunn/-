import { redirect } from "next/navigation";
import { Banner } from "@/components/Banner";
import { LoginScreen } from "@/components/LoginScreen";
import { enabledProviders, getUserId } from "@/lib/auth";
import { getCeremonyForOwner } from "@/lib/db";
import { seasonYear } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const uid = await getUserId();
  if (uid) {
    const c = await getCeremonyForOwner(uid, seasonYear());
    redirect(c ? `/a/${c.slug}` : "/new");
  }
  const { error } = await searchParams;
  return (
    <main className="scr">
      <Banner />
      <LoginScreen providers={enabledProviders} error={!!error} />
    </main>
  );
}
