import "server-only";
import { ImageResponse } from "next/og";
import type { Base, Kind, Metal } from "./catalog";
import { trophySvg } from "./trophy";

type T = { kind: Kind; metal: Metal; base: Base };

const trophyUri = (t: T) => "data:image/svg+xml;base64," + Buffer.from(trophySvg(t.kind, t.metal, t.base)).toString("base64");

const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

/** 그림에 들어가는 글자만 담은 구글 폰트 조각을 받아와요. 실패하면 null. */
function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  const key = `${family}|${weight}|${text}`;
  let p = fontCache.get(key);
  if (!p) {
    if (fontCache.size > 200) fontCache.clear();
    p = fetchFont(family, weight, text).then((buf) => {
      if (!buf) fontCache.delete(key); // 실패는 기억하지 않고 다음에 다시 시도
      return buf;
    });
    fontCache.set(key, p);
  }
  return p;
}

async function fetchFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const fam = family.replace(/ /g, "+") + (weight === 400 ? "" : `:wght@${weight}`);
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${fam}&text=${encodeURIComponent(text)}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

async function fonts(display: string, body: string, serif?: string) {
  const [d, b, s] = await Promise.all([
    googleFont("Black Han Sans", 400, display),
    googleFont("Noto Sans KR", 700, body),
    serif ? googleFont("Nanum Myeongjo", 800, serif) : Promise.resolve(null),
  ]);
  const out: { name: string; data: ArrayBuffer; weight: 400 | 700 | 800; style: "normal" }[] = [];
  if (d) out.push({ name: "Display", data: d, weight: 400, style: "normal" });
  if (b) out.push({ name: "Body", data: b, weight: 700, style: "normal" });
  if (s) out.push({ name: "Serif", data: s, weight: 800, style: "normal" });
  return out;
}

const SKY = "linear-gradient(180deg, #16132e 0%, #2a1a35 100%)";
const CURTAIN_L = "linear-gradient(90deg, #5a0a17 0%, #b42638 55%, #6d0f1d 100%)";
const CURTAIN_R = "linear-gradient(90deg, #6d0f1d 0%, #b42638 45%, #5a0a17 100%)";

function Stage({ w, h, curtain, children }: { w: number; h: number; curtain: number; children: React.ReactNode }) {
  return (
    <div style={{ width: w, height: h, display: "flex", flexDirection: "column", alignItems: "center", position: "relative", backgroundImage: SKY, color: "#fff", fontFamily: "Body" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, display: "flex", backgroundImage: "radial-gradient(circle at 50% 0%, rgba(255,226,140,0.38) 0%, rgba(255,226,140,0) 55%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: curtain, height: h, display: "flex", backgroundImage: CURTAIN_L }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: curtain, height: h, display: "flex", backgroundImage: CURTAIN_R }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: Math.round(curtain * 0.4), display: "flex", background: "#8e1b2b", borderBottom: "4px solid #e7b84a" }} />
      {children}
    </div>
  );
}

/** 인스타 스토리용 1080×1920 이미지 */
export async function storyImage(o: { name: string; year: number; count: number; trophies: T[] }) {
  const head = `${o.year} AWARDS`;
  const pill = o.count ? `상장 ${o.count}개 도착!` : "첫 번째 상을 기다리는 중";
  const show = o.trophies.slice(-9);
  const rows = [0, 1, 2].map((r) => Array.from({ length: 3 }, (_, c) => show[r * 3 + c]));
  return new ImageResponse(
    (
      <Stage w={1080} h={1920} curtain={150}>
        <div style={{ display: "flex", marginTop: 150, fontFamily: "Display", fontSize: 56, color: "#f3c43f", letterSpacing: 4 }}>{head}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 118, lineHeight: 1.1, marginTop: 24 }}>{`${o.name}님의`}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 118, lineHeight: 1.1 }}>연말 시상식</div>
        <div style={{ display: "flex", marginTop: 34, fontSize: 46, padding: "14px 40px", borderRadius: 999, background: "rgba(255,255,255,0.14)" }}>{pill}</div>
        <div style={{ display: "flex", flexDirection: "column", width: 760, marginTop: 70, padding: "10px 18px 0", borderRadius: 26, border: "16px solid #74462a", backgroundImage: "linear-gradient(180deg, #3b2418 0%, #24140c 100%)" }}>
          {rows.map((row, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 230, borderBottom: "16px solid #8b5a35" }}>
              {row.map((t, j) =>
                t ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={j} src={trophyUri(t)} width={190} height={190} alt="" />
                ) : (
                  <div key={j} style={{ display: "flex", width: 120, height: 120, marginBottom: 40, marginLeft: 35, marginRight: 35, borderRadius: 999, background: "rgba(255,255,255,0.07)" }} />
                ),
              )}
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", bottom: 130, display: "flex", flexDirection: "column", alignItems: "center", padding: "34px 70px", borderRadius: 40, background: "#ff5a4e" }}>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 64 }}>나에게도 상을 줘!</div>
          <div style={{ display: "flex", fontSize: 36, marginTop: 8 }}>링크를 눌러 트로피를 수여해 주세요</div>
        </div>
      </Stage>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: await fonts(`${head}${o.name}님의연말시상식나에게도상을줘!`, `${pill}링크를눌러트로피를수여해주세요`),
      headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" },
    },
  );
}

