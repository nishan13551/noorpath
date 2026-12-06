"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, BookOpen, Layers, Bookmark, UserRound, Sun, Moon } from "lucide-react";
import { useApp } from "./store";

const links = [
  ["/", "হোম", House],
  ["/quran", "কুরআন", BookOpen],
  ["/learn", "শিখুন", Layers],
  ["/saved", "সংরক্ষিত", Bookmark],
] as const;

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <BookOpen size={20} />
    </span>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { p, set } = useApp();

  const current = (href: string) =>
    path === href || (href === "/quran" && path.startsWith("/surah/"));

  return (
    <>
      <a className="skip-link" href="#main">মূল অংশে যান</a>
      <header role="banner">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label="নূরপাঠ - হোম">
            <BrandMark />
            নূরপাঠ
          </Link>

          <nav className="nav-desktop" aria-label="প্রধান নেভিগেশন">
            {links.map(([href, label, Icon]) => (
              <Link key={href} className={current(href) ? "current" : ""} href={href} aria-current={current(href) ? "page" : undefined}>
                <Icon size={18} />
                {label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <button
              className="icon-btn"
              aria-label={p.dark ? "লাইট মোড" : "ডার্ক মোড"}
              onClick={() => set((o) => ({ ...o, dark: !o.dark }))}
            >
              {p.dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <Link href="/profile" className="avatar-btn" aria-label="প্রোফাইল">
              <UserRound size={20} />
            </Link>
          </div>
        </div>
      </header>

      <nav className="nav-mobile" aria-label="মোবাইল নেভিগেশন">
        <div className="nav-mobile-inner">
          {links.map(([href, label, Icon]) => (
            <Link key={href} className={current(href) ? "current" : ""} href={href} aria-current={current(href) ? "page" : undefined}>
              <Icon size={22} />
              {label}
            </Link>
          ))}
          <Link href="/profile" className={path === "/profile" ? "current" : ""} aria-current={path === "/profile" ? "page" : undefined}>
            <UserRound size={22} />
            প্রোফাইল
          </Link>
        </div>
      </nav>

      <main id="main" role="main">{children}</main>

      <footer role="contentinfo">
        <div className="container footer-inner">
          <div className="footer-brand">নূরপাঠ</div>
          <nav className="footer-links" aria-label="ফুটার লিংক">
            <Link href="/about">পরিচিতি ও উৎস</Link>
            <Link href="/privacy">গোপনীয়তা</Link>
            <Link href="/terms">শর্তাবলি</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
