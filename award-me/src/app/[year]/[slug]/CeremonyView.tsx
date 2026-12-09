"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { Drawer } from "@/components/Drawer";
import { Faq } from "@/components/Faq";
import { Sheet } from "@/components/Sheet";
import { Stage } from "@/components/Stage";
import { Trophy } from "@/components/Trophy";
import { useToast } from "@/components/useToast";
import { PER_PAGE, type Base, type Kind, type Metal } from "@/lib/catalog";
import { ceremonyPath } from "@/lib/site";

type A = { id: string; kind: Kind; metal: Metal; base: Base; fromName: string };
type Cert = A & { title: string; message: string; createdAt: string };
type Modal = null | { t: "cert"; a: Cert } | { t: "story"; welcome?: boolean } | { t: "faq" } | { t: "leave" };

type Props = {
  slug: string; name: string; year: number; awards: A[];
  isOwner: boolean; loggedIn: boolean; unlocked: boolean; days: number; welcome: boolean;
  /** 대표 도메인 (예: https://sangjwo.me). 비어 있으면 지금 주소를 써요. */
  siteUrl: string;
};

const kstDate = (iso: string) =>
  new Date(iso).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });

function legacyCopy(text: string) {
  try {
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  } catch {
    return false;
  }
}

const patchHidden = (id: string, hidden: boolean) =>
  fetch(`/api/awards/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ hidden }) });

export function CeremonyView(p: Props) {
  const [awards, setAwards] = useState(p.awards);
  const [page, setPage] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [busy, setBusy] = useState(false);
  const [toastNode, toast] = useToast();

  const n = awards.length;
  const pages = Math.max(1, Math.ceil(n / PER_PAGE));
  const pg = Math.min(page, pages - 1);
  const list = awards.slice(pg * PER_PAGE, pg * PER_PAGE + PER_PAGE);
  const path = ceremonyPath(p.year, p.slug);
  const storySrc = `/api/story/${p.slug}?n=${n}`;

  useEffect(() => {
    if (p.welcome) {
      setModal({ t: "story", welcome: true });
      history.replaceState(null, "", path);
    }
  }, [p.welcome, path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setModal(null);
        setDrawer(false);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const copy = useCallback(async () => {
    setDrawer(false);
    // 어느 주소로 들어왔든 대표 도메인 링크를 복사해요.
    const u = `${p.siteUrl || location.origin}${path}`;
    const ok = await navigator.clipboard?.writeText(u).then(() => true, () => false);
    if (ok || legacyCopy(u)) toast("링크를 복사했어요! 스토리 링크 스티커나 프로필에 붙여넣어 주세요");
    else toast(`이 주소를 복사해 주세요: ${u}`);
  }, [p.siteUrl, path, toast]);

  const hide = async (a: A) => {
    const idx = awards.findIndex((x) => x.id === a.id);
    const r = await patchHidden(a.id, true).catch(() => null);
    if (!r?.ok) return toast("숨기지 못했어요. 다시 시도해 주세요");
    setAwards((xs) => xs.filter((x) => x.id !== a.id));
    setModal(null);
    toast("트로피를 숨겼어요", {
      label: "되돌리기",
      fn: async () => {
        const r2 = await patchHidden(a.id, false).catch(() => null);
        if (!r2?.ok) return toast("되돌리지 못했어요");
        setAwards((xs) => {
          const c = [...xs];
          c.splice(Math.min(idx, c.length), 0, a);
          return c;
        });
      },
    });
  };

  const openAward = async (a: A) => {
    if (!p.isOwner) return toast(`🔒 상장은 ${p.name}님만 볼 수 있어요`);
    if (!p.unlocked) return toast(`🔒 12월 31일에 공개돼요 · D-${p.days}`, { label: "숨기기", fn: () => hide(a) });
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/awards/${a.id}`);
      if (r.status === 423) return toast("🔒 아직 공개 전이에요");
      if (!r.ok) return toast("상장을 불러오지 못했어요");
      setModal({ t: "cert", a: await r.json() });
    } catch {
      toast("상장을 불러오지 못했어요");
    } finally {
      setBusy(false);
    }
  };

  const saveStory = async () => {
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
    : p.isOwner ? `🏆 상장 ${n}개가 도착했어요!` : "👀 여러 개의 상장이 도착했어요!";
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
          <span className="pill d">{p.unlocked ? "시상식 결과 공개!" : `12.31 공개 · D-${p.days}`}</span>
        </div>
      </header>

      <Stage>
        <div className="cab">
          <div className="sign">{p.year} AWARDS</div>
          {[0, 1, 2].map((r) => (
            <div className="row" key={r}>
              {[0, 1, 2, 3].map((c) => {
                const a = list[r * 4 + c];
                if (a)
                  return (
                    <button key={a.id} className="slot" onClick={() => openAward(a)} aria-label={`${a.fromName}님이 준 트로피`}>
                      <Trophy k={a.kind} m={a.metal} b={a.base} />
                      <span className="nm">{a.fromName}</span>
                    </button>
                  );
                return p.isOwner ? (
                  <span key={c} className="slot empty"><i /></span>
                ) : (
                  <Link key={c} className="slot empty" href={giveHref} aria-label="상 수여하기"><i>+</i></Link>
                );
              })}
            </div>
          ))}
        </div>
        {pages > 1 ? (
          <div className="pager">
            <button disabled={pg === 0} onClick={() => setPage(pg - 1)} aria-label="이전 칸">‹</button>
            <span>{pg + 1} / {pages}</span>
            <button disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)} aria-label="다음 칸">›</button>
          </div>
        ) : null}
      </Stage>

      <div className="acts">
        {p.isOwner ? (
          <>
            <button className="btn ghost" onClick={copy}>링크 복사</button>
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

      {modal?.t === "cert" ? (
        <Sheet center label="상장" onClose={() => setModal(null)}>
          <div className="paper">
            <Trophy k={modal.a.kind} m={modal.a.metal} b={modal.a.base} className="corner" />
            <h3>상 장</h3>
            <div className="vt">{modal.a.title}</div>
            <p className="to">받는 사람 · <b>{p.name}</b></p>
            <p className="vm">{modal.a.message}</p>
            <div className="vd">{kstDate(modal.a.createdAt)}</div>
            <div className="vf">From. {modal.a.fromName}</div>
            <div className="seal">AWARD<br />ME</div>
          </div>
          <div className="row2">
            <button className="btn back" onClick={() => hide(modal.a)}>숨기기</button>
            <button className="btn hot" onClick={() => setModal(null)}>닫기</button>
          </div>
        </Sheet>
      ) : null}

      {modal?.t === "story" ? (
        <Sheet label="스토리에 자랑하기" onClose={() => setModal(null)}>
          <button className="x" onClick={() => setModal(null)} aria-label="닫기">✕</button>
          <h3>{modal.welcome ? "시상식이 열렸어요! 🎉" : "스토리에 자랑하기"}</h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="storyimg" src={storySrc} alt={`${p.name}님의 연말 시상식 스토리 이미지`} />
          <ol className="steps">
            <li>스토리 이미지를 저장하세요 (이미지를 길게 눌러도 돼요)</li>
            <li>시상식 링크를 복사하세요</li>
            <li>인스타 스토리에 이미지를 올리고 <b>링크 스티커</b>에 붙여넣으면 끝!</li>
          </ol>
          <div className="row2">
            <button className="btn ghost" onClick={saveStory}>이미지 저장</button>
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
