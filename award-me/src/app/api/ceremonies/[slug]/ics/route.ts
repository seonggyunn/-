import { getCeremonyBySlug } from "@/lib/db";
import { ceremonyPath, SITE_URL } from "@/lib/site";
import { unlockAt } from "@/lib/time";

/** 일정 파일 규칙: 한 줄은 75바이트까지, 넘으면 줄을 바꾸고 다음 줄 앞에 공백 하나 (한글을 반으로 자르지 않게) */
function fold(line: string) {
  const enc = new TextEncoder();
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    const limit = out.length ? 74 : 75; // 이어지는 줄은 앞 공백 1바이트
    if (enc.encode(cur + ch).length > limit) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

/** 12월 31일 공개 알림: 휴대폰 캘린더에 넣는 일정 파일 (.ics) */
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const c = await getCeremonyBySlug(slug);
  if (!c) return new Response("not found", { status: 404 });
  const at = unlockAt(c.year);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const url = `${SITE_URL || new URL(req.url).origin}${ceremonyPath(c.year, c.slug)}`;
  // 일정 파일 규칙: 쉼표·세미콜론·역슬래시는 앞에 \ 를 붙여요.
  const esc = (s: string) => s.replace(/([\\,;])/g, "\\$1").replace(/\n/g, "\\n");
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//award-me//ko",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${c.slug}-${c.year}@award-me`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(at)}`,
    `DTEND:${stamp(new Date(at.getTime() + 30 * 60_000))}`,
    `SUMMARY:${esc(`🏆 ${c.name}님의 ${c.year} 연말 시상식 공개!`)}`,
    `DESCRIPTION:${esc(`친구들이 보낸 상장이 공개됐어요. ${url}`)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc("시상식 상장이 공개됐어요!")}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n") + "\r\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="award-${c.year}.ics"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
