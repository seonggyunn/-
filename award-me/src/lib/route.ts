import "server-only";
import { notFound, permanentRedirect } from "next/navigation";
import { getCeremonyBySlug } from "./db";
import { ceremonyPath } from "./site";

/** /{연도}/{아이디} 주소에서 시상식을 찾아요. 연도가 틀리면 맞는 주소로 옮기고, 없으면 404. */
export async function ceremonyFromParams(year: string, slug: string, suffix = "") {
  const c = await getCeremonyBySlug(slug);
  if (!c || !/^\d{4}$/.test(year)) notFound();
  if (Number(year) !== c.year) permanentRedirect(ceremonyPath(c.year, c.slug) + suffix);
  return c;
}