/** 시상식이 끝난 뒤 주인이 올리는 결과 이미지 (1080×1920). 상 이름이 들어가서 주인만 만들 수 있어요. */
export async function resultImage(o: { name: string; year: number; total: number; distinct: number; top: { title: string; count: number; kind: Kind }[]; trophies: T[] }) {
  const head = `${o.year} AWARDS`;
  const pill = `상장 ${o.total}개 · ${o.distinct}관왕`;
  const top = o.top.slice(0, 3);
  const show = o.trophies.slice(-5);
  const titles = top.map((t) => t.title + `×${t.count}`).join("");
  return new ImageResponse(
    (
      <Stage w={1080} h={1920} curtain={150}>
        <div style={{ display: "flex", marginTop: 150, fontFamily: "Display", fontSize: 56, color: "#f3c43f", letterSpacing: 4 }}>{head}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 112, lineHeight: 1.1, marginTop: 24 }}>{`${o.name}님의`}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 112, lineHeight: 1.1 }}>시상식 결과</div>
        <div style={{ display: "flex", marginTop: 34, fontSize: 46, padding: "14px 40px", borderRadius: 999, background: "rgba(255,255,255,0.14)" }}>{pill}</div>
        <div style={{ display: "flex", flexDirection: "column", width: 760, marginTop: 60, gap: 22 }}>
          {top.map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, padding: "18px 30px", borderRadius: 28, background: i === 0 ? "#fbf7ec" : "rgba(251,247,236,0.88)", color: "#1d2340" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={trophyUri({ kind: t.kind, metal: i === 0 ? "gold" : i === 1 ? "silver" : "bronze", base: "velvet" })} width={130} height={130} alt="" />
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", fontSize: 28, lineHeight: 1.2, marginBottom: 10, color: "#8a6d1f" }}>{i === 0 ? "가장 많이 받은 상" : `${i + 1}위`}</div>
                <div style={{ display: "flex", fontFamily: "Serif", fontSize: 50, lineHeight: 1.15 }}>{t.title}</div>
              </div>
              <div style={{ display: "flex", fontFamily: "Display", fontSize: 60, color: "#d0313f" }}>{`×${t.count}`}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 10, marginTop: 50, width: 800, height: 170, borderBottom: "16px solid #8b5a35" }}>
          {show.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={trophyUri(t)} width={150} height={150} alt="" />
          ))}
        </div>
        <div style={{ position: "absolute", bottom: 130, display: "flex", flexDirection: "column", alignItems: "center", padding: "34px 70px", borderRadius: 40, background: "#ff5a4e" }}>
          <div style={{ display: "flex", fontFamily: "Display", fontSize: 64 }}>내년엔 너도 받아봐!</div>
          <div style={{ display: "flex", fontSize: 36, marginTop: 8 }}>링크를 눌러 내 시상식을 열어보세요</div>
        </div>
      </Stage>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: await fonts(`${head}${o.name}님의시상식결과×0123456789내년엔너도받아봐!`, `${pill}가장많이받은상위링크를눌러내시상식을열어보세요0123456789`, titles),
      headers: { "Cache-Control": "private, max-age=300" },
    },
  );
}

/** 링크 미리보기(카톡·DM)용 1200×630 이미지 */
export async function linkPreviewImage(o: { title1: string; title2: string; sub: string; trophies: T[] }) {
  const show = o.trophies.slice(-5);
  return new ImageResponse(
    (
      <Stage w={1200} h={630} curtain={100}>
        <div style={{ display: "flex", marginTop: 70, fontFamily: "Display", fontSize: 78, lineHeight: 1.1 }}>{o.title1}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 78, lineHeight: 1.1, color: "#f3c43f" }}>{o.title2}</div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 32, color: "#e8e4f2" }}>{o.sub}</div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 12, marginTop: 26, width: 820, height: 190, borderBottom: "18px solid #8b5a35" }}>
          {show.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={trophyUri(t)} width={160} height={160} alt="" />
          ))}
        </div>
      </Stage>
    ),
    { width: 1200, height: 630, fonts: await fonts(o.title1 + o.title2, o.sub) },
  );
}

export const SAMPLE_TROPHIES: T[] = [
  { kind: "mic", metal: "silver", base: "velvet" },
  { kind: "cutlery", metal: "gold", base: "wood" },
  { kind: "crown", metal: "gold", base: "velvet" },
  { kind: "heart", metal: "rose", base: "marble" },
  { kind: "clock", metal: "bronze", base: "wood" },
];
