import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Claim Drift Checker",
  description: "Synthetic regression harness for LLM claim extraction stability."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
