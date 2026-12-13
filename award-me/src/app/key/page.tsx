import { KeyLogin } from "./KeyLogin";

export const metadata = { title: "내 시상식으로 들어가기", robots: { index: false, follow: false } };

export default function KeyPage() {
  return (
    <main className="scr">
      <KeyLogin />
    </main>
  );
}
