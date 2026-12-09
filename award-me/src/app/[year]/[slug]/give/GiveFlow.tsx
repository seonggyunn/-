"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Trophy } from "@/components/Trophy";
import { useToast } from "@/components/useToast";
import { BASES, ITEMS, josa, LIMITS, METALS, PRESETS, type Base, type Kind, type Metal } from "@/lib/catalog";
import { ceremonyPath } from "@/lib/site";

type Draft = { kind: Kind; metal: Metal; base: Base; title: string; touched: boolean; message: string; fromName: string };
const INIT: Draft = { kind: "cup", metal: "gold", base: "wood", title: "", touched: false, message: "", fromName: "" };

export function GiveFlow({ slug, name, year }: { slug: string; name: string; year: number }) {
  const key = `give:${slug}`;
  const home = ceremonyPath(year, slug);
  const [d, setD] = useState<Draft>(INIT);
  const [step, setStep] = useState(1);
  const [tab, setTab] = useState(0);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<null | { title: string; kind: Kind; metal: Metal; base: Base }>(null);
  const [toastNode, toast] = useToast();

  // 실수로 새로고침해도 쓰던 상장이 남아 있게 해요 (이 탭에서만).
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(key);
      if (s) setD({ ...INIT, ...JSON.parse(s) });
    } catch {}
  }, [key]);
  useEffect(() => {
    try {
      if (!done) sessionStorage.setItem(key, JSON.stringify(d));
    } catch {}
  }, [key, d, done]);

  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const preset = ITEMS.find((i) => i.k === d.kind)?.t ?? "";
  const title = d.touched ? d.title : preset;
  const valid = !!(title.trim() && d.message.trim() && d.fromName.trim());
  const go = (s: number) => {
    setStep(s);
    window.scrollTo(0, 0);
  };

  const submit = async () => {
    if (!valid || sending) return;
    setSending(true);
    try {
      const r = await fetch(`/api/a/${slug}/awards`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: d.kind, metal: d.metal, base: d.base, title, message: d.message, fromName: d.fromName }),
      });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) return toast(j.error || "보내지 못했어요. 다시 시도해 주세요");
      try {
        sessionStorage.removeItem(key);
      } catch {}
      setDone({ title: title.trim(), kind: d.kind, metal: d.metal, base: d.base });
      window.scrollTo(0, 0);
    } catch {
      toast("인터넷 연결을 확인하고 다시 시도해 주세요");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <>
        <div className="done">
          <Trophy k={done.kind} m={done.metal} b={done.base} className="big" />
          <h2>{name}님에게<br />‘{done.title}’{josa(done.title)} 수여했어요!</h2>
          <p>트로피가 진열장에 올라갔어요.<br />12월 31일 시상식 날, {name}님이 상장을 열어볼 거예요.</p>
        </div>
        <div className="acts">
          <Link className="btn ghost" href={home}>시상식 보러 가기</Link>
          <Link className="btn hot" href="/">나도 시상식 열기</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}><i style={{ width: `${(step / 3) * 100}%` }} /></div>
      <div className="fb">
        {step === 1 ? (
          <>
            <h2>{name}님에게 줄<br />트로피를 골라주세요</h2>
            <div className="grid">
              {ITEMS.map((it) => (
                <button key={it.k} className={d.kind === it.k ? "opt on" : "opt"} aria-pressed={d.kind === it.k} onClick={() => set({ kind: it.k, touched: false })}>
                  <Trophy k={it.k} m="gold" b="wood" />
                  <span>{it.n}</span>
                </button>
              ))}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h2>예쁘게 꾸며주세요!</h2>
            <div className="pv"><Trophy k={d.kind} m={d.metal} b={d.base} /></div>
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={tab === 0} className={tab === 0 ? "on" : ""} onClick={() => setTab(0)}>꾸미기 1 · 색</button>
              <button role="tab" aria-selected={tab === 1} className={tab === 1 ? "on" : ""} onClick={() => setTab(1)}>꾸미기 2 · 받침대</button>
            </div>
            {tab === 0 ? (
              <div className="grid c4">
                {(Object.keys(METALS) as Metal[]).map((m) => (
                  <button key={m} className={d.metal === m ? "opt on" : "opt"} aria-pressed={d.metal === m} onClick={() => set({ metal: m })}>
                    <Trophy k={d.kind} m={m} b={d.base} />
                    <span>{METALS[m].n}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid">
                {(Object.keys(BASES) as Base[]).map((b) => (
                  <button key={b} className={d.base === b ? "opt on" : "opt"} aria-pressed={d.base === b} onClick={() => set({ base: b })}>
                    <Trophy k={d.kind} m={d.metal} b={b} />
                    <span>{BASES[b].n}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <h2>{name}님에게<br />상장을 수여해 주세요</h2>
            <div className="chips" aria-label="상 이름 추천">
              {PRESETS.map((t) => (
                <button key={t} className={t === title ? "on" : ""} onClick={() => set({ title: t, touched: true })}>{t}</button>
              ))}
            </div>
            <div className="paper">
              <Trophy k={d.kind} m={d.metal} b={d.base} className="corner" />
              <h3>상 장</h3>
              <label htmlFor="fT">상 이름 (최대 {LIMITS.title}자)</label>
              <input id="fT" className="tt" maxLength={LIMITS.title} value={title} placeholder="올해의 ○○상" onChange={(e) => set({ title: e.target.value, touched: true })} />
              <p className="to">받는 사람 · <b>{name}</b></p>
              <label htmlFor="fM">수여 이유</label>
              <textarea id="fM" maxLength={LIMITS.message} value={d.message} placeholder={`위 사람은 ${year}년 한 해 동안…`} onChange={(e) => set({ message: e.target.value })} />
              <div className="cnt">{d.message.length} / {LIMITS.message}</div>
              <label htmlFor="fF">From.</label>
              <input id="fF" maxLength={LIMITS.from} value={d.fromName} placeholder={`닉네임 (최대 ${LIMITS.from}자)`} onChange={(e) => set({ fromName: e.target.value })} />
            </div>
            <div className="info">
              <span aria-hidden="true">ⓘ</span>
              <span>이 시상식은 비공개로, 상 이름과 수여 이유는 {name}님에게만 보여요. 진열장에는 트로피와 닉네임만 보이고, 상장은 12월 31일에 공개돼요.</span>
            </div>
          </>
        )}
      </div>
      <div className="acts">
        {step === 1 ? (
          <Link className="btn back" href={home}>닫기</Link>
        ) : (
          <button className="btn back" onClick={() => go(step - 1)}>이전</button>
        )}
        {step < 3 ? (
          <button className="btn hot" onClick={() => go(step + 1)}>다음</button>
        ) : (
          <button className="btn hot" disabled={!valid || sending} onClick={submit}>{sending ? "보내는 중…" : "상장 수여하기"}</button>
        )}
      </div>
      {toastNode}
    </>
  );
}
