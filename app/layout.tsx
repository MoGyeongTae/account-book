import type { Metadata, Viewport } from "next";
import Header from "./_components/layouts/Header";
import QueryProvider from "./_components/QueryProvider";
import { themeScript } from "./_components/theme/themeScript";
import "./globals.css";

export const metadata: Metadata = {
  title: "가계부",
  description: "월별 수입과 지출을 한눈에 보는 가계부",
};

// 노치 기기에서 safe-area-inset-*을 읽을 수 있게 한다.
// 가로 모드 좌우 여백은 body가, 하단 여백은 바텀 시트·페이지 하단이 각자 처리한다.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
      </body>
    </html>
  );
}
