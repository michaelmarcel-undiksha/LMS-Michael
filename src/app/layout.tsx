import type { Metadata } from "next";
import "./globals.css";
import { LmsProvider } from "@/context/LmsContext";

export const metadata: Metadata = {
  title: "TRPL Micro-LMS | Pemrograman Web & RPL",
  description:
    "Micro-LMS berbasis Project-Based Learning untuk Mata Kuliah Pemrograman Web & Rekayasa Perangkat Lunak.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        <LmsProvider>{children}</LmsProvider>
      </body>
    </html>
  );
}
