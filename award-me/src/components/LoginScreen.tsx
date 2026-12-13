"use client";
import Link from "next/link";
import { signIn } from "@/lib/auth-client";
import { useEffect, useState } from "react";
import { forgetKey, newKey, saveKey, savedKey } from "@/lib/guest";
import { copyText } from "@/lib/share";
import { Sheet } from "./Sheet";
import { Trophy } from "./Trophy";

// 인스타그램·페이스북·카카오톡·네이버 앱 안의 브라우저. 구글은 이런 곳에서 로그인을 막아요.
const IN_APP = /Instagram|FBAN|FBAV|KAKAOTALK|NAVER\(inapp|Line\/|DaumApps|everytimeApp/i;

type Providers = { kakao: boolean; naver: boolean; google: boolean; dev: boolean; guest: boolean };

type Props = {
  providers: Providers; error: boolean; bye?: boolean;
  /** 친구 시상식에서 '나도 시상식 열기'를 눌러 왔으면 바로 시작해요. */
  autoStart?: boolean;
  /** 로그인 뒤 갈 곳 (예: /new?name=닉네임) */
  next?: string;
  /** 지금까지 수여된 트로피 수 (많을 때만 보여줘요) */
  total?: number;
};

export function LoginScreen({ providers, error, bye, autoStart, next = "/", total = 0 }: Props) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState<null | { android: boolean; href: string }>(null);
  const [devName, setDevName] = useState("tester");
  const [hasKey, setHasKey] = useState(false);
  /** 아이디로 로그인 시트 */
  const [idForm, setIdForm] = useState(false);
  const [uname, setUname] = useState("");
  const [pw, setPw] = useState("");
  const [idErr, setIdErr] = useState("");
  useEffect(() => {
    // 탈퇴하고 왔으면 이 기기의 열쇠도 지워요.
    if (bye) forgetKey();
    setHasKey(!!savedKey());
    if (autoStart && !bye) startGuest();
    // 처음 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bye]);
  /** 친구 완료 화면에서 이름을 넘겨받아 왔으면(/?start=1&name=…) 폼으로 시작할 때도 같이 넘겨요 */
  const startName = next.startsWith("/new?") ? new URLSearchParams(next.slice(5)).get("name") : null;
  const startGuest = () => {
    const k = savedKey() ?? newKey();
    saveKey(k);
    go("guest", { key: k });
  };
  const go = (p: string, credentials?: Record<string, string>) => {
    setBusy(true);
    signIn(p, next, credentials)
      .then((err) => {
        if (err) setBusy(false);
      })
      .catch(() => setBusy(false));
  };
  /** 아이디·비밀번호로 로그인 (틀리면 시트 안에 안내) */
  const loginWithId = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!uname.trim() || !pw) return setIdErr("아이디와 비밀번호를 적어주세요");
    setBusy(true);
    setIdErr("");
    try {
      const err = await signIn("id", "/", { username: uname.trim(), password: pw });
      if (err) {
        setBusy(false);
        setPw("");
        setIdErr(err === "locked" ? "비밀번호를 여러 번 틀려서 잠시 막혔어요. 15분 뒤에 다시 해 주세요" : "아이디 또는 비밀번호가 맞지 않아요");
      }
    } catch {
      setBusy(false);
      setIdErr("인터넷 연결을 확인하고 다시 시도해 주세요");
    }
  };
  const google = () => {
    const ua = navigator.userAgent;
    if (IN_APP.test(ua)) {
      const android = /Android/i.test(ua);
      setBlocked({ android, href: `intent://${location.host}/#Intent;scheme=https;package=com.android.chrome;end` });
      return;
    }
    go("google");
  };
  const social = providers.kakao || providers.naver || providers.google;

  return (
    <div className="login">
      <h1>올해 나에게<br />상을 줘!</h1>
      <p>친구들이 트로피와 상장을 주는 연말 시상식</p>
      {total >= 1000 ? <p className="count">지금까지 트로피 <b>{total.toLocaleString("ko-KR")}</b>개가 수여됐어요</p> : null}
      <Trophy k="cup" m="gold" b="velvet" className="big" />
      {error ? <div className="err" role="alert">로그인하지 못했어요. 다시 시도해 주세요.</div> : null}
      {bye ? <div className="ok" role="status">탈퇴했어요. 시상식과 받은 상장을 모두 지웠어요. 그동안 고마웠어요!</div> : null}
      <div className="sso">
        {/* 화면 코드가 아직 안 받아졌을 때(느린 인터넷·인스타 앱 안) 눌러도 그냥 무시되지 않게, 버튼을 폼으로 감싸요.
            그때는 /?start=1 로 이동해서 화면이 준비되자마자 바로 시작하고, 준비된 뒤에는 이동 없이 바로 시작해요. */}
        <form action="/" method="get" style={{ display: "contents" }} onSubmit={(e) => { e.preventDefault(); startGuest(); }}>
          <input type="hidden" name="start" value="1" />
          {startName ? <input type="hidden" name="name" value={startName} /> : null}
          <button type="submit" className="btn hot" disabled={busy}>
            {busy && autoStart ? "내 시상식 여는 중…" : hasKey ? "이 기기의 내 시상식으로 들어가기" : "로그인 없이 바로 시작하기"}
          </button>
        </form>
        <button className="btn ghost" disabled={busy} onClick={() => { setIdErr(""); setIdForm(true); }}>아이디로 로그인</button>
        {social ? <p className="or">또는</p> : null}
        {providers.kakao ? (
          <button className="kk" disabled={busy} onClick={() => go("kakao")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7L5.6 21.5l4.3-2.9c.7.1 1.4.2 2.1.2 5.5 0 10-3.6 10-7.9S17.5 3 12 3z" fill="#3a1d1d" /></svg>
            카카오로 계속하기
          </button>
        ) : null}
        {providers.naver ? (
          <button className="nv" disabled={busy} onClick={() => go("naver")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h5.6l4.9 7.3V3H20v18h-5.6l-4.9-7.3V21H4z" fill="#fff" /></svg>
            네이버로 계속하기
          </button>
        ) : null}
        {providers.google ? (
          <button className="gg" disabled={busy} onClick={google}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.6a4.8 4.8 0 0 1-2.1 3.1v2.6h3.4c2-1.8 3.1-4.5 3.1-7.5z" /><path fill="#34A853" d="M12 22c2.8 0 5.2-.9 6.9-2.5l-3.4-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.7v2.7A10 10 0 0 0 12 22z" /><path fill="#FBBC05" d="M6.2 13.6a6 6 0 0 1 0-3.8V7.1H2.7a10 10 0 0 0 0 9z" /><path fill="#EA4335" d="M12 5.9c1.5 0 2.9.5 4 1.5l3-3A10 10 0 0 0 2.7 7.1l3.5 2.7C7 7.7 9.3 5.9 12 5.9z" /></svg>
            구글로 계속하기
          </button>
        ) : null}
        {providers.dev ? (
          <form className="form" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); go("dev", { name: devName }); }}>
            <label htmlFor="devname">테스트 로그인 (로컬 개발 전용)</label>
            <input id="devname" className="nick" value={devName} onChange={(e) => setDevName(e.target.value)} />
            <button className="btn dv" disabled={busy}>테스트 계정으로 로그인</button>
          </form>
        ) : null}
      </div>
      <p className="fine">
        로그인 없이 시작하면 이 기기에 ‘열쇠’가 저장돼요. 다른 기기에서도 관리하려면 메뉴의 열쇠 링크를 보관하세요.<br />
        다른 기기에서 만든 시상식이 있다면, 새로 시작하지 말고 <b>아이디로 로그인</b>하거나 보관한 <b>열쇠 링크</b>를 열어 주세요.<br />
        시작하면 <Link href="/terms">이용약관</Link>과 <Link href="/privacy">개인정보처리방침</Link>에 동의하는 거예요. 이름·이메일·사진은 저장하지 않아요.
      </p>

      {idForm ? (
        <Sheet label="아이디로 로그인" onClose={() => setIdForm(false)}>
          <form onSubmit={loginWithId} className="idform">
            <h3>아이디로 로그인</h3>
            <p>시상식을 만든 뒤 ‘아이디 만들기’로 저장해 둔 아이디로 들어가요.</p>
            <label htmlFor="lu">아이디</label>
            <input id="lu" className="nick" value={uname} onChange={(e) => setUname(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck={false} enterKeyHint="next" data-autofocus />
            <label htmlFor="lp">비밀번호</label>
            <input id="lp" className="nick" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" enterKeyHint="go" />
            {idErr ? <div className="err" role="alert">{idErr}</div> : null}
            <div className="row2">
              <button type="button" className="btn back" onClick={() => setIdForm(false)}>닫기</button>
              <button className="btn hot" disabled={busy}>{busy ? "들어가는 중…" : "로그인"}</button>
            </div>
            <p className="fine">아직 아이디가 없다면 ‘로그인 없이 바로 시작하기’로 시상식을 연 뒤 만들 수 있어요. 비밀번호를 잊었다면 로그인된 기기나 열쇠 링크로 들어가 메뉴에서 바꿀 수 있어요.</p>
          </form>
        </Sheet>
      ) : null}

      {blocked ? (
        <Sheet label="구글 로그인 안내" onClose={() => setBlocked(null)}>
          <button className="x" onClick={() => setBlocked(null)} aria-label="닫기">✕</button>
          <h3>앱 안에서는 구글 로그인이 막혀 있어요</h3>
          <p>인스타그램·카카오톡 안의 브라우저에서는 구글이 로그인을 허용하지 않아요.</p>
          {blocked.android ? (
            <p>아래 <b>크롬에서 열기</b>를 눌러 로그인해 주세요.</p>
          ) : (
            <p>오른쪽 위 <b>···</b> 를 누르고 <b>‘외부 브라우저로 열기’</b>를 고르거나, 링크를 복사해 사파리에 붙여넣어 주세요.</p>
          )}
          <div className="row2">
            {blocked.android ? (
              <a className="btn hot" href={blocked.href}>크롬에서 열기</a>
            ) : (
              <button className="btn hot" onClick={async () => setCopied(await copyText(location.href))}>{copied ? "복사했어요!" : "링크 복사"}</button>
            )}
          </div>
          {providers.kakao || providers.naver ? <p className="fine">또는 앱 안에서 바로 되는 방법으로 로그인하세요</p> : null}
          <div className="row2">
            {providers.kakao ? <button className="btn kk" onClick={() => { setBlocked(null); go("kakao"); }}>카카오로 로그인</button> : null}
            {providers.naver ? <button className="btn nv" onClick={() => { setBlocked(null); go("naver"); }}>네이버로 로그인</button> : null}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
