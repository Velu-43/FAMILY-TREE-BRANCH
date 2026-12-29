import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "FAMILY TREE BRANCH — India-First Global Genealogy Platform",
  description:
    "Preserve your family heritage, map multi-generational trees, link connected families, and protect living privacy by default.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
