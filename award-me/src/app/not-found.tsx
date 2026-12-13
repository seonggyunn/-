import Link from "next/link";
import { Trophy } from "@/components/Trophy";

export default function NotFound() {
  return (
    <main className="scr">
      <div className="done">
        <Trophy k="clock" m="silver" b="marble" className="big" />
        <h2>시상식을 찾을 수 없어요</h2>
        <p>링크가 잘못됐거나 주인이 시상식을 닫았어요.</p>
      </div>
      <div className="acts"><Link className="btn hot" href="/">내 시상식 열기</Link></div>
    </main>
  );
}
