import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nanmen Scent Lab OS v10.0 — Mezzotint Galaxy & Compliance SaaS",
  description: "Cultivate molecular fragrance galaxies with compliant IFRA/PIF dossiers and DIY material kit ordering.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body className="antialiased selection:bg-white/20">{children}</body>
    </html>
  );
}
