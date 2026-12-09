import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./style.css";
import "./client-site.css";
import { company } from "./content";

const cyrillic = localFont({
  src: "./fonts/inter-cyrillic-wght-normal.woff2",
  weight: "100 900",
  variable: "--inter-cyrillic",
  display: "swap",
  adjustFontFallback: false,
});

const latin = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--inter-latin",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Вторая форма — мастерская мягкой мебели",
  description: company.description,
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ru" suppressHydrationWarning className={`${cyrillic.variable} ${latin.variable}`}><body>{children}</body></html>;
}
