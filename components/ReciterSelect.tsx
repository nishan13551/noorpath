"use client";
import { reciterOrder, reciters } from "@/lib/content";
import type { ReciterId } from "@/lib/progress";
import { useApp } from "./store";

export default function ReciterSelect({ id }: { id: string }) {
  const { p, set, ready } = useApp();
  return (
    <div className="reciter-select">
      <label htmlFor={id}>কারি নির্বাচন</label>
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
          <option key={reciter} value={reciter}>{reciters[reciter].label}</option>
        ))}
      </select>
    </div>
  );
}
