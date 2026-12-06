import type { Metadata, Viewport } from "next";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource/amiri-quran/400.css";
import "./globals.css";
import Shell from "@/components/Shell";
import { Provider } from "@/components/store";
export const metadata: Metadata = {
  title: "নূরপাঠ — কুরআন পড়তে পড়তেই আরবি শিখুন",
  description: "তিলাওয়াত শুনুন, আয়াত পড়ুন এবং বাংলায় শব্দের অর্থ শিখুন।",
  other: { google: "notranslate" },
};
export const viewport: Viewport = {
  themeColor: "#f6f0e5",
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
