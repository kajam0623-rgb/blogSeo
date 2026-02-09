import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "형태소 비교분석 | NSIDE 스타일",
  description: "NSIDE 스타일 SEO 형태소 분석 도구",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
