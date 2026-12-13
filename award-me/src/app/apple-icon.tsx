import { ImageResponse } from "next/og";
import { trophySvg } from "@/lib/trophy";

// 홈 화면에 추가할 때 쓰는 아이콘 (아이폰)
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const src = "data:image/svg+xml;base64," + Buffer.from(trophySvg("cup", "gold", "velvet")).toString("base64");
  return new ImageResponse(
    (
      <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", background: "#1c1e2c" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={140} height={140} alt="" />
      </div>
    ),
    size,
  );
}
