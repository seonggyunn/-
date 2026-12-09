/** 상단 광고·홍보 배너. NEXT_PUBLIC_BANNER_TEXT 가 비어 있으면 보이지 않아요. */
export function Banner() {
  const text = process.env.NEXT_PUBLIC_BANNER_TEXT;
  if (!text) return null;
  const sub = process.env.NEXT_PUBLIC_BANNER_SUB;
  const url = process.env.NEXT_PUBLIC_BANNER_URL;
  const inner = (
    <>
      <div>
        {sub ? <small>{sub}</small> : null}
        <b>{text}</b>
      </div>
      <span className="adtag">AD</span>
    </>
  );
  return url ? (
    <a className="ad" href={url} target="_blank" rel="noopener noreferrer sponsored">
      {inner}
    </a>
  ) : (
    <div className="ad">{inner}</div>
  );
}
