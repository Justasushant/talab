import type { Metadata, Viewport } from "next";
import "@fontsource-variable/google-sans-flex/rond.css";
import "@fontsource-variable/noto-sans-devanagari/wght.css";
import "@fontsource-variable/noto-sans-bengali/wght.css";
import "@fontsource-variable/noto-sans-tamil/wght.css";
import "@fontsource-variable/noto-sans-telugu/wght.css";
import "@fontsource-variable/noto-sans-gujarati/wght.css";
import "@fontsource-variable/noto-sans-kannada/wght.css";
import "@fontsource-variable/noto-sans-malayalam/wght.css";
import "@fontsource-variable/noto-sans-gurmukhi/wght.css";
import "@fontsource-variable/noto-sans-oriya/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Talab",
  description: "Someone to talk to when a craving comes, in Hindi, English and nine other Indian languages.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0f11" },
  ] };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn">
      <body>{children}</body>
    </html>
  );
}
