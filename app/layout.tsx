import "@fontsource-variable/instrument-sans";
import "@fontsource-variable/newsreader/standard.css";
import "@fontsource-variable/newsreader/standard-italic.css";
import "./styles.css";
import type { Metadata } from "next";
import { libraryOrigin } from "../lib/origin";

export const metadata: Metadata = {
  metadataBase: libraryOrigin,
  title: "AI in Healthcare — Deployed Library",
  description:
    "A curated collection of healthcare AI use cases, articles and social posts.",
  icons: {
    icon: "/assets/mark.png",
    apple: {
      url: "/icons/deployed-180.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  appleWebApp: { capable: true, title: "Deployed Library" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
