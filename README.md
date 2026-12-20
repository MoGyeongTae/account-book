This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## 백엔드(account-book-server)와 함께 실행

`NEXT_PUBLIC_API_BASE_URL`이 있으면 NestJS API에 붙고, 없으면 목업 데이터로 동작합니다.

```bash
# 1) 서버: account-book-server README대로 .env를 채우고 마이그레이션 후 실행 (http://localhost:4000)
npm run prisma:deploy && npm run start:dev

# 2) 프론트
cp .env.example .env.local   # NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
npm run dev                  # http://localhost:3000
```

- 서버 `.env`의 `FRONTEND_ORIGIN`은 프론트 주소(`http://localhost:3000`)와 같아야 합니다.
- `NEXT_PUBLIC_` 값은 빌드 때 번들에 들어가므로 바꾸면 dev 서버를 다시 시작하세요.
- access 토큰은 `localStorage`, refresh 토큰은 httpOnly 쿠키입니다. 공통 클라이언트(`app/_lib/apiClient.ts`)가 401이면 refresh 후 한 번 재시도합니다.

## 체험 모드 (로그인 없이 둘러보기)

실연동 빌드에서 가입하지 않고 목업 데이터로 써 보는 모드입니다. 목업 빌드에는 나타나지 않습니다.

- 들어가기: `/login`의 **회원가입 없이 둘러보기**, 또는 로그인하지 않은 채 `/?demo=1` · `/history/?demo=1` · `/stats/?demo=1`(들어온 뒤 주소에서 `demo`만 지웁니다). 이미 로그인했으면 로그인을 유지하고 쿼리만 지웁니다.
- 끝내기: 헤더의 **체험 종료**(`/login`이 열리면 체험이 끝납니다), 또는 탭 닫기. 새로고침하면 체험은 이어지고 데이터는 초기 샘플로 돌아갑니다.
- 상태는 탭마다 따로입니다(`sessionStorage`의 `account-book:demo-mode`, `app/_features/auth/demoMode.ts`). 체험 중에는 다른 탭에서 로그인해 토큰이 생겨도 목업만 씁니다.
- 체험 시작·종료와 실제 로그인은 모두 `app/_features/auth/sessionSwitch.ts`를 거칩니다. 캐시, 목업 저장소, 화면 상태(드로어·검색 조건)를 한꺼번에 비우고, 그 전에 나간 요청은 늦게 끝나도 버립니다(`app/_lib/sessionEpoch.ts`).
- 새 기능을 추가할 때: `api.ts`는 호출할 때마다 `shouldUseMock()`으로 저장소를 고르고, query의 `enabled`에는 `useCanFetch()`를 쓰고, 목업 저장소의 초기화 함수를 `resetAllMockStores()`에 넣습니다. 빠뜨려도 `apiClient.ts`가 체험 중 요청을 막습니다.

## 통계 화면 (/stats)

헤더의 **캘린더 · 내역 · 통계** 탭으로 오갑니다. 실연동 모드에서는 `GET /api/summary/trend?month=YYYY-MM&months=6`(각 달은 같은 필터의 `/api/summary/monthly`와 같은 숫자)을, 목업 모드에서는 달마다 홈과 같은 목업 요약·예산을 모아 같은 모양을 만듭니다(`app/_features/stats/api.ts`). 그래서 목업에서도 통계 숫자가 홈 숫자와 같습니다.

- 맨 위: `< YYYY년 M월 >` · 오늘, 그리고 홈과 같은 **고정 지출 포함 / 고정 수입 포함** 스위치(같은 localStorage 키를 써서 두 화면이 함께 바뀝니다). 예산 시작일이 1이 아니면 그 달의 예산 기간을 달 아래에 붙입니다.
- 창(최근 6개월)과 선택한 달
  - 막대를 누르면 **선택한 달만** 바뀌고 창은 움직이지 않습니다. 차트는 다시 만들지 않고 제자리 업데이트하며, 높이·위치는 그대로 두고 색과 축 강조만 바꿉니다(`TrendChart`의 `select` 전환).
  - `<` `>`는 선택한 달을 한 달씩 옮기고, 창 밖으로 나갈 때만 창을 한 달 밉니다. **오늘**은 오늘이 속한 달로 되돌립니다.
  - 데이터가 실제로 바뀔 때(지출만 ↔ 지출·수입, 창 이동, 스위치)만 240ms 전환을 쓰고, 동작 줄이기 설정이면 바로 그립니다. 테마를 바꾸면 같은 차트를 다시 칠합니다.
