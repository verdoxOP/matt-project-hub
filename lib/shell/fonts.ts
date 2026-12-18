import localFont from "next/font/local";

// Geist ships with the repo (app/fonts); variable fonts, so one file covers every weight
export const geistSans = localFont({
  src: "../../app/fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

export const geistMono = localFont({
  src: "../../app/fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const shellFontVars = `${geistSans.variable} ${geistMono.variable}`;
