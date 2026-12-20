"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, BookOpen, BookMarked, List, Layers, Languages, UserRound, Sun, Moon, EllipsisVertical, Palette, Search } from "lucide-react";
import { useApp, useUI } from "./store";
import ThemePicker from "./ThemePicker";
import dynamic from "next/dynamic";
import { useLayout } from "./useLayout";

// Whole new interfaces, loaded only for people who pick them.
import PulseShell from "./designs/PulseShell";
const BentoShell = dynamic(() => import("./designs/BentoShell"));

const links = [
  ["/", "হোম", "Home", House],
  ["/quran", "সূরা", "Surahs", List],
  ["/learn", "শিখুন", "Learn", Layers],
  ["/meaning", "বাংলা অর্থ", "Meanings", Languages],
] as const;
// On phones, Profile moves to the header so the bottom bar has room for Hifz.
const desktopLinks = [...links.slice(0, 3), ["/hifz", "হিফজ", "Hifz", BookMarked] as const, links[3]];

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <BookOpen size={20} />
    </span>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { p, set, ready, active, surahTrack } = useApp();
  const { t, english } = useUI();
  const layout = useLayout();

  const current = (href: string) =>
    path === href ||
    (href === "/quran" && path.startsWith("/surah/")) ||
    (href === "/meaning" && path.startsWith("/meaning/"));
  const themeAction = p.dark ? t("লাইট মোড", "Light mode") : t("ডার্ক মোড", "Dark mode");
  const ThemeIcon = p.dark ? Sun : Moon;

  function preferences(mobile = false) {
    return (
      <>
        <div className="language-switch" role="group" aria-label={t("ইন্টারফেসের ভাষা", "Interface language")}>
          <button lang="bn" aria-pressed={!english} disabled={!ready} onClick={() => set((o) => ({ ...o, language: "bn" }))}>বাংলা</button>
          <button lang="en" aria-pressed={english} disabled={!ready} onClick={() => set((o) => ({ ...o, language: "en" }))}>{mobile ? "English" : "EN"}</button>
        </div>
        <button className={mobile ? "mobile-theme-action" : "icon-btn"} aria-label={themeAction} disabled={!ready} onClick={() => set((o) => ({ ...o, dark: !o.dark }))}>
          {mobile ? <span className="mobile-theme-icon"><ThemeIcon aria-hidden="true" /></span> : <ThemeIcon aria-hidden="true" />}
          {mobile && themeAction}
        </button>
        {!mobile && (
          <>
            <button className="icon-btn theme-trigger" aria-label={t("থিম বদলান", "Change theme")} popoverTarget="theme-menu" disabled={!ready}>
              <Palette aria-hidden="true" />
            </button>
            <div id="theme-menu" className="theme-popover" popover="auto" role="group" aria-label={t("থিম", "Theme")}>
              <p className="mobile-settings-title">{t("থিম", "Theme")}</p>
              <ThemePicker />
            </div>
          </>
        )}
      </>
    );
  }

  if (layout === "pulse") return <PulseShell>{children}</PulseShell>;
  if (layout === "bento") return <BentoShell>{children}</BentoShell>;

  return (
    <>
      <a className="skip-link" href="#main">{t("মূল অংশে যান", "Skip to content")}</a>
      <header role="banner">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label={t("নূরপাঠ - হোম", "Noorpath – Home")}>
            <BrandMark />
            <span className="brand-text">
              {t("নূরপাঠ", "Noorpath")}
              {/* Shown by the Mushaf and Studio designs only. */}
              <span className="brand-tagline">{t("কুরআন পড়ুন, শব্দে শব্দে বুঝুন", "Read the Quran, word by word")}</span>
            </span>
          </Link>

          <nav className="nav-desktop" aria-label={t("প্রধান নেভিগেশন", "Main navigation")}>
            <span className="nav-heading" aria-hidden="true">{t("মেনু", "Menu")}</span>
            {desktopLinks.map(([href, label, en, Icon]) => (
              <Link key={href} className={current(href) ? "current" : ""} href={href} aria-current={current(href) ? "page" : undefined}>
                <Icon size={18} />
                {t(label, en)}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            {preferences()}
            <Link href="/profile" className="avatar-btn" aria-label={t("প্রোফাইল", "Profile")}>
              <UserRound size={20} />
            </Link>
          </div>
          <div className="mobile-actions">
          <Link href="/profile" className="icon-btn mobile-find mobile-profile" aria-label={t("প্রোফাইল", "Profile")} aria-current={path === "/profile" ? "page" : undefined}>
            <UserRound aria-hidden="true" />
          </Link>
          <Link href="/quran?find" className="icon-btn mobile-find" aria-label={t("সূরা খুঁজুন", "Find a surah")}>
            <Search aria-hidden="true" />
          </Link>
          <button className="icon-btn mobile-settings-trigger" aria-label={t("সেটিংস", "Settings")} popoverTarget="mobile-settings">
            <EllipsisVertical aria-hidden="true" />
          </button>
          <div id="mobile-settings" className="mobile-settings-panel" popover="auto" role="group" aria-label={t("সেটিংস", "Settings")}>
            <p className="mobile-settings-title">{t("সেটিংস", "Settings")}</p>
            <p className="mobile-settings-label">{t("ভাষা", "Language")}</p>
            {preferences(true)}
            <p className="mobile-settings-label theme-label">{t("থিম", "Theme")}</p>
            <ThemePicker />
          </div>
          </div>
        </div>
      </header>

      <nav className="nav-mobile" aria-label={t("মোবাইল নেভিগেশন", "Mobile navigation")}>
        <div className="nav-mobile-inner">
          {links.map(([href, label, en, Icon]) => (
            <Link key={href} className={current(href) ? "current" : ""} href={href} aria-current={current(href) ? "page" : undefined}>
              <Icon size={22} />
              {t(label, en)}
            </Link>
          ))}
          <Link href="/hifz" className={current("/hifz") ? "current" : ""} aria-current={current("/hifz") ? "page" : undefined}>
            <BookMarked size={22} />
            {t("হিফজ", "Hifz")}
          </Link>
        </div>
      </nav>

      <main id="main" role="main" tabIndex={-1}>{children}</main>

      <footer role="contentinfo" className={active || (surahTrack && path !== "/") ? "with-player" : undefined}>
        <div className="container footer-inner">
          <div className="footer-brand">{t("নূরপাঠ", "Noorpath")}</div>
          <nav className="footer-links" aria-label={t("ফুটার লিংক", "Footer links")}>
            <Link href="/about">{t("পরিচিতি ও উৎস", "About & sources")}</Link>
            <Link href="/privacy">{t("গোপনীয়তা", "Privacy")}</Link>
            <Link href="/terms">{t("শর্তাবলি", "Terms")}</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
