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

## 통계 화면 (/stats)

헤더의 **캘린더 · 통계** 탭으로 오갑니다. 실연동 모드에서는 `GET /api/summary/trend?month=YYYY-MM&months=6`(각 달은 같은 필터의 `/api/summary/monthly`와 같은 숫자)을, 목업 모드에서는 달마다 홈과 같은 목업 요약·예산을 모아 같은 모양을 만듭니다(`app/_features/stats/api.ts`). 그래서 목업에서도 통계 숫자가 홈 숫자와 같습니다.

- 맨 위: `< YYYY년 M월 >` · 오늘, 그리고 홈과 같은 **고정 지출 포함 / 고정 수입 포함** 스위치(같은 localStorage 키를 써서 두 화면이 함께 바뀝니다). 예산 시작일이 1이 아니면 그 달의 예산 기간을 달 아래에 붙입니다.
- 창(최근 6개월)과 선택한 달
  - 막대를 누르면 **선택한 달만** 바뀌고 창은 움직이지 않습니다. 차트는 다시 만들지 않고 제자리 업데이트하며, 높이·위치는 그대로 두고 색과 축 강조만 바꿉니다(`TrendChart`의 `select` 전환).
  - `<` `>`는 선택한 달을 한 달씩 옮기고, 창 밖으로 나갈 때만 창을 한 달 밉니다. **오늘**은 오늘이 속한 달로 되돌립니다.
  - 데이터가 실제로 바뀔 때(지출만 ↔ 지출·수입, 창 이동, 스위치)만 240ms 전환을 쓰고, 동작 줄이기 설정이면 바로 그립니다. 테마를 바꾸면 같은 차트를 다시 칠합니다.
- 창의 첫 달은 이전 달이 창 밖이라 "이전 달 비교 없음"으로 표시합니다.
- 차트는 Chart.js(막대 컨트롤러·막대·카테고리/선형 축·툴팁만 등록)이고, 팔레트는 `app/globals.css`의 `--chart-*` 변수가 한 곳입니다.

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

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
