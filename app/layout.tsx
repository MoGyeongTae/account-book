import type { Metadata, Viewport } from "next";
import Header from "./_components/layouts/Header";
import QueryProvider from "./_components/QueryProvider";
import { themeScript } from "./_components/theme/themeScript";
import ToastViewport from "./_components/ui/ToastViewport";
import "./globals.css";

const title = "가계부";
const description =
  "월간 캘린더, 예산, 정기·할부, 추이 통계까지 한눈에 관리하는 개인 가계부";

export const metadata: Metadata = {
  metadataBase: new URL("https://budget.kanggu7.com"),
  title,
  description,
  manifest: "/manifest.webmanifest",
  icons: {
    // /favicon.ico는 app/favicon.ico를 보고 Next가 link를 넣으므로 여기 적으면 중복된다.
    icon: "/icon.svg",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    url: "https://budget.kanggu7.com",
    siteName: title,
    title,
    description,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    title,
    statusBarStyle: "default",
  },
};

// 노치 기기에서 safe-area-inset-*을 읽을 수 있게 한다.
// 가로 모드 좌우 여백은 body가, 하단 여백은 바텀 시트·페이지 하단이 각자 처리한다.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111214" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      data-theme="light"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          rel="stylesheet"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] text-fg">
        <QueryProvider>
          <Header />
          {children}
        </QueryProvider>
        <ToastViewport />
      </body>
    </html>
  );
}
