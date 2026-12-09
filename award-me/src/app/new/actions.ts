"use server";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { createCeremony } from "@/lib/db";
import { seasonYear } from "@/lib/time";
import { validateName } from "@/lib/validate";

export async function openCeremony(_prev: { error: string } | null, form: FormData): Promise<{ error: string } | null> {
  const uid = await getUserId();
  if (!uid) redirect("/");
  const v = validateName(form.get("name"));
  if (!v.ok) return { error: v.error };
  const c = await createCeremony(uid, seasonYear(), v.value);
  redirect(`/a/${c.slug}?welcome=1`);
}
