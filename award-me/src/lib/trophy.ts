import { BASES, METALS, type Base, type Kind, type Metal } from "./catalog";

function starPath(cx: number, cy: number, R: number, r: number) {
  let p = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r : R;
    p += (i ? "L" : "M") + (cx + q * Math.cos(a)).toFixed(1) + " " + (cy + q * Math.sin(a)).toFixed(1);
  }
  return p + "Z";
}

/**
 * 트로피 SVG 문자열. 그라데이션 id 는 색 이름으로 정해져 있어서
 * 같은 페이지에 여러 개를 그려도 서로 같은 정의를 가리켜요.
 * 입력은 catalog 의 키만 받으므로 사용자 텍스트가 들어가지 않아요.
 */
const memo = new Map<string, string>();

export function trophySvg(k: Kind, m: Metal, b: Base): string {
  const key = `${k}|${m}|${b}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const svg = build(k, m, b);
  memo.set(key, svg);
  return svg;
}

function build(k: Kind, m: Metal, b: Base): string {
  const M = METALS[m]?.c ?? METALS.gold.c;
  const B = BASES[b]?.c ?? BASES.wood.c;
  const mid = `tm-${m}`;
  const bid = `tb-${b}`;
  const f = `url(#${mid})`;
  const S = `stroke="${M[2]}" stroke-width="1.2"`;
  const defs =
    `<defs><linearGradient id="${mid}" x1="0" x2="1"><stop offset="0" stop-color="${M[1]}"/><stop offset=".38" stop-color="${M[0]}"/><stop offset="1" stop-color="${M[2]}"/></linearGradient>` +
    `<linearGradient id="${bid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B[0]}"/><stop offset="1" stop-color="${B[1]}"/></linearGradient></defs>`;
  const foot = `<rect x="46" y="50" width="8" height="14" fill="${f}"/><rect x="38" y="62" width="24" height="9" rx="2" fill="${f}" ${S}/>`;
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return `<circle cx="${(50 + 19 * Math.cos(a)).toFixed(1)}" cy="${(34 + 19 * Math.sin(a)).toFixed(1)}" r="8" fill="${M[1]}" stroke="${M[2]}" stroke-width="1"/>`;
  }).join("");
  const shapes: Record<Kind, string> = {
    cup: `<path d="M31 20C16 19 17 44 38 46M69 20C84 19 83 44 62 46" fill="none" stroke="${M[1]}" stroke-width="5"/><path d="M29 12H71V25C71 44 61 53 50 54C39 53 29 44 29 25Z" fill="${f}" ${S}/><rect x="46" y="53" width="8" height="10" fill="${f}"/><rect x="38" y="62" width="24" height="9" rx="2" fill="${f}" ${S}/><path d="${starPath(50, 29, 9, 4)}" fill="#fff" opacity=".85"/>`,
    star: `${foot}<path d="${starPath(50, 30, 26, 11)}" fill="${f}" ${S}/>`,
    medal: `<path d="M33 4h12l12 34H45z" fill="#3b6fd8"/><path d="M67 4H55L43 38h12z" fill="#e0475a"/><circle cx="50" cy="50" r="19" fill="${f}" ${S}/><circle cx="50" cy="50" r="13" fill="none" stroke="${M[2]}" stroke-width="1.5" opacity=".7"/><path d="M47 44l5-3v18" stroke="${M[2]}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    crown: `<path d="M22 62L18 26l16 16L50 16l16 26 16-16-4 36z" fill="${f}" ${S}/><rect x="22" y="58" width="56" height="11" rx="2" fill="${f}" ${S}/><circle cx="50" cy="63.5" r="3.4" fill="#e0475a"/><circle cx="35" cy="63.5" r="2.6" fill="#3b6fd8"/><circle cx="65" cy="63.5" r="2.6" fill="#22c3b6"/><circle cx="18" cy="26" r="3.2" fill="${M[1]}"/><circle cx="50" cy="16" r="3.6" fill="${M[1]}"/><circle cx="82" cy="26" r="3.2" fill="${M[1]}"/>`,
    mic: `<path d="M44 40h12l-3 31h-6z" fill="${f}" ${S}/><circle cx="50" cy="26" r="15" fill="${f}" ${S}/><path d="M37 21h26M36 27h28M37 33h26M44 13v26M50 12v28M56 13v26" stroke="${M[2]}" stroke-width="1" opacity=".45"/><rect x="42" y="39" width="16" height="4" rx="1" fill="${M[2]}"/>`,
    rosette: `<path d="M41 48l-9 23 8-4 4 6 5-23z" fill="#e0475a"/><path d="M59 48l9 23-8-4-4 6-5-23z" fill="#3b6fd8"/>${petals}<circle cx="50" cy="34" r="15" fill="${f}" ${S}/><path d="${starPath(50, 34, 8, 3.5)}" fill="${M[2]}" opacity=".8"/>`,
    cutlery: `<g transform="rotate(-16 50 44)"><ellipse cx="40" cy="20" rx="8" ry="11" fill="${f}" ${S}/><rect x="37.5" y="29" width="5" height="42" rx="2.5" fill="${f}"/></g><g transform="rotate(16 50 44)"><path d="M53 8v14c0 5 3 7 5 8v41h4V30c2-1 5-3 5-8V8h-2.5v13h-2V8h-3v13h-2V8z" fill="${f}" ${S}/></g>`,
    heart: `${foot}<path d="M50 54C30 40 22 30 26 20c3-8 15-10 24 0 9-10 21-8 24 0 4 10-4 20-24 34z" fill="${f}" ${S}/>`,
    clock: `<path d="M31 63l-5 8M69 63l5 8" stroke="${M[2]}" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="20" r="9" fill="${f}" ${S}/><circle cx="68" cy="20" r="9" fill="${f}" ${S}/><circle cx="50" cy="43" r="24" fill="${f}" ${S}/><circle cx="50" cy="43" r="18" fill="#fffdf6"/><path d="M50 43V31M50 43l9 5" stroke="#333" stroke-width="2.6" stroke-linecap="round"/><circle cx="50" cy="43" r="2.2" fill="#e0475a"/>`,
  };
  const base = `<rect x="33" y="71" width="34" height="7" rx="1.5" fill="${B[0]}"/><rect x="26" y="77" width="48" height="17" rx="2.5" fill="url(#${bid})"/><rect x="40" y="82" width="20" height="7" rx="1" fill="${f}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">${defs}${shapes[k] ?? shapes.cup}${base}</svg>`;
}

