import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Turfon",
  description: "The Turfon application foundation.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
