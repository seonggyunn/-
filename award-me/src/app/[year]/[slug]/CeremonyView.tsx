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
import { clip, len, LIMITS } from "@/lib/catalog";
import { forgetKey, keyLink, savedKey } from "@/lib/guest";
import { copyText, givenIds, markSeen, newSince, shareLink } from "@/lib/share";
import { ceremonyPath } from "@/lib/site";

type Modal =
  | null
  | { t: "story"; result?: boolean; welcome?: boolean }
  | { t: "faq" }
  | { t: "leave" }
  | { t: "rename" }
  | { t: "key" }
  | { t: "locked"; a: ShelfAward }
  | { t: "block"; a: { id: string; fromName: string }; back?: string }
  | { t: "hidden" }
  | { t: "account" }
  | { t: "brag"; c: Cert };

// 인스타그램·페이스북·카카오톡·네이버 앱 안의 브라우저 (쿠키·저장소가 사파리·크롬과 따로예요)
const IN_APP = /Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(inapp|Line\/|DaumApps|everytimeApp/i;
const KEY_SAVED = "am_key_saved";

type HiddenItem = ShelfAward & { blocked: boolean; createdAt: string };

type Props = {
  slug: string; name: string; year: number; awards: ShelfAward[];
  isOwner: boolean; loggedIn: boolean; unlocked: boolean; days: number; welcome: boolean; full: boolean;
  /** 대표 도메인 (예: https://sangjwo.me). 비어 있으면 지금 주소를 써요. */
  siteUrl: string;
  /** 주인에게만: 아이디(없으면 null)와 로그인 없이 시작했는지 */
  account?: { username: string | null; guest: boolean };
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
  /** 로그인 없이 만든 주인이 아직 아이디를 만들지 않았으면 안내해요: "inapp" = 인스타·카톡 등 앱 안 브라우저 */
  const [keyNag, setKeyNag] = useState<null | "inapp" | "soon">(null);
  const [username, setUsername] = useState(p.account?.username ?? null);
  const [acct, setAcct] = useState({ u: "", pw: "", pw2: "", err: "", field: "" as "" | "username" | "password" });
  const needId = !!p.account?.guest && !username;
  const [brag, setBrag] = useState({ note: "", msg: true, from: false });
  const [bragSrc, setBragSrc] = useState("");
  const [toastNode, toast] = useToast();
  const known = useRef(new Set(p.awards.map((a) => a.id)));

  const n = awards.length;
  const path = ceremonyPath(p.year, p.slug);
  const fullUrl = () => `${p.siteUrl || location.origin}${path}`;
  // 이름을 넣어서, 이름을 바꾸면 이미지도 새로 만들어요 (캐시된 옛 이름이 보이지 않게).
  const storySrc = `/api/story/${p.slug}?${modal?.t === "story" && modal.result ? "result=1&" : ""}n=${n}&t=${encodeURIComponent(name)}`;
  const ownerAfter = p.isOwner && p.unlocked;
  const full = p.full;

  // 첫 방문 환영 시트, 공개 후 첫 방문 개막 화면, 내가 준 트로피 표시 (브라우저에서만)
  useEffect(() => {
    if (p.isOwner) {
      const k = savedKey();
      setOwnerKey(k);
      try {
        // 로그인 없이 시작했고 아이디가 없으면 저장 안내 (이번 방문에 '나중에'를 누르면 숨겨요).
        if (p.account?.guest && !p.account.username && !sessionStorage.getItem(KEY_SAVED)) {
          setKeyNag(IN_APP.test(navigator.userAgent) ? "inapp" : "soon");
        }
        // 지난번에 본 뒤로 새로 온 트로피 수
        const fresh = newSince(p.slug, p.awards);
        if (fresh > 0 && !p.welcome) toast(`지난번 이후 새 트로피 ${fresh}개가 도착했어요! 🏆`);
        markSeen(p.slug, p.awards);
      } catch {}
    }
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
  }, [p.welcome, p.isOwner, p.unlocked, p.awards, p.slug, p.days, path, toast]);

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
        if (p.isOwner) markSeen(p.slug, j.awards);
        // 새 상장이 왔으면 모아보기를 다음에 열 때 새로 불러와요.
        if (fresh) setCerts(null);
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

  /** 보낸 사람 차단: 그 사람이 보낸 상을 모두 숨기고, 앞으로 보내는 상도 진열장에 올리지 않아요. */
  const block = async (a: { id: string; fromName: string }) => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await fetch(`/api/awards/${a.id}/block`, { method: "POST" }).catch(() => null);
      const j = (await r?.json().catch(() => ({}))) as { hidden?: string[] } | undefined;
      if (!r?.ok || !j?.hidden) return toast("차단하지 못했어요. 다시 시도해 주세요");
      const gone = new Set(j.hidden);
      const prevAwards = awards;
      const prevCerts = certs;
      setModal(null);
      setAwards((xs) => xs.filter((x) => !gone.has(x.id)));
      setCerts((cs) => cs?.filter((c) => !gone.has(c.id)) ?? null);
      toast(`차단했어요. 이 사람이 보낸 상 ${gone.size}개를 숨겼어요`, {
        label: "되돌리기",
        fn: async () => {
          const r2 = await fetch(`/api/awards/${a.id}/block`, {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ hidden: j.hidden }),
          }).catch(() => null);
          if (!r2?.ok) return toast("되돌리지 못했어요");
          setAwards(prevAwards);
          setCerts(prevCerts);
          toast("차단을 풀었어요");
        },
      });
    } finally {
      setBusy(false);
    }
  };

  /** 차단 취소: 모아보기에서 왔으면 같은 상장으로 돌아가요. */
  const cancelBlock = (back?: string) => {
    setModal(null);
    if (back) setCarousel({ startId: back });
  };

  /** 숨긴 상·차단 관리 */
  const [hiddenList, setHiddenList] = useState<HiddenItem[] | null>(null);
  const openHidden = async () => {
    setDrawer(false);
    setHiddenList(null);
    setModal({ t: "hidden" });
    const r = await fetch(`/api/ceremonies/${p.slug}/hidden`, { cache: "no-store" }).catch(() => null);
    const j = (await r?.json().catch(() => null)) as { hidden?: HiddenItem[] } | null;
    if (!r?.ok || !j?.hidden) {
      setModal(null);
      return toast("목록을 불러오지 못했어요. 다시 시도해 주세요");
    }
    setHiddenList(j.hidden);
  };
  const restore = async (h: HiddenItem) => {
    if (busy) return;
    setBusy(true);
    try {
      // 차단한 사람의 상이면 차단을 풀고(그 사람 상이 모두 돌아와요), 아니면 이 상만 다시 보이게 해요.
      const r = h.blocked
        ? await fetch(`/api/awards/${h.id}/block`, { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ hidden: [h.id] }) }).catch(() => null)
        : await patchHidden(h.id, false).catch(() => null);
      if (!r?.ok) return toast("되돌리지 못했어요. 다시 시도해 주세요");
      const back = await fetch(`/api/ceremonies/${p.slug}/awards`, { cache: "no-store" }).then((x) => x.json()).catch(() => null);
      if (back?.awards) setAwards(back.awards);
      setCerts(null);
      const again = await fetch(`/api/ceremonies/${p.slug}/hidden`, { cache: "no-store" }).then((x) => x.json()).catch(() => null);
      setHiddenList(again?.hidden ?? []);
      toast(h.blocked ? "차단을 풀었어요" : "다시 보이게 했어요");
    } finally {
      setBusy(false);
    }
  };

  /** 아이디 만들기 / 비밀번호 바꾸기 시트 */
  const openAccount = () => {
    setDrawer(false);
    setAcct({ u: "", pw: "", pw2: "", err: "", field: "" });
    setModal({ t: "account" });
  };
  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const u = acct.u.trim().toLowerCase();
    if (!username && !/^[a-z0-9_]{4,16}$/.test(u)) return setAcct((a) => ({ ...a, err: "아이디는 영문 소문자·숫자·밑줄(_)로 4~16자예요", field: "username" }));
    if (acct.pw.length < 6) return setAcct((a) => ({ ...a, err: "비밀번호는 6자 이상으로 적어주세요", field: "password" }));
    if (acct.pw !== acct.pw2) return setAcct((a) => ({ ...a, err: "비밀번호 확인이 달라요. 다시 적어주세요", field: "password" }));
    setBusy(true);
    try {
      const r = await fetch("/api/account", {
        method: username ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(username ? { password: acct.pw } : { username: u, password: acct.pw }),
      });
      const j = (await r.json().catch(() => ({}))) as { error?: string; field?: "username" | "password"; username?: string };
      if (!r.ok) {
        if (j.username) setUsername(j.username);
        return setAcct((a) => ({ ...a, err: j.error || "저장하지 못했어요. 다시 시도해 주세요", field: j.field ?? "" }));
      }
      setModal(null);
      setKeyNag(null);
      if (!username) {
        setUsername(u);
        toast(`아이디 ‘${u}’를 만들었어요! 다른 기기에서는 첫 화면의 ‘아이디로 로그인’으로 들어오세요`);
      } else toast("비밀번호를 바꿨어요");
    } catch {
      setAcct((a) => ({ ...a, err: "인터넷 연결을 확인하고 다시 시도해 주세요" }));
    } finally {
      setBusy(false);
    }
  };

  /** 열쇠 링크 복사 (복사하면 더 이상 보관 안내를 띄우지 않아요) */
  const copyKey = async () => {
    if (!ownerKey) return;
    const ok = await copyText(keyLink(p.siteUrl || location.origin, ownerKey));
    toast(ok ? "열쇠 링크를 복사했어요. 나에게 보내기나 메모장에 보관하세요!" : "복사하지 못했어요. 다시 시도해 주세요");
    if (ok) {
      setKeyNag(null);
      try {
        localStorage.setItem(KEY_SAVED, "1");
      } catch {}
    }
  };

  /** 상장 한 장 자랑하기 이미지 주소 */
  const bragUrl = (c: Cert, o: typeof brag) =>
    `/api/awards/${c.id}/story?msg=${o.msg ? 1 : 0}&from=${o.from ? 1 : 0}&note=${encodeURIComponent(o.note.trim())}`;
  const openBrag = (c: Cert) => {
    // 흐리게 표시된 상장은 연락처·링크가 찍히지 않게 수여 이유를 기본으로 빼요.
    const o = { note: "", msg: !c.flagged, from: false };
    setBrag(o);
    setBragSrc(bragUrl(c, o));
    setImgReady(false);
    setCarousel(null);
    setModal({ t: "brag", c });
  };
  // 수상 소감은 다 쓰고 0.6초 뒤에 이미지를 다시 만들어요.
  useEffect(() => {
    if (modal?.t !== "brag") return;
    const c = modal.c;
    const t = setTimeout(() => {
      const u = bragUrl(c, brag);
      setBragSrc((cur) => {
        if (cur !== u) setImgReady(false);
        return u;
      });
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brag, modal]);
  const closeBrag = (c: Cert) => {
    setModal(null);
    setCarousel({ startId: c.id });
  };

  /** 공개 후: 상장 전체를 한 번 불러와서 모아보기로 열어요. */
  const openCerts = async (startId?: string) => {
    if (busy) return;
    if (certs && (!startId || certs.some((c) => c.id === startId))) return setCarousel({ startId });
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

  const saveImage = async (src = storySrc, label = modal?.t === "story" && modal.result ? "result" : "story") => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const safe = label.replace(/[\\/:*?"<>|\s]+/g, "-").slice(0, 30);
      const file = new File([blob], `award-${p.slug}-${safe}.png`, { type: "image/png" });
      // 휴대폰은 공유창(사진에 저장·인스타로 보내기), 컴퓨터는 바로 내려받기
      const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
      if (phone && navigator.canShare?.({ files: [file] })) {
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
      document.title = `${j.name}님의 ${p.year} 연말 시상식`;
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
  const mineShown = awards.filter((a) => mine.has(a.id)).length;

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
          {!p.isOwner && mineShown ? (
            <button className="pill me" onClick={() => { const a = lastMine(); if (a) setFocus({ id: a.id, key: Date.now() }); }}>
              ★ 내가 준 상 {mineShown}개 보기
            </button>
          ) : null}
        </div>
        {keyNag ? (
          <div className="keynag" role="note">
            <p>
              🔐 {keyNag === "inapp"
                ? "지금 앱 안 브라우저(인스타·카톡 등)예요. 사파리·크롬이나 다른 폰에서도 내 시상식에 들어오려면 아이디를 만들어 두세요."
                : "다른 폰이나 브라우저에서도 내 시상식에 들어오려면 아이디를 만들어 두세요. 10초면 돼요."}
            </p>
            <div>
              <button className="btn hot sm" onClick={openAccount}>아이디 만들기</button>
              <button className="later" onClick={() => { setKeyNag(null); try { sessionStorage.setItem(KEY_SAVED, "later"); } catch {} }}>나중에</button>
            </div>
          </div>
        ) : null}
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
        calendarHref={p.isOwner && !p.unlocked ? `/api/ceremonies/${p.slug}/ics` : undefined}
        onHidden={p.isOwner ? openHidden : undefined}
        onAccount={p.isOwner && p.account ? openAccount : undefined}
        username={username}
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
          onBlock={(c) => { setCarousel(null); setModal({ t: "block", a: c, back: c.id }); }}
          onBrag={openBrag}
          onShareResult={() => { setCarousel(null); openStory(true); }}
        />
      ) : null}

      {modal?.t === "locked" ? (
        <Sheet label="공개 전 상장" onClose={() => setModal(null)}>
          <div className="lockhd">
            <Trophy k={modal.a.kind} m={modal.a.metal} b={modal.a.base} />
            <div>
              <h3>{modal.a.fromName}님이 보낸 상장</h3>
              <p>🔒 12월 31일 0시(한국 시간)에 공개돼요 · {p.days === 1 ? "오늘 밤!" : `D-${p.days}`}</p>
            </div>
          </div>
          {modal.a.anon ? <p className="fine2">🙈 이 친구는 진열장에 ‘익명’으로 보이길 원했어요. 닉네임은 나에게만 보여요.</p> : null}
          <p className="fine2">기분 나쁜 닉네임이면 숨길 수 있어요. 숨기면 친구들에게도 안 보여요.</p>
          <div className="row2">
            <button className="btn back" onClick={() => hide(modal.a.id)}>숨기기</button>
            <button className="btn hot" onClick={() => setModal(null)} data-autofocus>확인</button>
          </div>
          <button className="linkbtn sm" onClick={() => setModal({ t: "block", a: modal.a })}>이 사람이 보낸 상 모두 숨기고 차단하기</button>
        </Sheet>
      ) : null}

      {modal?.t === "block" ? (
        <Sheet label="보낸 사람 차단" onClose={() => cancelBlock(modal.back)}>
          <h3>{modal.a.fromName}님을 차단할까요?</h3>
          <p>이 사람이 보낸 상을 모두 숨기고, 앞으로 보내는 상도 진열장에 올라가지 않아요. 상대에게는 알리지 않아요.</p>
          <p className="fine2">차단은 상을 보낸 그 폰·브라우저에만 적용돼요. 다른 기기로 보내면 보일 수 있으니 그땐 하나씩 숨겨 주세요. 메뉴 ☰ → ‘숨긴 상·차단 관리’에서 언제든 풀 수 있어요.</p>
          <div className="row2">
            <button className="btn back" onClick={() => cancelBlock(modal.back)} data-autofocus>취소</button>
            <button className="btn hot" disabled={busy} onClick={() => block(modal.a)}>차단하기</button>
          </div>
        </Sheet>
      ) : null}

      {modal?.t === "account" ? (
        <Sheet label={username ? "비밀번호 바꾸기" : "아이디 만들기"} onClose={() => setModal(null)}>
          <form onSubmit={saveAccount} className="idform" noValidate>
            <h3>{username ? "비밀번호 바꾸기" : "아이디 만들기"}</h3>
            {username ? (
              <p>아이디 <b>{username}</b>의 비밀번호를 바꿔요.</p>
            ) : (
              <>
                <p>아이디를 만들어 두면 다른 폰이나 브라우저에서도 첫 화면의 <b>‘아이디로 로그인’</b>으로 내 시상식에 들어올 수 있어요.</p>
                <label htmlFor="au">아이디 (영문 소문자·숫자·밑줄 4~16자)</label>
                <input id="au" className="nick" value={acct.u} autoComplete="username" autoCapitalize="none" spellCheck={false} enterKeyHint="next" data-autofocus
                  aria-invalid={acct.field === "username"} onChange={(e) => setAcct((a) => ({ ...a, u: e.target.value.slice(0, 16), err: "", field: "" }))} />
              </>
            )}
            <label htmlFor="ap">{username ? "새 비밀번호" : "비밀번호"} (6자 이상, 숫자만도 돼요)</label>
            <input id="ap" className="nick" type="password" value={acct.pw} autoComplete="new-password" enterKeyHint="next" {...(username ? { "data-autofocus": true } : {})}
              aria-invalid={acct.field === "password"} onChange={(e) => setAcct((a) => ({ ...a, pw: e.target.value.slice(0, 64), err: "", field: "" }))} />
            <label htmlFor="ap2">비밀번호 확인</label>
            <input id="ap2" className="nick" type="password" value={acct.pw2} autoComplete="new-password" enterKeyHint="done"
              aria-invalid={acct.field === "password"} onChange={(e) => setAcct((a) => ({ ...a, pw2: e.target.value.slice(0, 64), err: "", field: "" }))} />
            {acct.err ? <div className="err" role="alert">{acct.err}</div> : null}
            <p className="fine">이메일을 받지 않아서 비밀번호를 잊으면 찾아드릴 수 없어요. 대신 로그인된 기기에서 메뉴의 ‘비밀번호 바꾸기’로 바꿀 수 있어요.</p>
            <div className="row2">
              <button type="button" className="btn back" onClick={() => setModal(null)}>취소</button>
              <button className="btn hot" disabled={busy}>{busy ? "저장 중…" : username ? "바꾸기" : "만들기"}</button>
            </div>
          </form>
        </Sheet>
      ) : null}

      {modal?.t === "hidden" ? (
        <Sheet label="숨긴 상·차단 관리" onClose={() => setModal(null)}>
          <button className="x" onClick={() => setModal(null)} aria-label="닫기">✕</button>
          <h3>숨긴 상·차단 관리</h3>
          {!hiddenList ? (
            <p>불러오는 중…</p>
          ) : !hiddenList.length ? (
            <p>숨긴 상이 없어요.</p>
          ) : (
            <ul className="hiddenlist">
              {hiddenList.map((h) => (
                <li key={h.id}>
                  <Trophy k={h.kind} m={h.metal} b={h.base} />
                  <span>{h.fromName}{h.blocked ? <small> · 차단함</small> : null}</span>
                  <button className="btn ghost sm" disabled={busy} onClick={() => restore(h)}>{h.blocked ? "차단 풀기" : "다시 보이기"}</button>
                </li>
              ))}
            </ul>
          )}
          <div className="row2"><button className="btn hot" onClick={() => setModal(null)}>확인</button></div>
        </Sheet>
      ) : null}

      {modal?.t === "brag" ? (
        <Sheet label="상장 자랑하기" onClose={() => closeBrag(modal.c)}>
          <button className="x" onClick={() => closeBrag(modal.c)} aria-label="닫기">✕</button>
          <h3>‘{modal.c.title}’ 자랑하기</h3>
          <div className="row2 top">
            <button className="btn ghost" onClick={() => saveImage(bragSrc, modal.c.title)} disabled={busy || !bragSrc}>{busy ? "저장 중…" : "이미지 저장"}</button>
            <button className="btn hot" onClick={copy}>시상식 링크 복사</button>
          </div>
          <div className="bragopts">
            <label htmlFor="note">수상 소감 (선택, {len(brag.note)}/{LIMITS.note}자)</label>
            <input id="note" className="nick" value={brag.note} placeholder="예: 내년에도 밥 같이 먹자!" enterKeyHint="done"
              onChange={(e) => setBrag((b) => ({ ...b, note: clip(e.target.value, LIMITS.note) }))} />
            <label className="anon"><input type="checkbox" checked={brag.msg} onChange={(e) => setBrag((b) => ({ ...b, msg: e.target.checked }))} /><span>수여 이유 넣기{modal.c.flagged ? <small> (연락처·링크가 있을 수 있어 기본으로 뺐어요)</small> : null}</span></label>
            {modal.c.anon ? (
              <p className="fine2">🙈 이 친구는 진열장에 ‘익명’으로 보냈어요. 그래서 닉네임은 이미지에 넣을 수 없어요.</p>
            ) : (
              <label className="anon"><input type="checkbox" checked={brag.from} onChange={(e) => setBrag((b) => ({ ...b, from: e.target.checked }))} /><span>보낸 사람 닉네임 넣기 <small>(친구에게 먼저 물어보세요)</small></span></label>
            )}
          </div>
          <div className="imgwrap">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bragSrc ? <img className="storyimg" src={bragSrc} alt={`‘${modal.c.title}’ 상장 자랑 이미지`} onLoad={() => setImgReady(true)} onError={() => toast("이미지를 만들지 못했어요. 다시 시도해 주세요")} /> : null}
            {imgReady ? null : <div className="imgload" aria-hidden="true">이미지 만드는 중…</div>}
          </div>
          <ol className="steps">
            <li>이미지를 저장하고 인스타 스토리에 올려요</li>
            <li><b>링크 스티커</b>에 시상식 링크를 붙여넣으면, 친구들이 내 시상식을 보고 자기 시상식도 열 수 있어요</li>
          </ol>
        </Sheet>
      ) : null}

      {modal?.t === "story" ? (
        <Sheet label={modal.result ? "결과 자랑하기" : "스토리 올리기"} onClose={() => setModal(null)}>
          <button className="x" onClick={() => setModal(null)} aria-label="닫기">✕</button>
          <h3>{modal.welcome ? "시상식이 열렸어요! 🎉" : modal.result ? "시상식 결과 자랑하기" : "스토리에 올리기"}</h3>
          {modal.welcome && needId ? (
            <div className="keybox">
              <p>🔐 <b>먼저 아이디를 만들어 두세요.</b> 로그인 없이 만들어서, 다른 폰이나 사파리·크롬(인스타 앱 밖)에서는 <b>아이디로 로그인</b>해야 내 시상식에 들어올 수 있어요.</p>
              <button className="btn ghost sm" onClick={openAccount}>아이디 만들기</button>
            </div>
          ) : null}
          <div className="row2 top">
            <button className="btn ghost" onClick={() => saveImage()} disabled={busy}>{busy ? "저장 중…" : "이미지 저장"}</button>
            <button className="btn hot" onClick={copy}>시상식 링크 복사</button>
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
              <p className="fine2">💡 링크를 보관하기 번거롭다면 메뉴의 ‘아이디 만들기’로 아이디를 만들어 두고, 다른 기기에서 ‘아이디로 로그인’하세요.</p>
              <p className="fine2">⚠️ 이 링크를 가진 사람은 누구나 내 시상식을 관리할 수 있어요. 스토리나 단톡방에 올리지 말고, 나에게 보내기나 메모장에 보관하세요.</p>
              <div className="row2">
                <button className="btn back" onClick={() => setModal(null)}>닫기</button>
                <button className="btn hot" data-autofocus onClick={copyKey}>열쇠 링크 복사</button>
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
