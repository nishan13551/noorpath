import type { Metadata, Viewport } from "next";
import { Amiri_Quran, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import "./designs.css";
import Shell from "@/components/Shell";
import { Provider } from "@/components/store";
import { siteUrl } from "@/lib/site";

const siteTitle = "নূরপাঠ — বিনামূল্যে কুরআন তিলাওয়াত শুনুন ও বাংলা অর্থ পড়ুন | Noorpath";
const siteDescription =
  "বিনামূল্যে কুরআন শুনুন ও পড়ুন: ১১৪টি সূরা, ১২ জন ক্বারী, বাংলা অনুবাদ, শব্দে শব্দে অর্থ, তাফসির, হিফজ ও অফলাইন শোনা। Listen to the Quran online for free with Bangla translation — no sign-up, no ads, installable as an app.";
/** Phrases people search for; used in the keywords tag and on the repository. */
const keywords = [
  "কুরআন তিলাওয়াত", "কুরআন শুনুন", "বাংলা কুরআন", "কুরআন বাংলা অনুবাদ", "কুরআন শরীফ বাংলা", "আল কুরআন বাংলা",
  "সূরা বাংলা অর্থ", "শব্দে শব্দে কুরআন", "কুরআন অডিও", "কুরআন তাফসির বাংলা", "কুরআন হিফজ", "কুরআন অ্যাপ",
  "সূরা ইয়াসিন", "সূরা মুলক", "সূরা কাহফ", "সূরা আর রহমান", "রমজান সাহরি ইফতার",
  "listen to quran free", "quran listening website", "free quran app", "quran online", "quran audio mp3",
  "quran recitation online", "quran mp3 free", "quran player", "quran app for windows", "quran desktop app",
  "quran bangla translation", "bangla quran", "bengali quran", "quran with bengali meaning", "quran word by word",
  "quran tafsir bangla", "quran memorization app", "hifz app", "mishary alafasy", "yasser al dossary",
  "abdul basit quran", "offline quran", "al quran",
];
/** Structured data, so search engines know this is a free app with a Windows download. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: "নূরপাঠ · Noorpath", alternateName: ["Noorpath", "নূরপাঠ"], url: siteUrl, inLanguage: ["bn", "en", "ar"] },
    {
      "@type": "WebApplication",
      name: "Noorpath · নূরপাঠ",
      url: siteUrl,
      description: siteDescription,
      applicationCategory: "EducationalApplication",
      operatingSystem: "Any (web), Windows, Android, iOS",
      inLanguage: ["bn", "en", "ar"],
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      image: `${siteUrl}/noorpath-share.png`,
    },
    {
      "@type": "SoftwareApplication",
      name: "Noorpath Player for Windows",
      operatingSystem: "Windows 10, Windows 11",
      applicationCategory: "MultimediaApplication",
      downloadUrl: `${siteUrl}/downloads/NoorpathPlayer.exe`,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
  ],
};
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
  applicationName: "Noorpath · নূরপাঠ",
  keywords,
  category: "education",
  // Paste the code from Google Search Console into this Vercel environment variable.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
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
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      </head>
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
