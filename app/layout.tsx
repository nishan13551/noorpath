import type { Metadata, Viewport } from "next";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource/amiri-quran/400.css";
import "./globals.css";
import Shell from "@/components/Shell";
import { Provider } from "@/components/store";
import { siteUrl } from "@/lib/site";

const siteTitle = "নূরপাঠ — কুরআন পড়ুন, শব্দে শব্দে বুঝুন";
const siteDescription = "তিলাওয়াত শুনুন, আয়াত পড়ুন এবং বাংলায় শব্দের অর্থ শিখুন।";
const shareImage = {
  url: "/noorpath-share.png",
  width: 1200,
  height: 630,
  alt: "নূরপাঠ — কুরআন পড়ুন, শব্দে শব্দে বুঝুন। পাশে খোলা বইয়ের চিত্র।",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  appleWebApp: { capable: true, title: "নূরপাঠ" },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName: "নূরপাঠ · Noorpath",
    locale: "bn_BD",
    type: "website",
    images: [shareImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [shareImage],
  },
  other: { google: "notranslate" },
};
export const viewport: Viewport = {
  themeColor: "#f6f0e5",
  viewportFit: "cover",
};
const lookScript = `try{var l=JSON.parse(localStorage.getItem("noor:look")||"{}"),d=document.documentElement;d.dataset.theme=l.dark?"dark":"light";if(/^(madinah|layl|iznik|desert)$/.test(l.palette))d.dataset.palette=l.palette}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        {/* Apply the saved colour theme before the first paint, so it never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: lookScript }} />
      </head>
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
