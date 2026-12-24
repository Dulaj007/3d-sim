import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { appName, siteUrl } from "@/lib/site";
import "./globals.css";

const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description =
  "Arrange 3D models in your browser, animate them with keyframes and export the scene as a 3D file, a picture or React Three Fiber code.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${appName}: arrange and animate 3D models`, template: `%s | ${appName}` },
  description,
  openGraph: { title: appName, description, url: "/", images: ["/docs/editor.webp"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#1c1d21" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
