"use client";
import Link from "next/link";
import { signOut } from "@/lib/auth-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CertCarousel, type Cert } from "@/components/CertCarousel";
import { Drawer } from "@/components/Drawer";
import { Faq } from "@/components/Faq";
import { Opening } from "@/components/Opening";
import { Sheet } from "@/components/Sheet";
import { Shelf, type ShelfAward } from "@/components/Shelf";
import { Stage } from "@/components/Stage";
import { Trophy } from "@/components/Trophy";
import { useToast } from "@/components/useToast";
import { clip, LIMITS } from "@/lib/catalog";
import { forgetKey, keyLink, savedKey } from "@/lib/guest";
import { copyText, givenIds, shareLink } from "@/lib/share";
import { ceremonyPath } from "@/lib/site";

type Modal =
  | null
  | { t: "story"; result?: boolean; welcome?: boolean }
  | { t: "faq" }
  | { t: "leave" }
  | { t: "rename" }
  | { t: "key" }
  | { t: "locked"; a: ShelfAward };

type Props = {
  slug: string; name: string; year: number; awards: ShelfAward[];
  isOwner: boolean; loggedIn: boolean; unlocked: boolean; days: number; welcome: boolean; full: boolean;
  /** 대표 도메인 (예: https://sangjwo.me). 비어 있으면 지금 주소를 써요. */
  siteUrl: string;
};

