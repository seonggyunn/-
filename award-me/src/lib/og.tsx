import "server-only";
import { ImageResponse } from "next/og";
import type { Base, Kind, Metal } from "./catalog";
import { rankLabel, rankMetal, type Ranked } from "./summary";
import { trophySvg } from "./trophy";
import { SITE_URL } from "./site";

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

/** 이름 길이에 맞춰 큰 제목 글자 크기를 줄여요 (가운데 무대 폭 780px 안에 들어가게). */
const titleSize = (text: string, max: number) => Math.min(max, Math.floor(760 / Math.max(1, Array.from(text).length)));

// 인스타 스토리는 위아래 약 250px 를 프로필·답장창이 가려요. 중요한 글자는 그 안쪽에 둬요.
const SAFE_TOP = 250;
const SAFE_BOTTOM = 260;

/** 이미지에 적는 서비스 주소 (사칭·비슷한 사이트와 구별되게). SITE_URL 이 없으면 비워요. */
const HOST = (() => {
  try {
    return SITE_URL ? new URL(SITE_URL).host : "";
  } catch {
    return "";
  }
})();

/** 아래쪽 빨간 버튼: 큰 글씨 + 작은 설명 + 서비스 주소 */
function Cta({ big, small }: { big: string; small: string }) {
  return (
    <div style={{ position: "absolute", bottom: SAFE_BOTTOM, display: "flex", flexDirection: "column", alignItems: "center", padding: "30px 64px", borderRadius: 40, background: "#ff5a4e" }}>
      <div style={{ display: "flex", fontFamily: "Display", fontSize: 60 }}>{big}</div>
      <div style={{ display: "flex", fontSize: 34, marginTop: 6 }}>{small}</div>
      {HOST ? <div style={{ display: "flex", fontSize: 28, marginTop: 8, color: "#ffe2dc" }}>{HOST}</div> : null}
    </div>
  );
}

/** 인스타 스토리용 1080×1920 이미지 */
export async function storyImage(o: { name: string; year: number; count: number; trophies: T[] }) {
  const head = `${o.year} AWARDS`;
  const line1 = `${o.name}님의`;
  const pill = o.count ? `상장 ${o.count}개 도착!` : "첫 번째 상을 기다리는 중";
  const show = o.trophies.slice(-9);
  const rows = [0, 1, 2].map((r) => Array.from({ length: 3 }, (_, c) => show[r * 3 + c]));
  const big = titleSize(line1, 108);
  return new ImageResponse(
    (
      <Stage w={1080} h={1920} curtain={150}>
        <div style={{ display: "flex", marginTop: SAFE_TOP - 10, fontFamily: "Display", fontSize: 52, color: "#f3c43f", letterSpacing: 4 }}>{head}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: big, lineHeight: 1.1, marginTop: 18 }}>{line1}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 108, lineHeight: 1.1 }}>연말 시상식</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 44, padding: "12px 38px", borderRadius: 999, background: "rgba(255,255,255,0.14)" }}>{pill}</div>
        <div style={{ display: "flex", flexDirection: "column", width: 720, marginTop: 44, padding: "8px 16px 0", borderRadius: 26, border: "16px solid #74462a", backgroundImage: "linear-gradient(180deg, #3b2418 0%, #24140c 100%)" }}>
          {rows.map((row, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 200, borderBottom: "14px solid #8b5a35" }}>
              {row.map((t, j) =>
                t ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={j} src={trophyUri(t)} width={168} height={168} alt="" />
                ) : (
                  <div key={j} style={{ display: "flex", width: 110, height: 110, marginBottom: 34, marginLeft: 29, marginRight: 29, borderRadius: 999, background: "rgba(255,255,255,0.07)" }} />
                ),
              )}
            </div>
          ))}
        </div>
        <Cta big="나에게도 상을 줘!" small="링크를 눌러 트로피를 수여해 주세요" />
      </Stage>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: await fonts(`${head}${line1}연말시상식나에게도상을줘!`, `${pill}링크를눌러트로피를수여해주세요${HOST}`),
      headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" },
    },
  );
}

