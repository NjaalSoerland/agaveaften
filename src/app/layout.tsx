import type { Metadata } from "next";
import { Cormorant_Garamond, Cormorant_SC } from "next/font/google";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const cormorantSC = Cormorant_SC({
  variable: "--font-cormorant-sc",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Agaveaften",
  description: "Den femte årlige Agaveaften",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="no"
      className={`scroll-smooth ${cormorantGaramond.variable} ${cormorantSC.variable}`}
    >
      <body className={`${cormorantGaramond.className} bg-bg text-text antialiased`}>
        {children}
      </body>
    </html>
  );
}