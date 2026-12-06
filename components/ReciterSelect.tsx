"use client";
import { reciterOrder, reciters } from "@/lib/content";
import type { ReciterId } from "@/lib/progress";
import { useApp, useUI } from "./store";

export default function ReciterSelect({ id }: { id: string }) {
  const { p, set, ready } = useApp();
  const { t } = useUI();
  return (
    <div className="reciter-select">
      <label htmlFor={id}>{t("কারি নির্বাচন", "Reciter")}</label>
      <select
        id={id}
        value={p.reciter}
        disabled={!ready}
        onChange={(event) => {
          const reciter = event.target.value as ReciterId;
          set((previous) => ({ ...previous, reciter }));
        }}
      >
        {reciterOrder.map((reciter) => (
          <option key={reciter} value={reciter}>
            {t(reciter === "8" ? `${reciters[reciter].name} (${reciters[reciter].en})` : reciters[reciter].name, reciters[reciter].en)}
          </option>
        ))}
      </select>
    </div>
  );
}
