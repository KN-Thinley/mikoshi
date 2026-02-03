import type { Metadata } from "next";
import { Noto_Serif_JP, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const body = Noto_Serif_JP({
  variable: "--font-mikoshi-body",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const logo = Noto_Serif_JP({
  variable: "--font-mikoshi-logo",
  weight: ["500", "600"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MIKOSHI | Sacred Vault",
  description:
    "Secure environment variable management built for teams who value trust.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${logo.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
