"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, FolderOpen, Monitor, MousePointerClick, Move, Power, ShieldCheck, X } from "lucide-react";
import { useUI } from "./store";

/** Built by desktop-widget/build.ps1. */
const file = "/downloads/NoorpathPlayer.exe";

const noChange = () => () => {};
/** The widget runs on Windows 10 and 11 desktops only. */
const isWindows = () => /Windows NT/.test(navigator.userAgent);

/** Step-by-step install of the desktop player widget. */
function WidgetGuide({ onClose }: { onClose: () => void }) {
  const { t } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    return () => opener?.focus({ preventScroll: true });
  }, []);
  const steps = [
    {
      Icon: Download,
      text: t("নিচের বোতাম চেপে NoorpathPlayer.exe ডাউনলোড করুন (১১ MB)।", "Download NoorpathPlayer.exe with the button below (11 MB)."),
      more: t("ব্রাউজার “সাধারণত ডাউনলোড হয় না” বললে ••• চেপে “Keep” বেছে নিন।", "If the browser says it isn't commonly downloaded, open ••• and choose “Keep”."),
    },
    {
      Icon: FolderOpen,
      text: t("ডাউনলোড হওয়া ফাইলটি খুলুন (ডাউনলোড ফোল্ডারে আছে)।", "Open the downloaded file (it's in your Downloads folder)."),
    },
    {
      Icon: ShieldCheck,
      text: t("“Windows protected your PC” দেখালে “More info” চাপুন, তারপর “Run anyway”।", "If you see “Windows protected your PC”, click “More info”, then “Run anyway”."),
      more: t("নতুন অ্যাপের জন্য Windows এটা দেখায়; শুধু প্রথমবার।", "Windows shows this for new apps; only the first time."),
    },
    {
      Icon: Monitor,
      text: t("ডেস্কটপের উপরে ডানে প্লেয়ার কার্ড চলে আসবে। এটি সব উইন্ডোর পেছনে, ডেস্কটপেই থাকে।", "The player card appears at the top right of your desktop. It stays on the desktop, behind your windows."),
    },
    {
      Icon: Move,
      text: t("উপরের সারি ধরে টেনে যেখানে খুশি রাখুন; জায়গাটি মনে থাকবে।", "Drag it by the top row to wherever you like; it remembers the place."),
    },
    {
      Icon: Power,
      text: t("কার্ডে রাইট-ক্লিক (বা ⋮) করে “Start with Windows” চালু করুন, যাতে কম্পিউটার চালু হলেই থাকে।", "Right-click the card (or ⋮) and turn on “Start with Windows”, so it's there whenever the PC starts."),
    },
    {
      Icon: MousePointerClick,
      text: t("ডানে সূরা, কারি ও ভলিউম বেছে নিন; বাঁয়ে চালু, থামানো, আগের-পরের সূরা।", "Choose the surah, reciter and volume on the right; play, pause and skip on the left."),
    },
  ];
  return (
    <dialog ref={dialog} className="listen-picker install-guide widget-guide" aria-labelledby="widget-title" onClose={onClose}>
      <div className="picker-heading">
        <h2 id="widget-title">{t("ডেস্কটপ প্লেয়ার (Windows)", "Desktop player (Windows)")}</h2>
        <button className="icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={22} /></button>
      </div>
      <p className="widget-intro">
        {t("সূরা প্লেয়ারটি আপনার কম্পিউটারের ডেস্কটপে একটি ছোট কার্ড হিসেবে থাকবে। Windows 10 বা 11 ও ইন্টারনেট লাগবে।",
          "The surah player lives on your computer's desktop as a small card. Needs Windows 10 or 11 and the internet.")}
      </p>
      <ol className="install-steps">
        {steps.map(({ Icon, text, more }, i) => (
          <li key={i}>
            <span className="install-step-icon" aria-hidden="true"><Icon size={20} /></span>
            <span>{text}{more && <small className="widget-step-note">{more}</small>}</span>
          </li>
        ))}
      </ol>
      <a className="btn btn-primary" href={file} download>
        <Download size={18} aria-hidden="true" /> {t("NoorpathPlayer.exe ডাউনলোড করুন", "Download NoorpathPlayer.exe")}
      </a>
      <p className="widget-remove">
        {t("সরাতে: ⋮ থেকে “Start with Windows” বন্ধ করুন, তারপর “Close widget”, এবং ফাইলটি মুছে দিন।",
          "To remove it: turn off “Start with Windows” from ⋮, choose “Close widget”, then delete the file.")}
      </p>
    </dialog>
  );
}

/** "Desktop player" entry for the settings menu, shown on Windows computers only. */
export function DesktopWidgetButton() {
  const { t } = useUI();
  const windows = useSyncExternalStore(noChange, isWindows, () => false);
  const [open, setOpen] = useState(false);
  if (!windows) return null;
  return (
    <>
      <button className="btn btn-secondary btn-sm install-button" onClick={() => setOpen(true)}>
        <Monitor size={16} aria-hidden="true" /> {t("ডেস্কটপ প্লেয়ার", "Desktop player")}
      </button>
      {open && <WidgetGuide onClose={() => setOpen(false)} />}
    </>
  );
}
