import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

// Çocuk dostu, yuvarlak ve eğlenceli font
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Güven Oyunu - Sınır Çizici",
  description: "Çocuklara güvenli ve güvensiz senaryoları öğreten eğlenceli mini oyun",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body
        className={`${nunito.variable} font-sans antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
