import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "2D Fighter Lab",
  description: "A browser-based 2D fighting game MVP with uploaded fighters.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
