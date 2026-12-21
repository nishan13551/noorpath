import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import "./designs.css";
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
// Self-hosted at build time. The Bangla font is preloaded and gets a
// size-matched fallback, so text does not jump when it arrives.
const bangla = Hind_Siliguri({
  // 700 is drawn with the 600 face: two fewer files on the first visit.
  weight: ["400", "500", "600"],
  subsets: ["bengali", "latin"],
  display: "swap",
  variable: "--font-bangla",
});
const arabic = Amiri_Quran({
  weight: "400",
  subsets: ["arabic"],
  display: "swap",
  preload: false,
  variable: "--font-arabic",
});

const lookScript = `try{var l=JSON.parse(localStorage.getItem("noor:look")||"{}"),d=document.documentElement;d.dataset.theme=l.dark?"dark":"light";d.dataset.palette=/^(rose|olive|amethyst|slate|saffron)$/.test(l.palette)?l.palette:"iznik";d.dataset.layout="pulse"}catch(e){}addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e;dispatchEvent(new Event("noor:installable"))});`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" data-layout="pulse" data-palette="iznik" className={`${bangla.variable} ${arabic.variable}`} suppressHydrationWarning>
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
