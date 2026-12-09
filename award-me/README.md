# 어워드미: 친구들이 주는 연말 시상식

친구가 내 시상식 링크에 들어와 **트로피를 고르고 꾸민 뒤 상장을 써서** 진열장에 올려 주는 서비스예요.
상장은 **12월 31일 0시(한국 시간)** 에 한꺼번에 공개되고, 그 전에는 트로피와 보낸 사람 닉네임만 보여요.

- 상을 주는 친구는 **로그인 없이** 닉네임만 적으면 돼요.
- 시상식 주인은 카카오·네이버·구글로 로그인해요. 이름·이메일·사진은 저장하지 않아요.
- 스토리용 이미지(1080×1920)와 카톡·DM 링크 미리보기 이미지가 자동으로 만들어져요.
- 인스타그램·카카오톡 안의 브라우저에서 구글 로그인이 막히는 문제를 안내해 줘요.

## 배포하기 (무료, 약 30분)

필요한 계정: GitHub, [Supabase](https://supabase.com), [Vercel](https://vercel.com), [카카오 개발자](https://developers.kakao.com).
네이버·구글 로그인은 선택이에요. 설정한 것만 버튼이 보여요.

### 1. 데이터베이스 (Supabase)

1. Supabase 에서 새 프로젝트를 만들어요. 지역은 **Northeast Asia (Seoul)** 를 고르세요. 데이터베이스 비밀번호는 따로 적어두세요.
2. 왼쪽 **SQL Editor** 를 열고 [`db/schema.sql`](db/schema.sql) 내용을 전부 붙여넣은 뒤 **Run** 을 눌러요.
3. 위쪽 **Connect** 버튼을 누르고 **Transaction pooler** 의 연결 주소(URI)를 복사해요.
   주소 안의 `[YOUR-PASSWORD]` 를 1번에서 적어둔 비밀번호로 바꾸면 이게 `DATABASE_URL` 이에요.

### 2. 사이트 올리기 (Vercel)

1. Vercel 에서 **Add New → Project** 로 이 GitHub 저장소를 가져와요.
2. **Root Directory** 를 `award-me` 로 바꿔요. (이 앱이 저장소의 `award-me` 폴더 안에 있어서 꼭 필요해요.)
3. **Environment Variables** 에 아래 값을 넣고 **Deploy** 를 눌러요.

| 이름 | 값 |
|---|---|
| `DATABASE_URL` | 1번에서 만든 연결 주소 |
| `NEXTAUTH_SECRET` | 긴 랜덤 문자열. 터미널에서 `openssl rand -base64 32` 로 만들거나, 비밀번호 관리자의 ‘무작위 비밀번호 만들기’로 40자 이상 만들어요 |
| `IP_SALT` | 또 다른 긴 랜덤 문자열 |
| `NEXTAUTH_URL` | 사이트 주소. 처음엔 비워두고, 배포가 끝나면 나온 주소(예: `https://award-me-abc.vercel.app`)를 넣고 **Redeploy** 해요 |

이 단계가 끝나면 사이트는 열리지만 아직 로그인 버튼이 없어요. 3번에서 카카오를 연결해요.

### 3. 카카오 로그인

1. [카카오 개발자](https://developers.kakao.com) → **내 애플리케이션 → 애플리케이션 추가하기**.
2. **앱 키** 에서 **REST API 키** 를 복사 → `KAKAO_CLIENT_ID`.
3. **플랫폼 → Web** 에 사이트 주소(`https://...vercel.app`)를 등록해요.
4. **카카오 로그인** 을 **활성화** 하고, **Redirect URI** 에 `https://사이트주소/api/auth/callback/kakao` 를 넣어요.
5. **동의항목** 에서 **닉네임** 을 ‘선택 동의’로 켜요. (앱은 닉네임을 저장하지 않지만, 하나 이상 켜두는 게 안전해요.)
6. **보안** 에서 **Client Secret** 을 만들고 **활성화** → `KAKAO_CLIENT_SECRET`.
7. Vercel 환경변수에 두 값을 넣고 **Redeploy**.

> 카카오 개발자 사이트의 메뉴 이름은 가끔 바뀌어요. 위 이름이 안 보이면 ‘카카오 로그인’ 설정 화면에서 같은 항목을 찾으면 돼요.

### 4. (선택) 구글 로그인

1. [Google Cloud Console](https://console.cloud.google.com) → **API 및 서비스 → OAuth 동의 화면** 을 만들고 **게시** 해요.
2. **사용자 인증 정보 → OAuth 클라이언트 ID → 웹 애플리케이션**.
3. **승인된 리디렉션 URI** 에 `https://사이트주소/api/auth/callback/google`.
4. 나온 값을 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` 에 넣고 Redeploy.

### 5. (선택) 네이버 로그인

1. [네이버 개발자 센터](https://developers.naver.com) → **Application → 애플리케이션 등록** → 사용 API: **네이버 로그인**.
2. 서비스 URL 은 사이트 주소, **Callback URL** 은 `https://사이트주소/api/auth/callback/naver`.
3. `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` 에 넣고 Redeploy.

> 네이버 앱은 처음에 ‘개발 중’ 상태라 등록한 테스터만 로그인할 수 있어요. 모든 사람이 쓰려면 네이버에 **검수 요청** 을 해야 해요. 출시가 급하면 카카오만으로 시작해도 충분해요.

### 6. 마무리

- `NEXT_PUBLIC_OPERATOR_NAME`, `NEXT_PUBLIC_CONTACT_EMAIL` 을 넣으면 개인정보처리방침·이용약관·메뉴에 운영자 정보가 나와요.
- 광고나 홍보 배너를 달려면 `NEXT_PUBLIC_BANNER_TEXT`(큰 글씨), `NEXT_PUBLIC_BANNER_SUB`(작은 글씨), `NEXT_PUBLIC_BANNER_URL`(누르면 갈 주소)을 넣어요. 비워두면 배너가 안 보여요.
- 내 도메인을 쓰려면 Vercel **Settings → Domains** 에서 연결하고, `NEXTAUTH_URL` 과 카카오·구글·네이버의 주소들을 새 도메인으로 바꿔요.
- 휴대폰으로 사이트에 들어가 시상식을 열고, 다른 브라우저(또는 친구 폰)로 상을 하나 보내 보세요.

## 이렇게 퍼져요

1. 시상식을 열면 바로 **스토리 이미지** 와 **링크** 가 준비돼요.
2. 인스타 스토리에 이미지를 올리고 **링크 스티커** 에 시상식 링크를 붙여요.
3. 친구가 링크로 들어와 상을 주고, 완료 화면의 **‘나도 시상식 열기’** 로 자기 시상식을 열어요.
4. 12월 31일에 상장이 공개되면 다시 들어와서 결과를 또 스토리에 올려요.

## 운영 규칙 (코드에 들어 있는 값)

| 항목 | 값 | 바꾸는 곳 |
|---|---|---|
| 상장 공개 | 그해 12월 31일 0시 (한국 시간) | `src/lib/time.ts` (`UNLOCK_AT` 환경변수로 임시 변경 가능) |
| 1월에 들어온 사람 | 지난해 시상식으로 열려요 | `src/lib/time.ts` 의 `seasonYear` |
| 도배 방지 | 같은 사람이 같은 시상식에 10분 동안 5개, 전체 1시간 30개까지 | `src/app/api/a/[slug]/awards/route.ts` |
| 시상식 하나에 놓을 수 있는 트로피 | 500개 | `src/lib/catalog.ts` 의 `MAX_AWARDS` |
| 글자 수 | 시상식 이름·닉네임 8자, 상 이름 14자, 수여 이유 500자 | `src/lib/catalog.ts` 의 `LIMITS` |

주인은 트로피를 눌러 **숨기기** 를 할 수 있고(공개 전에도 가능), 메뉴의 **탈퇴하기** 로 모든 기록을 지울 수 있어요.

## 내 컴퓨터에서 실행하기 (개발용)

Node.js 20 이상과 Postgres 가 필요해요.

```bash
cd award-me
npm install
cp .env.example .env.local   # 값을 채워요. 로컬에선 ENABLE_DEV_LOGIN=1 로 테스트 로그인을 켤 수 있어요
DATABASE_URL=postgres://... npm run db:migrate
npm run dev                  # http://localhost:3000
```

`ENABLE_DEV_LOGIN` 은 `npm run dev` 에서만 동작하고, 배포(`next build`)된 사이트에서는 항상 꺼져 있어요.

## 구조

```
award-me/
├─ db/schema.sql                 데이터베이스 표 (users, ceremonies, awards)
├─ src/app/
│  ├─ page.tsx                   로그인 화면 (로그인했으면 내 시상식으로 이동)
│  ├─ new/                       시상식 이름 정하기
│  ├─ a/[slug]/                  시상식 화면 (주인/친구 시점), 링크 미리보기 이미지
│  ├─ a/[slug]/give/             상 수여하기 3단계
│  ├─ api/a/[slug]/awards        상장 보내기 (로그인 없음, 도배 방지)
│  ├─ api/awards/[id]            상장 읽기·숨기기 (주인만, 공개 후에만 읽기)
│  ├─ api/story/[slug]           스토리 이미지 PNG
│  ├─ api/me                     탈퇴
│  └─ privacy/, terms/           개인정보처리방침, 이용약관
├─ src/components/               화면 조각 (트로피, 무대, 메뉴, 로그인 버튼 …)
└─ src/lib/                      DB, 로그인, 입력 검사, 공개 시각, 트로피 그림
```

데이터베이스는 서버에서만 접속하고, Supabase 의 공개 API 는 행 수준 보안(RLS)으로 모두 막아 두었어요.
