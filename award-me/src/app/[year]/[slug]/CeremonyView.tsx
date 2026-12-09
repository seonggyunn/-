"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { CertCarousel, type Cert } from "@/components/CertCarousel";
import { Drawer } from "@/components/Drawer";
import { Faq } from "@/components/Faq";
import { Opening } from "@/components/Opening";
import { Sheet } from "@/components/Sheet";
import { Shelf, type ShelfAward } from "@/components/Shelf";
import { Stage } from "@/components/Stage";
import { Trophy } from "@/components/Trophy";
import { useToast } from "@/components/useToast";
import { copyText, givenIds, shareLink } from "@/lib/share";
import { ceremonyPath } from "@/lib/site";

type Modal = null | { t: "story"; result?: boolean; welcome?: boolean } | { t: "faq" } | { t: "leave" };

type Props = {
  slug: string; name: string; year: number; awards: ShelfAward[];
  isOwner: boolean; loggedIn: boolean; unlocked: boolean; days: number; welcome: boolean;
  /** 대표 도메인 (예: https://sangjwo.me). 비어 있으면 지금 주소를 써요. */
  siteUrl: string;
};

const patchHidden = (id: string, hidden: boolean) =>
  fetch(`/api/awards/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ hidden }) });

export function CeremonyView(p: Props) {
  const [awards, setAwards] = useState(p.awards);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [certs, setCerts] = useState<Cert[] | null>(null);
  const [carousel, setCarousel] = useState<null | { startId?: string }>(null);
  const [opening, setOpening] = useState(false);
  const [mine, setMine] = useState<Set<string>>(() => new Set());
  const [toastNode, toast] = useToast();

  const n = awards.length;
  const path = ceremonyPath(p.year, p.slug);
  const url = () => `${p.siteUrl || location.origin}${path}`;
  const storySrc = modal?.t === "story" && modal.result ? `/api/story/${p.slug}?result=1&n=${n}` : `/api/story/${p.slug}?n=${n}`;
  const ownerAfter = p.isOwner && p.unlocked;

  // 첫 방문 환영 시트, 공개 후 첫 방문 개막 화면, 내가 준 트로피 표시 (브라우저에서만)
  useEffect(() => {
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
    if (!p.isOwner) setMine(new Set(givenIds(p.slug)));
  }, [p.welcome, p.isOwner, p.unlocked, p.awards.length, p.slug, path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(null);
        setDrawer(false);
        setCarousel(null);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const copy = useCallback(async () => {
    setDrawer(false);
    const u = `${p.siteUrl || location.origin}${path}`;
    if (await copyText(u)) toast("링크를 복사했어요! 스토리 링크 스티커나 프로필에 붙여넣어 주세요");
    else toast(`이 주소를 복사해 주세요: ${u}`);
  }, [p.siteUrl, path, toast]);

  const share = async () => {
    const r = await shareLink(url(), `${p.name}님의 ${p.year} 연말 시상식`, `${p.name}님에게 올해의 상을 줘! 🏆`);
    if (r === "copied") toast("링크를 복사했어요! 카톡이나 DM에 붙여넣어 주세요");
    if (r === "failed") toast(`이 주소를 복사해 주세요: ${url()}`);
  };

  const hide = async (id: string) => {
    const idx = awards.findIndex((x) => x.id === id);
    const a = awards[idx];
    const r = await patchHidden(id, true).catch(() => null);
    if (!r?.ok) return toast("숨기지 못했어요. 다시 시도해 주세요");
    setAwards((xs) => xs.filter((x) => x.id !== id));
    setCerts((cs) => cs?.filter((c) => c.id !== id) ?? null);
    toast("숨겼어요", {
      label: "되돌리기",
      fn: async () => {
        const r2 = await patchHidden(id, false).catch(() => null);
        if (!r2?.ok) return toast("되돌리지 못했어요");
        if (a) setAwards((xs) => { const c = [...xs]; c.splice(Math.min(idx, c.length), 0, a); return c; });
        setCerts(null); // 다음에 열 때 다시 불러와요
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
    if (!p.isOwner) return toast(mine.has(a.id) ? "내가 준 상이에요! 12월 31일에 주인이 열어볼 거예요" : `🔒 상장은 ${p.name}님만 볼 수 있어요`);
    if (!p.unlocked) return toast(`🔒 12월 31일에 공개돼요 · ${a.fromName}님이 보냄`, { label: "숨기기", fn: () => hide(a.id) });
    openCerts(a.id);
  };

  const saveImage = async () => {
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
    }
  };

  const leave = async () => {
    setBusy(true);
    const r = await fetch("/api/me", { method: "DELETE" }).catch(() => null);
    if (!r?.ok) {
      setBusy(false);
      return toast("탈퇴하지 못했어요. 다시 시도해 주세요");
    }
    await signOut({ callbackUrl: "/" });
  };

  const sub = !n
    ? p.isOwner ? "아직 도착한 상장이 없어요. 링크를 공유해 보세요!" : "첫 번째 상을 수여해 주세요!"
    : p.isOwner ? `🏆 상장 ${n}개가 도착했어요!` : `👀 상장 ${n}개가 도착했어요!`;
  const dday = p.unlocked ? "시상식 결과 공개!" : p.days === 1 ? "오늘 밤 12시 공개!" : `12.31 공개 · D-${p.days}`;
  const giveHref = `${path}/give`;

  return (
    <>
      <header className="hd">
        <h1>
          <Trophy k="cup" m="gold" b="velvet" />
          <span>{p.name}님의 시상식</span>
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
          {!p.isOwner && mine.size ? <span className="pill me">★ 내가 준 상 {mine.size}개</span> : null}
        </div>
      </header>

      <Stage>
        <Shelf year={p.year} awards={awards} isOwner={p.isOwner} giveHref={giveHref} mine={mine} onOpen={openAward} />
      </Stage>

      <div className="acts">
        {ownerAfter && n ? (
          <>
            <button className="btn ghost" onClick={() => openCerts()} disabled={busy}>상장 모아보기</button>
            <button className="btn hot" onClick={() => setModal({ t: "story", result: true })}>결과 자랑하기</button>
          </>
        ) : p.isOwner ? (
          <>
            <button className="btn ghost" onClick={share}>링크 공유</button>
            <button className="btn hot" onClick={() => setModal({ t: "story" })}>스토리에 자랑하기</button>
          </>
        ) : (
          <>
            <Link className="btn ghost" href="/">{p.loggedIn ? "내 시상식 보기" : "내 시상식 만들기"}</Link>
            <Link className="btn hot" href={giveHref}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 16l10-10 3 3-10 10H6z" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinejoin="round" /></svg>
              상 수여하기
            </Link>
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
      />

      {opening ? (
        <Opening
          name={p.name}
          year={p.year}
          total={n}
          onOpen={() => { setOpening(false); openCerts(); }}
          onClose={() => setOpening(false)}
        />
      ) : null}

      {carousel && certs ? (
        <CertCarousel
          name={p.name}
          certs={certs}
          startId={carousel.startId}
          onClose={() => setCarousel(null)}
          onHide={(c) => hide(c.id)}
          onShareResult={() => { setCarousel(null); setModal({ t: "story", result: true }); }}
        />
      ) : null}

      {modal?.t === "story" ? (
        <Sheet label={modal.result ? "결과 자랑하기" : "스토리에 자랑하기"} onClose={() => setModal(null)}>
          <button className="x" onClick={() => setModal(null)} aria-label="닫기">✕</button>
          <h3>{modal.welcome ? "시상식이 열렸어요! 🎉" : modal.result ? "시상식 결과 자랑하기" : "스토리에 자랑하기"}</h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="storyimg" src={storySrc} alt={`${p.name}님의 연말 시상식 스토리 이미지`} />
          <ol className="steps">
            <li>{modal.result ? "결과" : "스토리"} 이미지를 저장하세요 (이미지를 길게 눌러도 돼요)</li>
            <li>시상식 링크를 복사하세요</li>
            <li>인스타 스토리에 이미지를 올리고 <b>링크 스티커</b>에 붙여넣으면 끝!</li>
          </ol>
          <div className="row2">
            <button className="btn ghost" onClick={saveImage}>이미지 저장</button>
            <button className="btn hot" onClick={copy}>링크 복사</button>
          </div>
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
            <button className="btn back" onClick={() => setModal(null)}>취소</button>
            <button className="btn hot" disabled={busy} onClick={leave}>탈퇴하기</button>
          </div>
        </Sheet>
      ) : null}

      {toastNode}
    </>
  );
}
