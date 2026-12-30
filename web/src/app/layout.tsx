import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "ROOTS & RELICS — Family Tree Management System",
  description:
    "A digital home for your family tree, heritage memories, connected families, and living privacy by default.",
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
