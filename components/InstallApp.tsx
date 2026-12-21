"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, MoreHorizontal, PlusSquare, Share, X } from "lucide-react";
import { useApp, useUI } from "./store";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window { __installPrompt?: PromptEvent | null }
}

type Mode = "installed" | "prompt" | "ios" | "other";

function subscribe(onChange: () => void) {
  const media = matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onChange);
  addEventListener("noor:installable", onChange);
  addEventListener("appinstalled", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    removeEventListener("noor:installable", onChange);
    removeEventListener("appinstalled", onChange);
  };
}

function current(): Mode {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (matchMedia("(display-mode: standalone)").matches || nav.standalone) return "installed";
  if (window.__installPrompt) return "prompt";
  // iPhone and iPad (iPadOS reports itself as a Mac with touch).
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) return "ios";
  return "other";
}

/** How this browser can add the app to the home screen; "installed" when it already runs as one. */
export function useInstall() {
  // Before hydration nothing is known, so nothing is shown.
  const mode = useSyncExternalStore<Mode>(subscribe, current, () => "installed");
  const [guide, setGuide] = useState(false);
  async function install() {
    const event = window.__installPrompt;
    if (event) {
      window.__installPrompt = null;
      await event.prompt();
      dispatchEvent(new Event("noor:installable"));
    } else setGuide(true);
  }
  return { mode, install, guide, closeGuide: () => setGuide(false) };
}

/** Step-by-step help for browsers that cannot install with one tap (Safari on iPhone, and others). */
export function InstallGuide({ ios, onClose }: { ios: boolean; onClose: () => void }) {
  const { t } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => opener?.focus({ preventScroll: true });
  }, []);
  const steps = ios
    ? [
        { Icon: Share, text: t("Safari-তে নিচের শেয়ার বোতামে চাপুন (না দেখলে ••• চাপুন)।", "In Safari, tap the Share button (or ••• first if you don't see it).") },
        { Icon: PlusSquare, text: t("নিচে নেমে “Add to Home Screen” চাপুন।", "Scroll down and tap “Add to Home Screen”.") },
        { Icon: Download, text: t("উপরে ডানে “Add” চাপুন। হোম স্ক্রিনে নূরপাঠ চলে আসবে।", "Tap “Add” at the top right. Noorpath appears on your home screen.") },
      ]
    : [
        { Icon: MoreHorizontal, text: t("ব্রাউজারের মেনু (⋮) খুলুন।", "Open the browser menu (⋮).") },
        { Icon: PlusSquare, text: t("“Install app” বা “Add to Home screen” চাপুন।", "Tap “Install app” or “Add to Home screen”.") },
        { Icon: Download, text: t("“Install” চাপুন। হোম স্ক্রিনে নূরপাঠ চলে আসবে।", "Tap “Install”. Noorpath appears on your home screen.") },
      ];
  return (
    <dialog ref={dialog} className="listen-picker install-guide" aria-labelledby="install-title" onClose={onClose}>
      <div className="picker-heading">
        <h2 id="install-title">{t("অ্যাপ হিসেবে যোগ করুন", "Add as an app")}</h2>
        <button className="icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={22} /></button>
      </div>
      <ol className="install-steps">
        {steps.map(({ Icon, text }, i) => (
          <li key={i}><span className="install-step-icon" aria-hidden="true"><Icon size={20} /></span><span>{text}</span></li>
        ))}
      </ol>
      <button className="btn btn-primary" onClick={() => dialog.current?.close()}>{t("ঠিক আছে", "Got it")}</button>
    </dialog>
  );
}

/** "Install app" button for the settings menu. */
export function InstallButton() {
  const { t } = useUI();
  const { mode, install, guide, closeGuide } = useInstall();
  if (mode === "installed") return null;
  return (
    <>
      <button className="btn btn-primary btn-sm install-button" onClick={install}>
        <Download size={16} aria-hidden="true" /> {t("অ্যাপ ইনস্টল করুন", "Install app")}
      </button>
      {guide && <InstallGuide ios={mode === "ios"} onClose={closeGuide} />}
    </>
  );
}

/** A card on the home page offering the app; it can be closed for good. */
export function InstallCard() {
  const { p, set, ready } = useApp();
  const { t } = useUI();
  const { mode, install, guide, closeGuide } = useInstall();
  if (!ready || mode === "installed" || p.installDismissed) return null;
  return (
    <section className="install-card" aria-labelledby="install-card-title">
      <span className="install-card-icon" aria-hidden="true"><Download size={22} /></span>
      <div>
        <h2 id="install-card-title">{t("নূরপাঠ অ্যাপ হিসেবে রাখুন", "Keep Noorpath as an app")}</h2>
        <p>{t("হোম স্ক্রিন থেকে এক চাপে খুলুন, পুরো স্ক্রিনে।", "Open it in one tap from your home screen, full screen.")}</p>
        <button className="btn btn-primary btn-sm" onClick={install}>{mode === "prompt" ? t("ইনস্টল করুন", "Install") : t("কীভাবে করবেন", "Show me how")}</button>
      </div>
      <button className="icon-btn install-card-close" aria-label={t("বন্ধ করুন", "Close")} onClick={() => set((o) => ({ ...o, installDismissed: true }))}><X size={20} /></button>
      {guide && <InstallGuide ios={mode === "ios"} onClose={closeGuide} />}
    </section>
  );
}
