import Link from "next/link";

export const metadata = { title: "개인정보처리방침" };

export default function Privacy() {
  const op = process.env.NEXT_PUBLIC_OPERATOR_NAME || "서비스 운영자";
  const mail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <main className="scr doc">
      <h1>개인정보처리방침</h1>
      <p>{op}(이하 ‘운영자’)는 연말 시상식 서비스(이하 ‘서비스’)를 운영하며, 필요한 최소한의 정보만 처리합니다.</p>
      <h2>1. 처리하는 정보와 목적</h2>
      <table>
        <thead><tr><th>정보</th><th>목적</th><th>보관 기간</th></tr></thead>
        <tbody>
          <tr><td>소셜 로그인(카카오·네이버·구글)이 제공하는 회원 고유번호</td><td>시상식 주인 확인</td><td>탈퇴할 때까지</td></tr>
          <tr><td>로그인 없이 시작한 경우: 이용자 기기에 저장된 무작위 ‘열쇠’를 되돌릴 수 없게 변환한 값 (열쇠 자체는 서버에 저장하지 않음)</td><td>시상식 주인 확인</td><td>탈퇴할 때까지</td></tr>
          <tr><td>상을 준 친구의 브라우저에 붙는 무작위 번호를 되돌릴 수 없게 변환한 값</td><td>도배·악용 방지</td><td>상장과 함께 삭제</td></tr>
          <tr><td>시상식 이름(닉네임)</td><td>시상식 표시</td><td>탈퇴할 때까지</td></tr>
          <tr><td>상장 내용(상 이름, 수여 이유, 보낸 사람 닉네임)</td><td>상장 전달</td><td>받는 사람이 숨기거나 탈퇴할 때까지</td></tr>
          <tr><td>접속 IP를 되돌릴 수 없게 변환한 값</td><td>도배·악용 방지</td><td>상장과 함께 삭제</td></tr>
        </tbody>
      </table>
      <p>이름, 이메일, 프로필 사진, 전화번호는 받지도 저장하지도 않습니다. 로그인 없이 시작한 열쇠와 친구가 준 트로피 목록은 이용자 기기의 브라우저 저장소에만 보관되며, 브라우저 데이터를 지우면 함께 사라집니다.</p>
      <h2>2. 제3자 제공과 처리 위탁</h2>
      <p>정보를 제3자에게 제공하지 않습니다. 서비스 운영을 위해 호스팅(Vercel)과 데이터베이스(Supabase) 사업자의 서버를 이용합니다.</p>
      <h2>3. 이용자의 권리</h2>
      <p>메뉴의 ‘탈퇴하기’로 언제든 시상식과 받은 상장을 모두 지울 수 있습니다. 받은 상장은 하나씩 숨길 수도 있습니다.</p>
      <h2>4. 만 14세 미만</h2>
      <p>만 14세 미만은 시상식을 열 수 없습니다.</p>
      <h2>5. 문의</h2>
      <p>{mail ? `개인정보 관련 문의: ${mail}` : "개인정보 관련 문의는 서비스 안내 채널로 보내주세요."}</p>
      <p><Link href="/">처음으로</Link></p>
    </main>
  );
}
