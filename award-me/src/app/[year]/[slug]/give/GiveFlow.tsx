"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Trophy } from "@/components/Trophy";
import { useToast } from "@/components/useToast";
import { BASES, clip, ITEMS, josa, len, LIMITS, METALS, PRESETS, type Base, type Kind, type Metal } from "@/lib/catalog";
import { rememberGiven, shareLink } from "@/lib/share";
import { ceremonyPath } from "@/lib/site";

type Draft = { kind: Kind; metal: Metal; base: Base; title: string; touched: boolean; message: string; fromName: string; anon: boolean };
type Field = "title" | "message" | "fromName";
const INIT: Draft = { kind: "cup", metal: "gold", base: "wood", title: "", touched: false, message: "", fromName: "", anon: false };
const STEP_NAMES = ["트로피 고르기", "꾸미기", "상장 쓰기"];

type Props = { slug: string; name: string; year: number; unlocked: boolean; full: boolean; siteUrl: string };

export function GiveFlow({ slug, name, year, unlocked, full, siteUrl }: Props) {
  const key = `give:${slug}`;
  const home = ceremonyPath(year, slug);
  const [d, setD] = useState<Draft>(INIT);
  const [step, setStep] = useState(1);
  const [tab, setTab] = useState(0);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [done, setDone] = useState<null | { title: string; kind: Kind; metal: Metal; base: Base; fromName: string }>(null);
  const [toastNode, toast] = useToast();
  // 저장해 둔 초안을 다 불러온 뒤에만 저장해요 (불러오기 전에 빈 초안으로 덮어쓰지 않게).
  const [ready, setReady] = useState(false);
  const doneRef = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const fields = { title: useRef<HTMLInputElement>(null), message: useRef<HTMLTextAreaElement>(null), fromName: useRef<HTMLInputElement>(null) };
  // 사람에게는 보이지 않는 칸. 자동 프로그램이 채우면 서버가 저장하지 않아요.
  const trap = useRef<HTMLInputElement>(null);

  // 새로고침하거나 인스타 앱을 오갔다 와도 쓰던 상장과 단계가 남아 있어요 (이 탭에서만).
  useEffect(() => {
    try {
      const s = sessionStorage.getItem(key);
      if (s) setD({ ...INIT, ...JSON.parse(s) });
    } catch {}
    const st = (history.state as { giveStep?: number } | null)?.giveStep;
    if (st && st >= 1 && st <= 3) setStep(st);
    else history.replaceState({ ...history.state, giveStep: 1 }, "");
    setReady(true);

    // 휴대폰 뒤로가기 = 이전 단계. 다 보낸 뒤 뒤로가기는 최신 진열장으로.
    const onPop = (e: PopStateEvent) => {
      if (doneRef.current) {
        // Next.js 의 뒤로가기 처리와 겹치지 않게, 진열장으로 새로 들어가요 (방금 준 트로피까지 보이게).
        window.location.replace(home);
        return;
      }
      const s = (e.state as { giveStep?: number } | null)?.giveStep;
      if (s) setStep(s);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, [key, home]);

  useEffect(() => {
    if (!ready || done) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(d));
    } catch {}
  }, [key, d, done, ready]);

  // 단계가 바뀌면 제목으로 포커스를 옮겨서 화면 읽기 프로그램이 새 단계를 읽게 해요.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, done]);

  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const preset = ITEMS.find((i) => i.k === d.kind)?.t ?? "";
  const title = d.touched ? d.title : preset;

  const next = () => {
    history.pushState({ ...history.state, giveStep: step + 1 }, "");
    setStep(step + 1);
  };
  const prev = () => history.back();

  const check = (): Partial<Record<Field, string>> => {
    const e: Partial<Record<Field, string>> = {};
    if (!title.trim()) e.title = "상 이름을 적어주세요";
    if (!d.message.trim()) e.message = "수여 이유를 한 줄이라도 적어주세요";
    if (!d.fromName.trim()) e.fromName = "보내는 사람 닉네임을 적어주세요";
    return e;
  };

  const submit = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    if (sending) return;
    const e = check();
    setErrors(e);
    const firstBad = (["title", "message", "fromName"] as Field[]).find((f) => e[f]);
    if (firstBad) {
      fields[firstBad].current?.focus();
      return;
    }
    setSending(true);
    try {
      const r = await fetch(`/api/a/${slug}/awards`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: d.kind, metal: d.metal, base: d.base, title, message: d.message, fromName: d.fromName, anon: d.anon, website: trap.current?.value ?? "" }),
      });
      const j = (await r.json().catch(() => ({}))) as { error?: string; id?: string; field?: string };
      if (!r.ok) {
        const f = j.field as Field | undefined;
        if (f && f in fields) {
          setErrors({ [f]: j.error });
          fields[f].current?.focus();
        } else toast(j.error || "보내지 못했어요. 다시 시도해 주세요");
        return;
      }
      if (j.id) rememberGiven(slug, j.id);
      try {
        sessionStorage.removeItem(key);
      } catch {}
      doneRef.current = true;
      // 이 주소를 다시 열면(새로고침 등) 빈 3단계가 아니라 1단계부터 시작하게 해요.
      history.replaceState({ ...history.state, giveStep: 1 }, "");
      setDone({ title: title.trim(), kind: d.kind, metal: d.metal, base: d.base, fromName: d.fromName.trim() });
    } catch {
      toast("인터넷 연결을 확인하고 다시 시도해 주세요. 쓴 내용은 그대로 있어요");
    } finally {
      setSending(false);
    }
  };

  const shareOn = async () => {
    const r = await shareLink(`${siteUrl || location.origin}${home}`, `${name}님의 ${year} 연말 시상식`, `${name}님에게 같이 상 주자! 🏆`);
    if (r === "copied") toast("링크를 복사했어요! 친구들에게 보내주세요");
    else if (r === "shared") toast("공유했어요!");
    else if (r === "failed") toast(`이 주소를 복사해 주세요: ${siteUrl || location.origin}${home}`);
  };

  if (full) {
    return (
      <>
        <div className="done">
          <Trophy k="clock" m="silver" b="marble" className="big" />
          <h2>{name}님의 진열장이<br />가득 찼어요</h2>
          <p>이 시상식에는 더 이상 트로피를 놓을 수 없어요.<br />대신 나만의 시상식을 열어보는 건 어때요?</p>
        </div>
        <div className="acts">
          <Link className="btn ghost" href={home}>시상식 보러 가기</Link>
          <Link className="btn hot" href="/?start=1">나도 시상식 열기</Link>
        </div>
      </>
    );
  }

  if (done) {
    return (
      <>
        <div className="done">
          <Trophy k={done.kind} m={done.metal} b={done.base} className="big" />
          <h2 ref={heading} tabIndex={-1}>{name}님에게<br />‘{done.title}’{josa(done.title)} 수여했어요!</h2>
          <p>{unlocked ? <>시상식이 이미 열려서 {name}님이 바로 볼 수 있어요.</> : <>트로피가 진열장에 올라갔어요.<br />12월 31일 시상식 날, {name}님이 상장을 열어볼 거예요.</>}</p>
          <div className="donebtns">
            <button className="linkbtn" onClick={shareOn}>다른 친구들에게도 알려주기 ›</button>
            <button className="linkbtn" onClick={() => { history.replaceState({ ...history.state, giveStep: 1 }, ""); window.location.replace(`${home}/give`); }}>한 번 더 주기 ›</button>
          </div>
        </div>
        <div className="acts">
          <Link className="btn ghost" href={home} replace>시상식 보러 가기</Link>
          <Link className="btn hot" href={`/?start=1&name=${encodeURIComponent(done.fromName)}`}>나도 시상식 열기</Link>
        </div>
        {toastNode}
      </>
    );
  }

  const msgLen = len(d.message);

  return (
    <>
      <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step} aria-valuetext={`3단계 중 ${step}단계, ${STEP_NAMES[step - 1]}`}>
        <i style={{ width: `${(step / 3) * 100}%` }} />
      </div>
      <div className="fb">
        <p className="stepno">{step} / 3 · {STEP_NAMES[step - 1]}</p>
        {step === 1 ? (
          <>
            <h2 ref={heading} tabIndex={-1}>{name}님에게 줄<br />트로피를 골라주세요</h2>
            <div className="grid" role="radiogroup" aria-label="트로피 종류">
              {ITEMS.map((it) => (
                <button key={it.k} role="radio" className={d.kind === it.k ? "opt on" : "opt"} aria-checked={d.kind === it.k} onClick={() => set({ kind: it.k })}>
                  <Trophy k={it.k} m="gold" b="wood" />
                  <span>{it.n}</span>
                </button>
              ))}
            </div>
          </>
        ) : step === 2 ? (
          <>
            <h2 ref={heading} tabIndex={-1}>예쁘게 꾸며주세요!</h2>
            <div className="pv"><Trophy k={d.kind} m={d.metal} b={d.base} /></div>
            <div
              className="tabs"
              role="tablist"
              aria-label="꾸미기"
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
                const t = tab === 0 ? 1 : 0;
                setTab(t);
                (e.currentTarget.children[t] as HTMLElement)?.focus();
              }}
            >
              <button role="tab" aria-selected={tab === 0} tabIndex={tab === 0 ? 0 : -1} className={tab === 0 ? "on" : ""} onClick={() => setTab(0)}>꾸미기 1 · 색</button>
              <button role="tab" aria-selected={tab === 1} tabIndex={tab === 1 ? 0 : -1} className={tab === 1 ? "on" : ""} onClick={() => setTab(1)}>꾸미기 2 · 받침대</button>
            </div>
            {tab === 0 ? (
              <div className="grid c4" role="radiogroup" aria-label="트로피 색">
                {(Object.keys(METALS) as Metal[]).map((m) => (
                  <button key={m} role="radio" className={d.metal === m ? "opt on" : "opt"} aria-checked={d.metal === m} onClick={() => set({ metal: m })}>
                    <Trophy k={d.kind} m={m} b={d.base} />
                    <span>{METALS[m].n}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid" role="radiogroup" aria-label="받침대">
                {(Object.keys(BASES) as Base[]).map((b) => (
                  <button key={b} role="radio" className={d.base === b ? "opt on" : "opt"} aria-checked={d.base === b} onClick={() => set({ base: b })}>
                    <Trophy k={d.kind} m={d.metal} b={b} />
                    <span>{BASES[b].n}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <form id="cert" onSubmit={submit} noValidate>
            <h2 ref={heading} tabIndex={-1}>{name}님에게<br />상장을 수여해 주세요</h2>
            <div className="chips" role="group" aria-label="상 이름 추천">
              {PRESETS.map((t) => (
                <button type="button" key={t} className={t === title ? "on" : ""} aria-pressed={t === title} onClick={() => { set({ title: t, touched: true }); setErrors((x) => ({ ...x, title: undefined })); }}>{t}</button>
              ))}
            </div>
            <div className="paper">
              <Trophy k={d.kind} m={d.metal} b={d.base} className="corner" />
              <h3>상 장</h3>
              <label htmlFor="fT">상 이름 ({len(title)}/{LIMITS.title}자)</label>
              <input id="fT" ref={fields.title} className="tt" value={title} placeholder="올해의 ○○상" enterKeyHint="next"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); fields.message.current?.focus(); } }}
                aria-invalid={!!errors.title} aria-describedby={errors.title ? "eT" : undefined}
                onChange={(e) => { set({ title: clip(e.target.value, LIMITS.title), touched: true }); setErrors((x) => ({ ...x, title: undefined })); }} />
              {errors.title ? <p className="ferr" id="eT" role="alert">{errors.title}</p> : null}
              <p className="to">받는 사람 · <b>{name}</b></p>
              <label htmlFor="fM">수여 이유</label>
              <textarea id="fM" ref={fields.message} value={d.message} placeholder={`위 사람은 ${year}년 한 해 동안…`}
                aria-invalid={!!errors.message} aria-describedby={errors.message ? "eM cM" : "cM"}
                onChange={(e) => { set({ message: clip(e.target.value, LIMITS.message) }); setErrors((x) => ({ ...x, message: undefined })); }} />
              <div className="cnt" id="cM">{msgLen} / {LIMITS.message}{msgLen >= LIMITS.message ? " · 더 쓸 수 없어요" : ""}</div>
              {errors.message ? <p className="ferr" id="eM" role="alert">{errors.message}</p> : null}
              <label htmlFor="fF">From. 보내는 사람 ({len(d.fromName)}/{LIMITS.from}자 · {d.anon ? `${name}님에게만 보여요` : "진열장에 모두에게 보여요"})</label>
              <input id="fF" ref={fields.fromName} value={d.fromName} placeholder="닉네임" enterKeyHint="send" autoComplete="nickname"
                aria-invalid={!!errors.fromName} aria-describedby={errors.fromName ? "eF" : undefined}
                onChange={(e) => { set({ fromName: clip(e.target.value, LIMITS.from) }); setErrors((x) => ({ ...x, fromName: undefined })); }} />
              {errors.fromName ? <p className="ferr" id="eF" role="alert">{errors.fromName}</p> : null}
              <label className="anon">
                <input type="checkbox" checked={d.anon} onChange={(e) => set({ anon: e.target.checked })} />
                <span>진열장에는 ‘익명’으로 보이기 <small>(닉네임은 {name}님에게만 보여요)</small></span>
              </label>
              <input ref={trap} className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue="" />
            </div>
            <div className="info">
              <span aria-hidden="true">ⓘ</span>
              <span>
                상 이름과 수여 이유는 {name}님에게만 보여요. 진열장에는 트로피와 {d.anon ? "‘익명’" : "닉네임"}만 보여요.
                {unlocked ? " 시상식이 이미 열려서 보내면 바로 공개돼요." : " 상장은 12월 31일 0시(한국 시간)에 공개돼요."}
              </span>
            </div>
          </form>
        )}
      </div>
      <div className="acts">
        {step < 3 ? (
          // key 를 달리해서 다른 버튼으로 그려요. 같은 버튼을 재사용하면 누르는 도중 submit 버튼으로 바뀌어 3단계 폼이 바로 제출돼요.
          <button key="next" type="button" className="btn hot" onClick={(e) => { e.preventDefault(); next(); }}>다음</button>
        ) : (
          <button key="submit" className="btn hot" type="submit" form="cert" disabled={sending}>{sending ? "보내는 중…" : "상장 수여하기"}</button>
        )}
        {step === 1 ? (
          <Link className="btn back" href={home}>닫기</Link>
        ) : (
          <button className="btn back" onClick={prev}>이전</button>
        )}
      </div>
      {toastNode}
    </>
  );
}
