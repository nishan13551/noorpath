"use client";
import { useSyncExternalStore } from "react";
import type { Progress } from "@/lib/progress";
import { useApp } from "./store";

const observe = (callback: () => void) => {
  const watcher = new MutationObserver(callback);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-layout"] });
  return () => watcher.disconnect();
};
const fromPage = () => (document.documentElement.dataset.layout || "pulse") as Progress["layout"];

/**
 * The design in use. The server draws Pulse, the default; before saved settings
 * load, the attribute set before the first paint says which design to show.
 */
export function useLayout(): Progress["layout"] {
  const { p, ready } = useApp();
  const page = useSyncExternalStore(observe, fromPage, () => "pulse" as const);
  return ready ? p.layout : page;
}

/** Pulse and Bento replace the menus, the player and the home page. */
export const ownInterface = (layout: Progress["layout"]) => layout === "pulse" || layout === "bento";
