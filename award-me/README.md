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
| `SITE_URL` | 대표 도메인 (예: `https://sangjwo.me`). 도메인이 아직 없으면 처음엔 비워두고, 배포 후 나온 `https://○○.vercel.app` 주소를 넣고 **Redeploy** 해요. 2-1에서 도메인을 연결하면 그 주소로 바꿔요 |

이 단계가 끝나면 사이트는 열리지만 아직 로그인 버튼이 없어요. 3번에서 카카오를 연결해요.

### 2-1. 전용 도메인 연결 (출시 전에 꼭 추천)

colormytree.me 처럼 **짧은 전용 도메인 하나** 를 쓰세요. 이유와 근거는 아래 [도메인 운영](#도메인-운영-인스타에서-링크가-막히지-않게) 에 정리했어요.

1. 도메인을 사요. Vercel 프로젝트의 **Settings → Domains → Buy** 에서 사면 연결까지 자동으로 돼요. 다른 곳(가비아, Cloudflare, Namecheap 등)에서 사도 돼요.
2. **Settings → Domains** 에 도메인(예: `sangjwo.me`)을 추가해요. 다른 곳에서 샀다면 Vercel 이 알려주는 DNS 값(A 레코드 또는 네임서버)을 도메인 업체 관리 화면에 넣어요.
3. 환경변수 `SITE_URL` 을 `https://sangjwo.me` 로 바꾸고 **Redeploy** 해요.
   - 이제 `www.sangjwo.me` 나 `○○.vercel.app` 으로 들어와도 자동으로 `https://sangjwo.me` 로 옮겨져요 (Vercel 미리보기 배포는 그대로 둬요).
   - 공유 링크, 카톡·DM 미리보기, 로그인 콜백이 모두 이 주소로 만들어져요.
4. 3~5번 로그인 설정의 `사이트주소` 자리에 이 도메인을 넣어요. (이미 vercel.app 주소로 설정했다면 새 도메인을 추가해요.)

> 도메인 이름은 스티커에 그대로 보이니 **짧고 소리 내어 읽기 쉬운 것** 이 좋아요. 2026년 12월 9일에 DNS 를 조회했을 때 `sangjwo.me`(상줘), `sisang.me`(시상), `myaward.me`, `sangjwo.com`, `sangjwo.kr` 은 등록 기록이 없었어요. 실제로 살 수 있는지는 구매 화면에서 확인하세요. (`awardy.me`, `sangjang.kr` 은 이미 주인이 있어요.)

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
- 휴대폰으로 사이트에 들어가 시상식을 열고, 다른 브라우저(또는 친구 폰)로 상을 하나 보내 보세요.

## 도메인 운영: 인스타에서 링크가 막히지 않게

### 비슷한 서비스는 어떻게 하나 (colormytree.me, 2026년 12월 확인)

- **짧은 전용 도메인 하나** (`colormytree.me`) 를 쓰고, `www.` 주소는 아예 만들지 않았어요. Cloudflare 를 앞에 두고 있어요.
- 친구에게 보내는 주소는 **`colormytree.me/{연도}/{아이디}`** 처럼 도메인에 바로 붙어 있고, 단축 URL 이나 중간 이동 페이지를 쓰지 않아요.
- API(`api-v2.`), 이미지(`assets.`, `resources.`), 개인정보처리방침(`privacy.`), 지난 시즌 보관(`archived.`)은 같은 도메인의 하위 주소로 나눠 써요.
- 링크 미리보기 이미지도 같은 도메인에서 나가요.

이 앱도 같은 방식으로 만들었어요: 시상식 주소는 `대표도메인/{연도}/{아이디}`, 다른 주소로 들어오면 대표 도메인으로 옮기고, 미리보기 이미지도 같은 도메인에서 만들어요.

### 알아둘 점

- 인스타그램은 막는 도메인 목록을 공개하지 않아요. 클릭 전에 "안전하지 않을 수 있는 링크" 경고가 뜨는 경우와, 링크를 아예 넣을 수 없는 경우가 있어요.
- 주로 막히는 건 피싱·사칭, 스팸과 엮인 단축 URL, 속이는 리디렉션(cloaking) 등이에요. **새로 등록해서 기록이 없는 도메인** 이 걸리는 경우도 가끔 있다고 해요.
- `vercel.app` 자체를 막는다는 근거는 찾지 못했어요. 다만 `vercel.app` 하위 주소에 인스타 로그인 사칭 피싱이 많이 올라와서 **같은 주소를 공유하는 남의 평판** 에 휘말릴 수 있어요. 전용 도메인을 쓰는 가장 큰 이유예요.

### 출시 전 점검

1. 새 도메인은 출시 며칠 전에 연결해서, 내 계정으로 먼저 써 보세요.
2. 인스타에서 직접 시험해요: **스토리 링크 스티커** 에 넣어보기, **DM 으로 나에게 보내** 미리보기가 뜨는지 보기, 다른 계정으로 눌렀을 때 경고가 뜨는지 보기.
3. [Google 세이프 브라우징 사이트 상태](https://transparencyreport.google.com/safe-browsing/search) 에서 도메인이 깨끗한지 확인해요.
4. 링크는 항상 `https://` 로 시작하는 원래 주소 그대로 공유하고, 단축 URL 은 쓰지 마세요.

### 막혔을 때

- 앱의 **설정 → 계정 상태** 에서 삭제된 콘텐츠가 있으면 **검토 요청** 을 하고, 링크가 아예 안 들어가면 **도움말 → 문제 신고** 로 주소와 화면 캡처를 보내요.
- 원인을 먼저 고쳐요 (악성 상장 숨기기·삭제, 광고 팝업 점검 등). 원인이 남아 있으면 새 도메인으로 옮겨도 다시 막혀요.
- 막힌 링크를 단축 URL 이나 다른 도메인을 거쳐 우회시키는 건 메타 정책상 **속이는 리디렉션** 으로 보고 더 크게 막힐 수 있으니 하지 마세요.
- 도메인을 옮겨야 할 때는 새 도메인을 Vercel 에 추가하고 `SITE_URL` 만 바꾸면 돼요. 예전 도메인으로 들어온 사람은 새 도메인으로 자동으로 옮겨져요.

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
│  ├─ [year]/[slug]/             시상식 화면 /{연도}/{아이디} (주인/친구 시점), 링크 미리보기 이미지
│  ├─ [year]/[slug]/give/        상 수여하기 3단계
│  ├─ api/a/[slug]/awards        상장 보내기 (로그인 없음, 도배 방지)
│  ├─ api/awards/[id]            상장 읽기·숨기기 (주인만, 공개 후에만 읽기)
│  ├─ api/story/[slug]           스토리 이미지 PNG
│  ├─ api/me                     탈퇴
│  └─ privacy/, terms/           개인정보처리방침, 이용약관
├─ src/proxy.ts                  대표 도메인으로 모으기 (www·vercel.app → SITE_URL)
├─ src/components/               화면 조각 (트로피, 무대, 메뉴, 로그인 버튼 …)
└─ src/lib/                      DB, 로그인, 입력 검사, 공개 시각, 트로피 그림
```

데이터베이스는 서버에서만 접속하고, Supabase 의 공개 API 는 행 수준 보안(RLS)으로 모두 막아 두었어요.