const patchHidden = (id: string, hidden: boolean) =>
  fetch(`/api/awards/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ hidden }) });

export function CeremonyView(p: Props) {
  const [awards, setAwards] = useState(p.awards);
  const [name, setName] = useState(p.name);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [carousel, setCarousel] = useState<null | { startId?: string }>(null);
  const [opening, setOpening] = useState(false);
  const [mine, setMine] = useState<Set<string>>(() => new Set());
  const [focus, setFocus] = useState<{ id: string; key: number } | null>(null);
  const [imgReady, setImgReady] = useState(false);
  const [newName, setNewName] = useState(p.name);
  const [ownerKey, setOwnerKey] = useState<string | null>(null);
  const [toastNode, toast] = useToast();
  const known = useRef(new Set(p.awards.map((a) => a.id)));

  const n = awards.length;
  const path = ceremonyPath(p.year, p.slug);
  const fullUrl = () => `${p.siteUrl || location.origin}${path}`;
  const storySrc = modal?.t === "story" && modal.result ? `/api/story/${p.slug}?result=1&n=${n}` : `/api/story/${p.slug}?n=${n}`;
  const ownerAfter = p.isOwner && p.unlocked;
  const full = p.full;

  // 첫 방문 환영 시트, 공개 후 첫 방문 개막 화면, 내가 준 트로피 표시 (브라우저에서만)
  useEffect(() => {
    if (p.isOwner) setOwnerKey(savedKey());
    if (p.welcome) {
      setModal({ t: "story", welcome: true });
      history.replaceState(history.state, "", path);
    }
    if (p.isOwner && p.unlocked && p.awards.length) {
      try {
        if (!localStorage.getItem(`opened:${p.slug}`)) {
          setOpening(true);
          localStorage.setItem(`opened:${p.slug}`, "1");
        }
      } catch {}
    }
    if (!p.isOwner) {
      const ids = givenIds(p.slug);
      setMine(new Set(ids));
      // 방금 상을 줬으면 내 트로피가 있는 칸을 먼저 보여줘요.
      const last = [...ids].reverse().find((id) => p.awards.some((a) => a.id === id));
      if (last) setFocus({ id: last, key: 0 });
    }
  }, [p.welcome, p.isOwner, p.unlocked, p.awards, p.slug, path]);

  // 진열장 새로고침: 화면을 보고 있는 동안 20초마다, 다른 앱에서 돌아왔을 때 바로
  useEffect(() => {
    let stop = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch(`/api/ceremonies/${p.slug}/awards`, { cache: "no-store" });
        if (!r.ok || stop) return;
        const j = (await r.json()) as { name: string; awards: ShelfAward[] };
        const fresh = j.awards.filter((a) => !known.current.has(a.id)).length;
        j.awards.forEach((a) => known.current.add(a.id));
        setAwards(j.awards);
        setName(j.name);
        if (fresh && p.isOwner) toast(`새 트로피 ${fresh}개가 도착했어요! 🏆`);
      } catch {}
    };
    const t = setInterval(refresh, 20_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stop = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [p.slug, p.isOwner, toast]);

  const copy = useCallback(async () => {
    setDrawer(false);
    const u = `${p.siteUrl || location.origin}${path}`;
    if (await copyText(u)) toast("링크를 복사했어요! 스토리 링크 스티커나 프로필에 붙여넣어 주세요");
    else toast(`이 주소를 복사해 주세요: ${u}`);
  }, [p.siteUrl, path, toast]);

  const share = async () => {
    const r = await shareLink(fullUrl(), `${name}님의 ${p.year} 연말 시상식`, `${name}님에게 올해의 상을 줘! 🏆`);
    if (r === "copied") toast("링크를 복사했어요! 카톡이나 DM에 붙여넣어 주세요");
    if (r === "failed") toast(`이 주소를 복사해 주세요: ${fullUrl()}`);
  };

  const hide = async (id: string) => {
    const idx = awards.findIndex((x) => x.id === id);
    const a = awards[idx];
    const cIdx = certs?.findIndex((c) => c.id === id) ?? -1;
    const cert = cIdx >= 0 && certs ? certs[cIdx] : null;
    const r = await patchHidden(id, true).catch(() => null);
    if (!r?.ok) return toast("숨기지 못했어요. 다시 시도해 주세요");
    setModal(null);
    setAwards((xs) => xs.filter((x) => x.id !== id));
    setCerts((cs) => cs?.filter((c) => c.id !== id) ?? null);
    toast("숨겼어요. 친구들에게도 안 보여요", {
      label: "되돌리기",
      fn: async () => {
        const r2 = await patchHidden(id, false).catch(() => null);
        if (!r2?.ok) return toast("되돌리지 못했어요");
        if (a) setAwards((xs) => (xs.some((x) => x.id === id) ? xs : [...xs.slice(0, idx), a, ...xs.slice(idx)]));
        if (cert) setCerts((cs) => (cs && !cs.some((c) => c.id === id) ? [...cs.slice(0, cIdx), cert, ...cs.slice(cIdx)] : cs));
        toast("되돌렸어요");
      },
    });
  };

  /** 공개 후: 상장 전체를 한 번 불러와서 모아보기로 열어요. */
  const openCerts = async (startId?: string) => {
    if (busy) return;
    if (certs) return setCarousel({ startId });
    setBusy(true);
    try {
      const r = await fetch(`/api/ceremonies/${p.slug}/certificates`);
      if (r.status === 423) return toast("🔒 아직 공개 전이에요");
      if (!r.ok) return toast("상장을 불러오지 못했어요");
      const j = (await r.json()) as { certificates: Cert[] };
      setCerts(j.certificates);
      setCarousel({ startId });
    } catch {
      toast("인터넷 연결을 확인해 주세요");
    } finally {
      setBusy(false);
    }
  };

  const openAward = (a: ShelfAward) => {
    if (!p.isOwner) {
      if (mine.has(a.id)) return toast(p.unlocked ? `내가 준 상이에요! ${name}님이 이미 볼 수 있어요` : `내가 준 상이에요! 12월 31일에 ${name}님이 열어볼 거예요`);
      return toast(`🔒 상장은 ${name}님만 볼 수 있어요`);
    }
    if (!p.unlocked) return setModal({ t: "locked", a });
    openCerts(a.id);
  };

  const openStory = (result?: boolean) => {
    setImgReady(false);
    setModal({ t: "story", result });
  };

  const saveImage = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const blob = await (await fetch(storySrc)).blob();
      const file = new File([blob], `award-${p.slug}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      toast("이미지를 저장했어요");
    } catch (e) {
      if ((e as Error).name !== "AbortError") toast("이미지를 길게 눌러 저장해 주세요");
    } finally {
      setBusy(false);
    }
  };

  const rename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/ceremonies/${p.slug}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: newName }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string; name?: string };
      if (!r.ok || !j.name) return toast(j.error || "바꾸지 못했어요. 다시 시도해 주세요");
      setName(j.name);
      setModal(null);
      toast("이름을 바꿨어요. 링크와 받은 상은 그대로예요");
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    setBusy(true);
    const r = await fetch("/api/me", { method: "DELETE" }).catch(() => null);
    if (!r?.ok) {
      setBusy(false);
      return toast("탈퇴하지 못했어요. 다시 시도해 주세요");
    }
    forgetKey();
    await signOut("/?bye=1");
  };

  const sub = !n
    ? p.isOwner ? "아직 도착한 상장이 없어요. 링크를 공유해 보세요!" : "첫 번째 상을 수여해 주세요!"
    : p.isOwner ? `🏆 상장 ${n}개가 도착했어요!` : `👀 상장 ${n}개가 도착했어요!`;
  const dday = p.unlocked
    ? p.isOwner ? "시상식 결과 공개!" : "시상식이 열렸어요"
    : p.days === 1 ? "오늘 밤 12시 공개!" : `12.31 공개 · D-${p.days}`;
  const giveHref = full ? null : `${path}/give`;
  const lastMine = () => [...awards].reverse().find((a) => mine.has(a.id));

  return (
    <>
      <header className="hd">
        <h1>
          <Trophy k="cup" m="gold" b="velvet" />
          <span>{name}님의 시상식</span>
        </h1>
        <button className="burger" onClick={() => setDrawer(true)} aria-label="메뉴 열기">
          <svg width="28" height="22" viewBox="0 0 28 22" aria-hidden="true"><path d="M2 3h24M2 11h24M2 19h24" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
        </button>
        <p>{sub}</p>
        <div className="pills">
          <span className="pill">
            <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden="true"><rect x="1" y="7" width="12" height="9" rx="2" fill="#c8cce0" /><path d="M4 7V5a3 3 0 0 1 6 0v2" stroke="#c8cce0" strokeWidth="2" fill="none" /></svg>
            비공개 시상식
          </span>
          <span className="pill d">{dday}</span>
          {full ? <span className="pill">진열장이 가득 찼어요</span> : null}
          {!p.isOwner && mine.size ? (
            <button className="pill me" onClick={() => { const a = lastMine(); if (a) setFocus({ id: a.id, key: Date.now() }); }}>
              ★ 내가 준 상 {mine.size}개 보기
            </button>
          ) : null}
        </div>
      </header>

      <Stage>
        <Shelf year={p.year} awards={awards} isOwner={p.isOwner} giveHref={giveHref} mine={mine} onOpen={openAward} focus={focus} />
      </Stage>

      <div className="acts">
        {ownerAfter && n ? (
          <>
            <button className="btn ghost" onClick={() => openCerts()} aria-busy={busy}>{busy ? "불러오는 중…" : "상장 모아보기"}</button>
            <button className="btn hot" onClick={() => openStory(true)}>결과 자랑하기</button>
          </>
        ) : p.isOwner ? (
          <>
            <button className="btn ghost" onClick={share}>링크 공유</button>
            <button className="btn hot" onClick={() => openStory()}>스토리 올리기</button>
          </>
        ) : (
          <>
            <Link className="btn ghost" href="/">{p.loggedIn ? "내 시상식 보기" : "내 시상식 만들기"}</Link>
            {giveHref ? (
              <Link className="btn hot" href={giveHref}>
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 16l10-10 3 3-10 10H6z" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinejoin="round" /></svg>
                상 수여하기
              </Link>
            ) : (
              <button className="btn hot" disabled>진열장이 가득 찼어요</button>
            )}
          </>
        )}
      </div>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        loggedIn={p.loggedIn}
        onFaq={() => { setDrawer(false); setModal({ t: "faq" }); }}
        onCopy={copy}
        onLeave={() => { setDrawer(false); setModal({ t: "leave" }); }}
        onRename={p.isOwner ? () => { setDrawer(false); setNewName(name); setModal({ t: "rename" }); } : undefined}
        onKey={p.isOwner ? () => { setDrawer(false); setModal({ t: "key" }); } : undefined}
      />

      {opening ? (
        <Opening
          name={name}
          year={p.year}
          total={n}
          onOpen={() => { setOpening(false); openCerts(); }}
          onClose={() => setOpening(false)}
        />
      ) : null}

      {carousel && certs ? (
        <CertCarousel
          name={name}
          certs={certs}
          startId={carousel.startId}
          onClose={() => setCarousel(null)}
          onHide={(c) => hide(c.id)}
          onShareResult={() => { setCarousel(null); openStory(true); }}
        />
      ) : null}

      {modal?.t === "locked" ? (
        <Sheet label="공개 전 상장" onClose={() => setModal(null)}>
          <div className="lockhd">
            <Trophy k={modal.a.kind} m={modal.a.metal} b={modal.a.base} />
            <div>
              <h3>{modal.a.fromName}님이 보낸 상장</h3>
              <p>🔒 12월 31일 0시에 공개돼요 · {p.days === 1 ? "오늘 밤!" : `D-${p.days}`}</p>
            </div>
          </div>
          <p className="fine2">기분 나쁜 닉네임이면 숨길 수 있어요. 숨기면 친구들에게도 안 보여요.</p>
          <div className="row2">
            <button className="btn back" onClick={() => hide(modal.a.id)}>숨기기</button>
            <button className="btn hot" onClick={() => setModal(null)} data-autofocus>확인</button>
          </div>
        </Sheet>
      ) : null}

      {modal?.t === "story" ? (
        <Sheet label={modal.result ? "결과 자랑하기" : "스토리 올리기"} onClose={() => setModal(null)}>
          <button className="x" onClick={() => setModal(null)} aria-label="닫기">✕</button>
          <h3>{modal.welcome ? "시상식이 열렸어요! 🎉" : modal.result ? "시상식 결과 자랑하기" : "스토리에 올리기"}</h3>
          <div className="row2 top">
            <button className="btn ghost" onClick={saveImage} disabled={busy}>{busy ? "저장 중…" : "이미지 저장"}</button>
            <button className="btn hot" onClick={copy}>링크 복사</button>
          </div>
          <div className="imgwrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="storyimg" src={storySrc} alt={`${name}님의 연말 시상식 스토리 이미지`} onLoad={() => setImgReady(true)} />
            {imgReady ? null : <div className="imgload" aria-hidden="true">이미지 만드는 중…</div>}
          </div>
          <ol className="steps">
            <li>{modal.result ? "결과" : "스토리"} 이미지를 저장하세요 (이미지를 길게 눌러도 돼요)</li>
            <li>시상식 링크를 복사하세요</li>
            <li>인스타 스토리에 이미지를 올리고 <b>링크 스티커</b>에 붙여넣으면 끝!</li>
          </ol>
          {modal.welcome && ownerKey ? (
            <p className="fine2">💡 다른 폰이나 브라우저에서도 관리하려면 메뉴 ☰ → ‘다른 기기에서 관리하기’에서 열쇠 링크를 보관하세요.</p>
          ) : null}
        </Sheet>
      ) : null}

      {modal?.t === "rename" ? (
        <Sheet label="시상식 이름 바꾸기" onClose={() => setModal(null)}>
          <form onSubmit={rename}>
            <h3>시상식 이름 바꾸기</h3>
            <p>링크와 받은 상은 그대로예요. 진열장에 ‘○○님의 시상식’으로 보여요.</p>
            <label htmlFor="rn" className="vh">새 이름</label>
            <input id="rn" className="nick" value={newName} onChange={(e) => setNewName(clip(e.target.value, LIMITS.name))} placeholder={`최대 ${LIMITS.name}자`} data-autofocus />
            <div className="row2">
              <button type="button" className="btn back" onClick={() => setModal(null)}>취소</button>
              <button className="btn hot" disabled={busy || !newName.trim()}>바꾸기</button>
            </div>
          </form>
        </Sheet>
      ) : null}

      {modal?.t === "key" ? (
        <Sheet label="다른 기기에서 관리하기" onClose={() => setModal(null)}>
          <h3>다른 기기에서 관리하기</h3>
          {ownerKey ? (
            <>
              <p>이 <b>열쇠 링크</b>를 다른 폰이나 브라우저에서 열면 내 시상식 주인으로 들어가요. 인스타 앱 안에서 만들었다면 사파리·크롬에서 볼 때도 필요해요.</p>
              <p className="fine2">⚠️ 이 링크를 가진 사람은 누구나 내 시상식을 관리할 수 있어요. 스토리나 단톡방에 올리지 말고, 나에게 보내기나 메모장에 보관하세요.</p>
              <div className="row2">
                <button className="btn back" onClick={() => setModal(null)}>닫기</button>
                <button className="btn hot" data-autofocus onClick={async () => {
                  const u = keyLink(p.siteUrl || location.origin, ownerKey);
                  toast((await copyText(u)) ? "열쇠 링크를 복사했어요. 나만 보관하세요!" : "복사하지 못했어요. 다시 시도해 주세요");
                }}>열쇠 링크 복사</button>
              </div>
            </>
          ) : (
            <>
              <p>카카오·네이버·구글로 로그인했다면 다른 기기에서도 같은 계정으로 로그인하면 돼요.</p>
              <p>로그인 없이 만들었다면, 처음 시상식을 만든 기기에서 이 메뉴를 열어 열쇠 링크를 복사해 주세요.</p>
              <div className="row2"><button className="btn hot" onClick={() => setModal(null)}>확인</button></div>
            </>
          )}
        </Sheet>
      ) : null}

      {modal?.t === "faq" ? (
        <Sheet label="자주 묻는 질문" onClose={() => setModal(null)}>
          <Faq />
          <div className="row2"><button className="btn hot" onClick={() => setModal(null)}>확인</button></div>
        </Sheet>
      ) : null}

      {modal?.t === "leave" ? (
        <Sheet label="탈퇴하기" onClose={() => setModal(null)}>
          <h3>정말 탈퇴할까요?</h3>
          <p>내 시상식과 받은 상장이 모두 지워지고, 되돌릴 수 없어요.</p>
          <div className="row2">
            <button className="btn back" onClick={() => setModal(null)} data-autofocus>취소</button>
            <button className="btn hot" disabled={busy} onClick={leave}>탈퇴하기</button>
          </div>
        </Sheet>
      ) : null}

      {toastNode}
    </>
  );
}
