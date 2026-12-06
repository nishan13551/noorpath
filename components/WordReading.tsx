import { wordReading } from "@/lib/pronounce";
import type { Word } from "@/lib/content";
import { useUI } from "./store";

export default function WordReading({ word, verseEnd }: { word: Word; verseEnd: boolean }) {
  const { t } = useUI();
  const reading = wordReading(word.text_uthmani, word.transliteration.text, verseEnd);
  return (
    <div className="reading-forms">
      {reading.bengali && (
        <p className="practice-pron">
          <span>{verseEnd ? t("আয়াত শেষে থামলে", "At an ayah-end pause") : t("বাংলা উচ্চারণ (সহায়ক)", "Bangla reading aid")}</span>
          <strong lang="bn">{reading.bengali}</strong>
        </p>
      )}
      {reading.latin && (
        <p className="practice-spelling"><span>{t("লাতিন বানান", "Latin transliteration")}</span> <bdi lang="en">{reading.latin}</bdi></p>
      )}
      {reading.connected && (
        <p className="practice-connected">
          {t("না থেমে পড়লে (সহায়ক)", "Connected form (reading aid)")} <bdi lang="bn">{reading.connected}</bdi>
        </p>
      )}
    </div>
  );
}
