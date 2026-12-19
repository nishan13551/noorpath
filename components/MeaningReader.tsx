"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { chapters } from "@/lib/content";
import type { bengaliMeaning } from "@/lib/bengali-translation";
import { useUI } from "./store";
import Tafsir from "./Tafsir";

function ayahLink(id: number, ayah: number) {
  return ayah === 1 ? `/meaning/${id}` : `/meaning/${id}/${ayah}`;
}

// The published edition uses only <b> for emphasis. All other text remains escaped.
function editionText(text: string) {
  return text.split(/<b>([\s\S]*?)<\/b>/g).map((part, index) =>
    index % 2 ? <strong key={index}>{part}</strong> : part,
  );
}

export default function MeaningReader({
  id,
  ayah,
  arabic,
  passage,
}: {
  id: number;
  ayah: number;
  arabic: string;
  passage: Awaited<ReturnType<typeof bengaliMeaning>>;
}) {
  const router = useRouter();
  const { t, number, surah } = useUI();
  const { count } = chapters[id - 1];
  const { metadata, translation, notes } = passage;
  const reference = `${id}:${ayah}`;
  const ayahLabel = t("আয়াত", "Ayah");

  return (
    <div className="container meaning-reader">
      <Link href="/meaning" className="view-all"><ArrowLeft size={16} /> {t("সব সূরার বাংলা অর্থ", "All surah meanings")}</Link>
      <header className="meaning-header">
        <div>
          <p className="meaning-kicker">{t("আয়াতে আয়াতে কুরআন", "Quran, ayah by ayah")}</p>
          <h1>{surah(id)}</h1>
        </div>
        <form key={reference} className="meaning-jump" onSubmit={(event) => {
          event.preventDefault();
          const target = Number(new FormData(event.currentTarget).get("ayah"));
          if (target !== ayah) router.push(ayahLink(id, target));
        }}>
          <label htmlFor="meaning-ayah">{t("আয়াতে যান", "Go to ayah")}</label>
          <div>
            <select id="meaning-ayah" name="ayah" defaultValue={ayah}>
              {Array.from({ length: count }, (_, index) => index + 1).map((value) =>
                <option key={value} value={value}>{number(value)}</option>,
              )}
            </select>
            <button type="submit" className="btn btn-secondary">{t("যান", "Go")}</button>
          </div>
        </form>
      </header>

      <article className="meaning-page" aria-labelledby="ayah-reference">
        <div className="meaning-folio">
          <h2 id="ayah-reference">{ayahLabel} {number(reference)}</h2>
          <span>{t(`${number(count)}-এর মধ্যে ${number(ayah)}`, `${number(ayah)} of ${number(count)}`)}</span>
        </div>
        <p className="meaning-arabic arabic" lang="ar" dir="rtl">{arabic}</p>
        <section className="meaning-translation" aria-labelledby="translation-title">
          <h3 id="translation-title" className="meaning-kicker">{t("বাংলা অনুবাদ", "Bengali translation")}</h3>
          <p lang="bn">{editionText(translation)}</p>
        </section>
        {notes && (
          <details key={reference} className="meaning-notes">
            <summary>{t("অনুবাদকের টীকা", "Translator’s notes")} <ChevronDown size={17} aria-hidden="true" /></summary>
            <p lang="bn">{editionText(notes)}</p>
          </details>
        )}
        <Tafsir key={`tafsir-${reference}`} id={id} ayah={ayah} />
      </article>

      <nav className="meaning-steps" aria-label={t("আয়াতের নেভিগেশন", "Ayah navigation")}>
        {ayah > 1
          ? <Link className="btn btn-secondary" href={ayahLink(id, ayah - 1)}><ArrowLeft size={17} /> {t("আগের আয়াত", "Previous ayah")}</Link>
          : <button className="btn btn-secondary" disabled><ArrowLeft size={17} /> {t("আগের আয়াত", "Previous ayah")}</button>}
        {ayah < count
          ? <Link className="btn btn-primary" href={ayahLink(id, ayah + 1)}>{t("পরের আয়াত", "Next ayah")} <ArrowRight size={17} /></Link>
          : id < chapters.length
            ? <Link className="btn btn-primary" href={ayahLink(id + 1, 1)}>{t("পরের সূরা", "Next surah")} <ArrowRight size={17} /></Link>
            : <Link className="btn btn-primary" href="/meaning">{t("সূরার তালিকা", "Surah list")} <ArrowRight size={17} /></Link>}
      </nav>

      <div className="meaning-credits">
        <Link className="view-all" href={`/surah/${id}#a${ayah}`}><BookOpen size={17} /> {t("মূল পাঠ খুলুন ও তিলাওয়াত শুনুন", "Open in the reader to listen")}</Link>
        <p>{t("অনুবাদ: ড. আবু বকর মুহাম্মাদ যাকারিয়া", `Translation: ${metadata.translator}`)} · <a className="link" href={`${metadata.source}/${id}/${ayah}`}>QuranEnc.com</a> · {t("সংস্করণ", "Version")} {number(metadata.version)}</p>
        <p>{t("আরবি পাঠ:", "Arabic text:")} <a className="link" href="https://tanzil.net/">Tanzil</a> · <a className="link" href={`https://quran.com/bn/${id}/${ayah}/translations`}>{t("Quran.com-এ অন্য অনুবাদ দেখুন", "Compare translations on Quran.com")}</a></p>
      </div>
    </div>
  );
}
