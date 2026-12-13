/** 무대 배경: 커튼, 스포트라이트, 바닥, 떨어지는 색종이 */
const COLORS = ["#f3c43f", "#ff5a4e", "#22c3b6", "#ffffff", "#f29bb4"];
// 서버와 브라우저에서 같은 값이 나오도록 무작위 대신 고정된 수열을 써요.
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: ((i * 4.6 + ((i * 37) % 7) * 0.5) % 100).toFixed(1),
  dur: (6 + ((i * 53) % 60) / 10).toFixed(1),
  delay: (((i * 29) % 100) / 10).toFixed(1),
  color: COLORS[i % COLORS.length],
}));

export function Stage({ children }: { children: React.ReactNode }) {
  return (
    <div className="scene">
      <svg viewBox="0 0 400 470" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#16132e" /><stop offset="1" stopColor="#2a1a35" /></linearGradient>
          <linearGradient id="st-spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a0" stopOpacity=".42" /><stop offset="1" stopColor="#ffe9a0" stopOpacity=".04" /></linearGradient>
          <linearGradient id="st-cur" x1="0" x2="1"><stop offset="0" stopColor="#6d0f1d" /><stop offset=".5" stopColor="#b42638" /><stop offset="1" stopColor="#5a0a17" /></linearGradient>
        </defs>
        <rect width="400" height="470" fill="url(#st-sky)" />
        <polygon points="62,0 100,0 300,440 150,440" fill="url(#st-spot)" />
        <polygon points="300,0 338,0 250,440 100,440" fill="url(#st-spot)" />
        <ellipse cx="200" cy="478" rx="280" ry="78" fill="#3a2418" />
        <ellipse cx="200" cy="448" rx="160" ry="26" fill="#ffd98a" opacity=".16" />
        <path d="M0 0H78C64 130 86 280 44 470H0Z" fill="url(#st-cur)" />
        <path d="M22 0C18 150 30 300 14 470M48 0C40 140 56 300 34 470" stroke="#4c0812" strokeWidth="3" fill="none" opacity=".6" />
        <path d="M400 0H322C336 130 314 280 356 470H400Z" fill="url(#st-cur)" />
        <path d="M378 0C382 150 370 300 386 470M352 0C360 140 344 300 366 470" stroke="#4c0812" strokeWidth="3" fill="none" opacity=".6" />
        <rect width="400" height="24" fill="#8e1b2b" />
        <g fill="#8e1b2b">
          {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={i * 28 + 14} cy="24" r="14" />)}
        </g>
        <path d="M0 24H400" stroke="#e7b84a" strokeWidth="2" />
      </svg>
      <div className="conf">
        {CONFETTI.map((c, i) => (
          <i key={i} style={{ left: `${c.left}%`, background: c.color, animationDuration: `${c.dur}s`, animationDelay: `-${c.delay}s` }} />
        ))}
      </div>
      {children}
    </div>
  );
}
