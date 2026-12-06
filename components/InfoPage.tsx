"use client";
import type { ReactNode } from "react";
import { useUI } from "./store";

export default function InfoPage({ title, bengali, english }: {
  title: [string, string];
  bengali: ReactNode;
  english: ReactNode;
}) {
  const ui = useUI();
  return (
    <div className="container">
      <header className="page-header"><h1>{ui.t(...title)}</h1></header>
      <article className="card card-padded">
        {ui.english ? english : bengali}
      </article>
    </div>
  );
}
