import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FSC3 ESG Calculator",
  description: "ESG business system maturity self-assessment"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