/** 시상식이 끝난 뒤 주인이 올리는 결과 이미지 (1080×1920). 상 이름이 들어가서 주인만 만들 수 있어요. */
export async function resultImage(o: { name: string; year: number; total: number; distinct: number; top: Ranked[]; trophies: T[] }) {
  const head = `${o.year} AWARDS`;
  const line1 = `${o.name}님의`;
  const pill = `상장 ${o.total}개 · ${o.distinct}관왕`;
  const top = o.top.slice(0, 3);
  const show = o.trophies.slice(-5);
  const labels = top.map(rankLabel);
  const big = titleSize(line1, 104);
  return new ImageResponse(
    (
      <Stage w={1080} h={1920} curtain={150}>
        <div style={{ display: "flex", marginTop: SAFE_TOP - 10, fontFamily: "Display", fontSize: 52, color: "#f3c43f", letterSpacing: 4 }}>{head}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: big, lineHeight: 1.1, marginTop: 18 }}>{line1}</div>
        <div style={{ display: "flex", fontFamily: "Display", fontSize: 104, lineHeight: 1.1 }}>시상식 결과</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 44, padding: "12px 38px", borderRadius: 999, background: "rgba(255,255,255,0.14)" }}>{pill}</div>
        <div style={{ display: "flex", flexDirection: "column", width: 760, marginTop: 44, gap: 20 }}>
          {top.map((t, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, padding: "16px 28px", borderRadius: 28, background: t.rank === 1 ? "#fbf7ec" : "rgba(251,247,236,0.88)", color: "#1d2340" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={trophyUri({ kind: t.kind, metal: rankMetal(t.rank), base: "velvet" })} width={120} height={120} alt="" />
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", fontSize: 28, lineHeight: 1.2, marginBottom: 10, color: "#8a6d1f" }}>{labels[i]}</div>
                <div style={{ display: "flex", fontFamily: "Serif", fontSize: Array.from(t.title).length > 10 ? 40 : 48, lineHeight: 1.15 }}>{t.title}</div>
              </div>
              <div style={{ display: "flex", fontFamily: "Display", fontSize: 58, color: "#d0313f" }}>{`×${t.count}`}</div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 10, marginTop: 36, width: 760, height: 150, borderBottom: "14px solid #8b5a35" }}>
          {show.map((t, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={trophyUri(t)} width={132} height={132} alt="" />
          ))}
        </div>
        <Cta big="내년엔 너도 받아봐!" small="링크를 눌러 내 시상식을 열어보세요" />
      </Stage>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: await fonts(`${head}${line1}시상식결과×0123456789내년엔너도받아봐!`, `${pill}${labels.join("")}링크를눌러내시상식을열어보세요0123456789${HOST}`, top.map((t) => t.title).join("")),
      headers: { "Cache-Control": "private, max-age=300" },
    },
  );
}

/** 긴 수여 이유를 그림에 들어갈 만큼 줄여요 (빈 줄 정리, 최대 글자 수, 줄 수) */
function shortMessage(s: string, maxChars = 150, maxLines = 6) {
  let lines = s.replace(/\n{2,}/g, "\n").split("\n");
  let cut = lines.length > maxLines;
  lines = lines.slice(0, maxLines);
  let out = lines.join("\n");
  if (Array.from(out).length > maxChars) {
    out = Array.from(out).slice(0, maxChars).join("").trimEnd();
    cut = true;
  }
  return cut ? `${out}…` : out;
}

/**
 * 공개 후 주인이 상장 한 장을 골라 자랑하는 이미지 (1080×1920). 주인만 만들 수 있어요.
 * 보낸 사람 닉네임은 기본으로 가리고, 주인이 고르면 넣어요.
 */
export async function certImage(o: { name: string; year: number; award: T & { title: string }; message: string; from: string; note: string }) {
  const head = `${o.year} AWARDS`;
  // 수상 소감이 있으면 아래 공간이 줄어서 이유를 더 짧게 줄여요 (아래 버튼에 가리지 않게).
  const msg = o.message ? (o.note ? shortMessage(o.message, 100, 4) : shortMessage(o.message, 150, 6)) : "";
  const msgSize = Array.from(msg).length > 90 ? 36 : 40;
  const titleSz = Array.from(o.award.title).length > 10 ? 64 : 76;
  return new ImageResponse(
    (
      <Stage w={1080} h={1920} curtain={110}>
        <div style={{ display: "flex", marginTop: SAFE_TOP - 10, fontFamily: "Display", fontSize: 52, color: "#f3c43f", letterSpacing: 4 }}>{head}</div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "relative", width: 820, marginTop: 60, padding: "60px 56px 40px", borderRadius: 28, background: "#fbf7ec", color: "#1d2340", border: "6px solid #c8a24a", boxShadow: "inset 0 0 0 10px #fbf7ec, inset 0 0 0 12px #e2cc8c" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={trophyUri(o.award)} width={170} height={170} alt="" style={{ position: "absolute", right: -20, top: -96 }} />
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: 64, letterSpacing: 24 }}>상장</div>
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: titleSz, marginTop: 26, textAlign: "center", wordBreak: "break-all" }}>{o.award.title}</div>
          <div style={{ display: "flex", fontSize: 34, marginTop: 18, color: "#4b5070" }}>{`받는 사람 · ${o.name}`}</div>
          {msg ? (
            <div style={{ display: "flex", fontFamily: "Serif", fontSize: msgSize, lineHeight: 1.55, marginTop: 30, whiteSpace: "pre-wrap", wordBreak: "break-all", width: "100%" }}>{msg}</div>
          ) : null}
          <div style={{ display: "flex", alignSelf: "flex-end", fontFamily: "Serif", fontSize: 38, marginTop: 30 }}>{o.from ? `From. ${o.from}` : "From. 친구"}</div>
        </div>
        {o.note ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 32, maxWidth: 820, padding: "18px 40px", borderRadius: 30, background: "rgba(255,255,255,0.14)" }}>
            <div style={{ display: "flex", fontSize: 28, color: "#ffd78a" }}>수상 소감</div>
            <div style={{ display: "flex", fontSize: 40, marginTop: 6, textAlign: "center", wordBreak: "break-all" }}>{`“${o.note}”`}</div>
          </div>
        ) : null}
        <Cta big="나도 상 받고 싶다면?" small="링크를 눌러 내 시상식을 열어보세요" />
      </Stage>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: await fonts(
        `${head}나도상받고싶다면?`,
        `받는사람·${o.name}수상소감“”${o.note}링크를눌러내시상식을열어보세요${HOST}`,
        `상장${o.award.title}${msg}From.${o.from}친구`,
      ),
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
