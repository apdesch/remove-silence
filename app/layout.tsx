import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import buildThemeCss from "@/lib/theme/themeCss";
import { DEFAULT_THEME_ID, THEMES } from "@/lib/theme/themes";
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

const metadata: Metadata = {
  title: "Remove Silence",
  description: "Mark and remove silent parts of spoken audio and video."
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html
    lang="en"
    data-theme={DEFAULT_THEME_ID}
    className={`${fontClasses} h-full antialiased`}
  >
    <head>
      <style dangerouslySetInnerHTML={themeCss} />
    </head>
    <body className="flex min-h-full flex-col">{children}</body>
  </html>
);

export { metadata };
export default RootLayout;
