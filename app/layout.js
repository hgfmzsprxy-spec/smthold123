import BrandGradientDefs from "./components/BrandGradientDefs";
import FirstPaintScript from "./components/FirstPaintScript";
import "./globals.css";
import KomerzaScript from "./components/KomerzaScript";
import SiteProtection from "./components/SiteProtection";
import BioAutoplayGestureBridge from "./components/BioAutoplayGestureBridge";
import { createSiteMetadata } from "../lib/site-metadata";

export const metadata = {
  ...createSiteMetadata(),
  manifest: "/site.webmanifest",
  icons: {
    icon: "/images/phantom.png",
    apple: "/images/phantom.png",
    shortcut: "/images/phantom.png",
  },
};

export const viewport = {
  width: 1440,
  initialScale: 0.25,
  minimumScale: 0.1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <FirstPaintScript />
        <BrandGradientDefs />
        <SiteProtection />
        <KomerzaScript />
        <BioAutoplayGestureBridge />
        {children}
      </body>
    </html>
  );
}
