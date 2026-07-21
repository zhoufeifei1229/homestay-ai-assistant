import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "旅游/民宿账号冷启动实验室",
  description: "本地 rule-based 的旅游/民宿账号冷启动策略工具。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
