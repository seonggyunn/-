import Link from "next/link";

export const metadata = { title: "이용약관" };

export default function Terms() {
  const op = process.env.NEXT_PUBLIC_OPERATOR_NAME || "서비스 운영자";
  return (
    <main className="scr doc">
      <h1>이용약관</h1>
      <h2>1. 서비스</h2>
      <p>{op}가 운영하는 연말 시상식 서비스는 친구가 트로피와 상장을 남기고, 시상식 주인이 정해진 날에 상장을 열어보는 무료 서비스입니다.</p>
      <h2>2. 이용자의 약속</h2>
      <ul>
        <li>다른 사람을 괴롭히거나 모욕하는 내용, 개인정보, 불법적인 내용을 남기지 않습니다.</li>
        <li>같은 시상식에 짧은 시간 동안 많은 상장을 보내는 등 서비스를 방해하지 않습니다.</li>
      </ul>
      <h2>3. 운영자의 조치</h2>
      <p>위 약속을 어긴 내용은 알리지 않고 지우거나 이용을 막을 수 있습니다. 받는 사람은 상장을 직접 숨길 수 있습니다.</p>
      <h2>4. 책임</h2>
      <p>상장 내용에 대한 책임은 작성한 사람에게 있습니다. 운영자는 무료로 제공되는 서비스의 중단이나 데이터 손실에 대해 고의나 중대한 과실이 없는 한 책임지지 않습니다.</p>
      <h2>5. 변경</h2>
      <p>약관이 바뀌면 이 페이지에 알립니다.</p>
      <p><Link href="/">처음으로</Link></p>
    </main>
  );
}
