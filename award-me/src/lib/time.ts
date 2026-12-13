// 시상식 시즌과 공개 시각. 모두 한국 시간(KST) 기준이에요.

const KST_OFFSET = 9 * 60 * 60 * 1000;

function kst(d: Date) {
  const k = new Date(d.getTime() + KST_OFFSET);
  return { y: k.getUTCFullYear(), m: k.getUTCMonth() + 1 };
}

/** 지금이 몇 년도 시상식 시즌인지. 1월까지는 지난해 시상식으로 쳐요. */
export function seasonYear(now = new Date()) {
  const { y, m } = kst(now);
  return m === 1 ? y - 1 : y;
}

/** 상장이 공개되는 시각: 그해 12월 31일 0시(KST). 테스트용으로 UNLOCK_AT 환경변수로 바꿀 수 있어요. */
export function unlockAt(year: number) {
  const override = process.env.UNLOCK_AT;
  if (override) {
    const t = new Date(override);
    if (!Number.isNaN(t.getTime())) return t;
  }
  return new Date(`${year}-12-31T00:00:00+09:00`);
}

export function isUnlocked(year: number, now = Date.now()) {
  return now >= unlockAt(year).getTime();
}

/** 공개까지 남은 날 (D-day). 공개 뒤에는 0 */
export function daysLeft(year: number, now = Date.now()) {
  const ms = unlockAt(year).getTime() - now;
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}
