# 배포 작업 안내 (Claude Code 세션용)

이 문서는 **사용자 PC에서 돌아가는 Claude Code 세션**이 그대로 따라 하도록 쓴 배포 순서예요.
사용자는 브라우저에 뜨는 **로그인·허용 버튼만** 누르고, 나머지 명령은 세션이 실행해요.

## 목표

- 앱: 이 폴더(`award-me/`)의 Next.js 앱 — 친구들이 트로피·상장을 주는 연말 시상식
- 호스팅: Vercel 프로젝트 `sangjwo` (주소 `https://sangjwo.vercel.app` 가 비어 있었음), 서버 지역은 `vercel.json` 의 서울 `icn1`
- DB: Supabase 프로젝트 `award-me`, 지역 **Northeast Asia (Seoul) = `ap-northeast-2`**
- 로그인: 카카오 키 없이도 **"로그인 없이 바로 시작하기"** 로 운영 가능 (카카오는 나중에 추가)
- 광고 배너 환경변수(`NEXT_PUBLIC_BANNER_*`)는 넣지 않아요 (Vercel 무료 플랜은 비상업용)

## 준비물 확인

```bash
node -v   # 20 이상
git --version
```

없으면 사용자에게 설치를 먼저 물어봐요 (https://nodejs.org LTS).

## 1. 코드 받기

```bash
git clone -b claude/award-me https://github.com/seonggyunn/- award-me-repo
cd award-me-repo/award-me
npm ci
```

GitHub 로그인 창이 뜨면 사용자가 로그인해요.

## 2. Supabase: DB 만들기 (서울)

```bash
npx supabase login            # 브라우저가 열리면 사용자가 로그인·허용
npx supabase orgs list        # 조직 id 확인
npx supabase projects create award-me --org-id <조직id> --region ap-northeast-2 --db-password <영문·숫자만 24자 이상 무작위>
```

- DB 비밀번호는 **영문·숫자만** 써요 (기호가 있으면 연결 주소가 깨져요). 사용자에게 보여주지 말고 바로 다음 단계에만 써요.
- 프로젝트가 준비될 때까지 1~2분 기다려요 (`npx supabase projects list` 에서 상태 확인).
- 연결 주소는 대시보드 **Connect → Transaction pooler** 형식이에요:
  `postgresql://postgres.<프로젝트ref>:<비밀번호>@<풀러호스트>:6543/postgres`
  풀러 호스트는 Management API `GET https://api.supabase.com/v1/projects/<ref>/config/database/pooler` (Authorization: Bearer <supabase 토큰>) 의 `db_host` 로 확인할 수 있어요.
- 스키마 적용:

```bash
DATABASE_URL="<위 연결 주소>" npm run db:migrate     # "스키마 적용 완료" 가 나오면 성공
```

(Windows PowerShell 이면 `$env:DATABASE_URL="..."; npm run db:migrate`)

## 3. Vercel: 배포

```bash
npx vercel login                       # 브라우저가 열리면 사용자가 로그인 (GitHub 로 계속하기)
npx vercel link --yes --project sangjwo
```

환경변수 (Production, Preview 둘 다):

| 이름 | 값 |
|---|---|
| `DATABASE_URL` | 2단계 연결 주소 |
| `NEXTAUTH_SECRET` | 무작위 32바이트 base64 (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`) |
| `IP_SALT` | 또 다른 무작위 32바이트 base64 |

```bash
npx vercel env add DATABASE_URL production      # 값 입력 (preview 도 같은 방법)
npx vercel env add NEXTAUTH_SECRET production
npx vercel env add IP_SALT production
npx vercel deploy --prod
```

- 배포가 끝나면 실제 주소를 확인해요 (`npx vercel inspect <배포주소>` 또는 출력에 나온 별칭). `sangjwo.vercel.app` 이 아니면 받은 주소를 써요.
- `SITE_URL` 을 그 주소(`https://sangjwo.vercel.app`, 끝에 / 없이)로 추가하고 `npx vercel deploy --prod` 를 한 번 더 해요.
- `.env.local` 은 올리지 않아요 (로컬 테스트 값). `vercel` CLI 는 `.gitignore` 의 `.env*` 를 올리지 않지만, 혹시 있으면 지우고 배포해요.

## 4. 확인

1. `https://<주소>/` → **"로그인 없이 바로 시작하기"** → 이름 → 시상식이 열리는지
2. 다른 브라우저(시크릿 창)로 시상식 링크 → **상 수여하기** 3단계 → "수여했어요!"
3. 주인 화면에 트로피와 닉네임이 보이는지, **스토리 올리기** 이미지가 뜨는지
4. `https://<주소>/<연도>/<아이디>/opengraph-image` 가 PNG 로 나오는지 (카톡·DM 미리보기)

## 5. 마무리

- 코드를 main 에 합치기: `git checkout main && git merge --no-ff claude/award-me && git push`
- 사용자에게 주소, Supabase·Vercel 대시보드 위치, `README.md` 의 "운영 규칙"·"도메인 운영" 을 알려줘요.
- DB 비밀번호와 비밀값은 채팅에 쓰지 않아요.
