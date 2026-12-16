import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AWS Amplify(정적 호스팅)에 올리는 정적 export. `next build` 결과가 out/에 생긴다.
  output: "export",
  // /stats, /login을 stats/index.html, login/index.html로 내보내 정적 호스팅에서
  // 직접 진입·새로고침해도 404가 나지 않게 한다. 링크도 /stats/처럼 끝 `/`가 붙는다.
  trailingSlash: true,
  // 정적 export에는 이미지 최적화 서버가 없다.
  images: { unoptimized: true },
};

export default nextConfig;