- 창의 첫 달은 이전 달이 창 밖이라 "이전 달 비교 없음"으로 표시합니다.
- 차트는 Chart.js(막대 컨트롤러·막대·카테고리/선형 축·툴팁만 등록)이고, 팔레트는 `app/globals.css`의 `--chart-*` 변수가 한 곳입니다.

## 내역 화면 (/history)

기간 안의 거래를 검색·필터·정렬해서 봅니다. 실연동 모드는 `GET /api/transactions/search`를, 목업 모드는 같은 규칙의 순수 함수(`app/_features/transactions/search.ts`)를 씁니다.

- 조건: 메모 검색(250ms 디바운스, 대소문자 무시, `%`·`_`는 글자 그대로), 기간(이번 달 · 최근 3개월 · 올해 · 직접 선택), 유형, 성격(단건 · 정기 · 할부), 카테고리 여러 개. 프리셋 기간은 예산 시작일과 무관한 달력 기준이고, 최근 3개월은 이번 달과 앞의 두 달입니다. 이번 달·올해의 남은 날도 들어가 예정 항목이 함께 보입니다.
- 직접 선택한 기간이 비었거나, 시작일이 종료일보다 늦거나, 732일을 넘으면 요청을 보내지 않고 이유를 보여 줍니다.
- 위쪽 숫자 4칸은 **조건에 맞는 전체 항목** 기준이고, 날짜 그룹의 소계는 **화면에 보이는 항목** 기준입니다. 목록은 50건씩 더 받습니다.
- 날짜순은 날짜별 그룹, 금액순은 날짜가 붙은 단일 리스트입니다. 행을 누르면 홈 일별 내역과 같은 수정 드로어가 열립니다.
- 검색 결과 캐시는 거래 루트 키 아래에 있어서 내역·정기·할부·카테고리를 바꾸면 함께 다시 받습니다.

## 카테고리 (사용자별)

카테고리는 사용자마다 따로 가지는 데이터입니다(`app/_features/categories`). 실연동 모드는 `GET/POST/PATCH /api/categories`, `PATCH /api/categories/reorder`, `DELETE /api/categories/:id?replacementCategoryId=...`를 쓰고, 목업 모드는 서버와 같은 규칙의 메모리 저장소(기본 10개)를 씁니다.

- 거래·정기·할부는 모두 `categoryId`로 저장하고, 화면은 응답의 `category: { id, name, color }`와 요약의 `categoryName`·`categoryColor`로 이름·색을 그립니다. 카테고리 순서는 폼 칩과 같은 금액의 요약 정렬에 쓰입니다.
- 색은 프리셋 키 10개(coral, amber, steel, sage, plum, rose, ochre, indigo, teal, slate)이고 실제 값은 `app/globals.css`의 `--cat-*`(라이트/다크), 매핑은 `app/_constants/categoryColors.ts` 한 곳입니다.
- 관리 드로어(`CategoryManagerDrawer`)는 내역·정기 내역 폼의 **카테고리 › 관리**와 홈·통계 **카테고리별 지출** 옆 연필로 엽니다. 유형마다 1 ~ 10개, 이름 1 ~ 12자(같은 유형 안 중복 불가), 쓰는 카테고리를 지우면 같은 유형의 대체 카테고리로 옮긴 뒤 지웁니다. 바꾸면 카테고리·거래(요약·통계)·정기·할부 캐시를 모두 다시 받습니다.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## 배포 (AWS Amplify, 정적 export)

운영 구성: 프론트 **AWS Amplify** `https://budget.kanggu7.com`, API **Lightsail** `https://budget-api.kanggu7.com/api`, DB는 기존 Supabase.

프론트는 서버 없이 정적 파일로 배포합니다(`next.config.ts`의 `output: "export"`). `npm run build`가 `out/`에 HTML·JS·CSS를 만들고, Amplify는 그 폴더를 그대로 올립니다. 빌드 설정은 루트의 `amplify.yml`(preBuild `npm ci` → build `npm run build` → artifacts `out`, `node_modules` 캐시)입니다.

