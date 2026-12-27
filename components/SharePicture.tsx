"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { drawCard, type Card } from "@/lib/share-image";
import { useApp, useUI } from "./store";
import { interfaceLanguage } from "@/lib/ui";
import { plain } from "@/lib/content";

export type ShareCard = Omit<Card, "brand" | "site">;
export type ShareLanguage = "bn" | "en";
/** `path` is the page the shared text links to; `name` is the saved file's name. */
type Props = { card: (language: ShareLanguage) => ShareCard; verseKey?: string; path: string; name: string; onClose: () => void };

/** Shows a card as a picture; Share sends it to WhatsApp, Instagram and others. */
export default function SharePicture({ card, verseKey, path, name, onClose }: Props) {
  const { notify, p } = useApp();
  const { t } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  const [language, setLanguage] = useState<ShareLanguage>(p.language);
  const [result, setResult] = useState<{ key: string; file: File; url: string } | { key: string }>();
  const selected = card(language);
  const title = selected.heading ?? selected.reference;
  const content = JSON.stringify(selected);
  const key = JSON.stringify([language, name, verseKey, content]);

  useEffect(() => {
    const panel = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    panel?.showModal();
    return () => opener?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let url = "";
    let cancelled = false;
    async function renderPicture() {
      const words = JSON.parse(content) as ShareCard;
      if (language === "en" && verseKey) {
        const { surahs } = await import("@/data/share-pickthall.json");
        const [surah, ayah] = verseKey.split(":").map(Number);
        const translation = surahs[surah - 1]?.[ayah - 1];
        if (!translation) throw new Error("English translation unavailable");
        words.translation = plain(translation);
        words.note = "English translation: M. Pickthall";
      }
      return drawCard({ ...words, brand: language === "bn" ? "নূরপাঠ" : "Noorpath", site: location.host });
    }
    renderPicture()
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setResult({ key, url, file: new File([blob], `noorpath-${name}-${language}.png`, { type: "image/png" }) });
      })
      .catch(() => !cancelled && setResult({ key }));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [content, key, language, name, verseKey]);

  const image = result?.key === key && "file" in result ? result : null;
  const file = image?.file;
  const [copiedFile, setCopiedFile] = useState<File>();
  const copied = !!file && copiedFile === file;
  const canCopy = !!file && typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;
  async function copy() {
    if (!file) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      setCopiedFile(file);
      notify(t("ছবি কপি হয়েছে — যেকোনো জায়গায় পেস্ট করুন।", "Picture copied — paste it anywhere."));
    } catch {
      notify(t("কপি করা যায়নি। ছবিটি সেভ করুন।", "Could not copy. Save the picture instead."));
    }
  }

  const canShare = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title, text: `${title}\n${location.origin}${path}` });
    } catch (error) {
      if ((error as Error).name !== "AbortError") notify(t("শেয়ার করা যায়নি। ছবিটি সেভ করে শেয়ার করুন।", "Could not share. Save the picture and share it instead."));
    }
  }

  function save() {
    if (!image) return;
    const a = document.createElement("a");
    a.href = image.url;
    a.download = image.file.name;
    a.click();
    notify(t("ছবি সেভ হয়েছে।", "Picture saved."));
  }

  return (
    <dialog ref={dialog} className="listen-picker share-ayah" aria-labelledby="share-title" onClose={onClose}>
      <div className="picker-heading share-heading">
        <h2 id="share-title">{t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")}</h2>
        <div className="share-language" role="group" aria-label={t("ছবির ভাষা", "Picture language")}>
          <button type="button" lang="bn" aria-pressed={language === "bn"} onClick={() => setLanguage("bn")}>বাংলা</button>
          <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button>
        </div>
        <button className="icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={22} /></button>
      </div>
      <div className="share-preview" role="status" aria-live="polite">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.url} lang={language} alt={`${title} — ${interfaceLanguage(language).t("শেয়ারের ছবি", "picture to share")}`} width={1080} height={1350} />
        ) : result?.key === key ? t("ছবি তৈরি করা যায়নি।", "Could not make the picture.") : t("ছবি তৈরি হচ্ছে…", "Making the picture…")}
      </div>
      <div className="share-actions">
        {canShare && (
          <button className="btn btn-primary" onClick={share}><Share2 size={18} /> {t("শেয়ার", "Share")}</button>
        )}
        {canCopy && (
          <button className="btn btn-secondary" onClick={copy}>{copied ? <Check size={18} /> : <Copy size={18} />} {copied ? t("কপি হয়েছে", "Copied") : t("ছবি কপি", "Copy picture")}</button>
        )}
        <button className={`btn ${canShare ? "btn-secondary" : "btn-primary"}`} disabled={!file} onClick={save}><Download size={18} /> {t("ছবি সেভ করুন", "Save picture")}</button>
      </div>
    </dialog>
  );
}
