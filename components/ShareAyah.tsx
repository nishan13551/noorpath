"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { plain, type Verse } from "@/lib/content";
import { drawAyahCard } from "@/lib/share-image";
import { useApp, useUI } from "./store";

/** Shows the ayah as a picture card; Share sends it to WhatsApp, Instagram and others. */
export default function ShareAyah({ verse, onClose }: { verse: Verse; onClose: () => void }) {
  const { notify } = useApp();
  const { t, number, surah } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [failed, setFailed] = useState(false);
  const [id, ayah] = verse.verse_key.split(":").map(Number);
  const reference = `${t("সূরা", "Surah")} ${surah(id)} · ${number(`${id}:${ayah}`)}`;
  const link = typeof location === "undefined" ? "" : `${location.origin}/surah/${id}#a${ayah}`;

  useEffect(() => {
    const panel = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    panel?.showModal();
    return () => opener?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let url = "";
    let cancelled = false;
    drawAyahCard({
      arabic: verse.text_uthmani,
      translation: verse.translations[0] ? plain(verse.translations[0].text).trim() : "",
      reference,
      brand: "নূরপাঠ",
      site: location.host,
    })
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
        setFile(new File([blob], `noorpath-${id}-${ayah}.png`, { type: "image/png" }));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [verse, reference, id, ayah]);

  const [copied, setCopied] = useState(false);
  const canCopy = !!file && typeof ClipboardItem !== "undefined" && !!navigator.clipboard?.write;
  async function copy() {
    if (!file) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      setCopied(true);
      notify(t("ছবি কপি হয়েছে — যেকোনো জায়গায় পেস্ট করুন।", "Picture copied — paste it anywhere."));
    } catch {
      notify(t("কপি করা যায়নি। ছবিটি সেভ করুন।", "Could not copy. Save the picture instead."));
    }
  }

  const canShare = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: reference, text: `${reference}\n${link}` });
    } catch (error) {
      if ((error as Error).name !== "AbortError") notify(t("শেয়ার করা যায়নি। ছবিটি সেভ করে শেয়ার করুন।", "Could not share. Save the picture and share it instead."));
    }
  }

  function save() {
    if (!file || !preview) return;
    const a = document.createElement("a");
    a.href = preview;
    a.download = file.name;
    a.click();
    notify(t("ছবি সেভ হয়েছে।", "Picture saved."));
  }

  return (
    <dialog ref={dialog} className="listen-picker share-ayah" aria-labelledby="share-title" onClose={onClose}>
      <div className="picker-heading">
        <h2 id="share-title">{t("ছবি হিসেবে শেয়ার করুন", "Share as a picture")}</h2>
        <button className="icon-btn" aria-label={t("বন্ধ করুন", "Close")} onClick={() => dialog.current?.close()}><X size={22} /></button>
      </div>
      <div className="share-preview" role="status" aria-live="polite">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`${reference} — ${t("আয়াতের ছবি", "picture of the ayah")}`} width={1080} height={1350} />
        ) : failed ? t("ছবি তৈরি করা যায়নি।", "Could not make the picture.") : t("ছবি তৈরি হচ্ছে…", "Making the picture…")}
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