- `trailingSlash: true`라서 `/stats`, `/login`은 `out/stats/index.html`, `out/login/index.html`로 나가고 링크는 `/stats/`처럼 끝에 `/`가 붙습니다. 그래서 정적 호스팅에서 직접 접속·새로고침해도 404가 나지 않습니다. 경로를 비교하는 코드는 `app/_lib/pathname.ts`의 `normalizePathname`으로 끝 `/`를 떼고 비교하세요.
- 정적 export에서는 middleware(proxy), 서버 액션, route handler, `next.config`의 headers/redirects/rewrites, 동적 라우트(generateStaticParams 없음), 기본 이미지 최적화를 쓸 수 없습니다(`images.unoptimized: true`). 인증 리다이렉트는 지금처럼 클라이언트(`AuthGate`, `QueryProvider`)에서 합니다.
- `NEXT_PUBLIC_API_BASE_URL`은 **빌드 때** 번들에 들어갑니다. Amplify 환경변수를 바꾸면 다시 빌드(재배포)해야 반영됩니다. 비우면 목업 모드로 빌드됩니다.

### Amplify 연결 절차

1. Amplify 콘솔 → **Create new app** → GitHub → 이 저장소 → 운영 브랜치 **`main`** 연결.
2. 빌드 설정은 저장소의 `amplify.yml`을 그대로 씁니다(콘솔에서 감지됨). 프레임워크가 SSR(Next.js – SSR)로 잡히면 정적 호스팅(**Web** / 정적 사이트)으로 바꾸세요. 산출물은 `out/`입니다.
3. **환경 변수**(App settings → Environment variables, 브랜치 `main`):
   - `NEXT_PUBLIC_API_BASE_URL=https://budget-api.kanggu7.com/api`
4. 저장 후 배포가 끝나면 `https://<branch>.<app-id>.amplifyapp.com`에서 `/`, `/login/`, `/history/`, `/stats/` 직접 접속을 확인합니다.
5. **Custom domains** → `kanggu7.com` 추가 → 서브도메인 `budget` → `main` 매핑. DNS가 Route 53이 아니면 Amplify가 보여 주는 CNAME(인증서 검증용 + `budget` 레코드)을 DNS에 추가하고, 인증서 발급·활성화를 기다립니다.
6. (선택) Rewrites and redirects에 없는 경로용 규칙을 추가합니다: source `/<*>`, target `/404.html`, type `404 (Rewrite)`. Next가 `out/404.html`을 만듭니다.

API 서버 쪽 확인 사항(account-book-server): `FRONTEND_ORIGIN=https://budget.kanggu7.com`(CORS·refresh 쿠키). 프론트와 API가 같은 사이트(`kanggu7.com`)의 서브도메인이라 refresh 쿠키가 동일 사이트 요청으로 전달됩니다.

### 운영 브랜치

작업 브랜치는 `dev`이고 Amplify는 `main`을 배포합니다. `main`에는 `dev`에 없는 커밋이 있으므로, **운영 브랜치(main)로 dev를 올리는 방법은 오너가 결정**합니다.

### 추후 S3 + CloudFront로 옮길 때

산출물이 같은 `out/`이라 코드 변경 없이 옮길 수 있습니다.

1. `NEXT_PUBLIC_API_BASE_URL=https://budget-api.kanggu7.com/api npm run build` 후 `aws s3 sync out/ s3://<bucket> --delete`(퍼블릭 차단 + CloudFront OAC로만 읽기).
2. CloudFront 배포: 기본 루트 객체 `index.html`. S3 REST 오리진은 `/stats/` → `stats/index.html`을 자동으로 찾지 않으므로, 끝이 `/`인 요청에 `index.html`을 붙이는 CloudFront Function(viewer request)을 둡니다(`/stats`처럼 `/` 없이 오면 `/stats/`로 301). 403/404는 `/404.html`로 응답.
3. ACM 인증서(us-east-1) + 대체 도메인 `budget.kanggu7.com`, DNS를 CloudFront로 전환. 배포 후 `aws cloudfront create-invalidation --paths "/*"`.
