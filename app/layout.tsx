import type { Metadata } from "next";
import type { FC } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import buildThemeCss from "@/lib/theme/themeCss";
import { DEFAULT_THEME_ID, THEMES } from "@/lib/theme/themes";
import { buildThemeScript } from "@/lib/theme/themeSettings";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"]
});
const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"]
});
const fontClasses = `${inter.variable} ${jetBrainsMono.variable}`;
const themeCss = { __html: buildThemeCss(THEMES) };
const themeScript = { __html: buildThemeScript() };

const metadata: Metadata = {
  title: "Remove Silence",
  description: "Mark and remove silent parts of spoken audio and video."
};

const RootLayout: FC<LayoutProps<"/">> = ({ children }) => (
  <html
    lang="en"
    data-theme={DEFAULT_THEME_ID}
    data-appearance="system"
    className={`${fontClasses} h-full antialiased`}
    suppressHydrationWarning
  >
    <head>
      <style dangerouslySetInnerHTML={themeCss} />
      <script dangerouslySetInnerHTML={themeScript} />
    </head>
    <body>{children}</body>
  </html>
);

export { metadata };
export default RootLayout;
