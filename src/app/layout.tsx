import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Voz Ativa · CRM", template: "%s · Voz Ativa" },
  description: "Painel comercial da Voz Ativa Negócios Digitais",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1d1a15" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
