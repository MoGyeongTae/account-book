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

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
