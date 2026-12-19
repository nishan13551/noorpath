"use client";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { ChevronDown } from "lucide-react";
import { tafsirEditions, tafsirOrder, type TafsirId } from "@/lib/tafsir";
import { useApp, useUI } from "./store";

async function load(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error();
  return (await response.json()) as { text: string | null };
}

/** The chosen Bengali tafsir for one ayah, loaded when the reader opens it. */
export default function Tafsir({ id, ayah }: { id: number; ayah: number }) {
  const { p, set, ready } = useApp();
  const { t, number } = useUI();
  const [open, setOpen] = useState(false);
  const edition = tafsirEditions[p.tafsir];
  const { data, error, isLoading, mutate } = useSWR(
    open && ready ? `/api/tafsir/${id}/${ayah}?edition=${p.tafsir}` : null,
    load,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  return (
    <details className="meaning-notes meaning-tafsir" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t("তাফসীর", "Tafsir (Bengali)")} <ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="reciter-select tafsir-select">
        <label htmlFor="tafsir-edition">{t("তাফসীর গ্রন্থ", "Tafsir")}</label>
        <select id="tafsir-edition" value={p.tafsir} disabled={!ready} onChange={(event) => {
          const tafsir = event.target.value as TafsirId;
          set((old) => ({ ...old, tafsir }));
        }}>
          {tafsirOrder.map((value) => <option key={value} value={value}>{t(tafsirEditions[value].bn, tafsirEditions[value].en)}</option>)}
        </select>
      </div>
      <div className="tafsir-body" aria-live="polite" aria-busy={isLoading}>
        {error ? (
          <p role="status">
            {t("তাফসীর লোড করা যায়নি।", "Could not load the tafsir.")}{" "}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => mutate()}>{t("আবার চেষ্টা করুন", "Try again")}</button>
          </p>
        ) : !data ? (
          <p role="status">{t("তাফসীর লোড হচ্ছে…", "Loading the tafsir…")}</p>
        ) : data.text ? (
          data.text.split(/\n+/).filter(Boolean).map((paragraph, index) => <p key={index} lang="bn">{paragraph}</p>)
        ) : (
          <p>
            {t("এই গ্রন্থে এই আয়াতের আলাদা তাফসীর নেই; সম্ভবত পাশের আয়াতের সঙ্গে একসাথে ব্যাখ্যা করা হয়েছে।", "This tafsir has no separate entry for this ayah; it is probably explained together with a nearby ayah.")}
            {ayah > 1 && <> <Link className="link" href={ayah === 2 ? `/meaning/${id}` : `/meaning/${id}/${ayah - 1}`}>{t(`আয়াত ${number(ayah - 1)} দেখুন`, `See ayah ${ayah - 1}`)}</Link></>}
          </p>
        )}
      </div>
      <p className="tafsir-credit">
        {t(edition.bn, edition.en)} · {edition.by} · <a className="link" href={edition.source}>{t("উৎস", "Source")}</a> · {t("মাধ্যম", "via")} <a className="link" href="https://github.com/spa5k/tafsir_api">Tafsir API</a>
      </p>
    </details>
  );
}
