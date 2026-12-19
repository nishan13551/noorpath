"use client";
import { useEffect, useSyncExternalStore } from "react";

/** Must match AUDIO_CACHE in public/sw.js. */
export const AUDIO_CACHE = "noor-audio-v1";
const PAGE_CACHE = "noor-pages-v1";

/** url → download progress (0–1), or "done" once the whole file is stored. */
export type Downloads = Readonly<Record<string, number | "done">>;

let state: Downloads = {};
let loaded = false;
const listeners = new Set<() => void>();
const controllers = new Map<string, AbortController>();

function update(url: string, value: number | "done" | null) {
  const next = { ...state };
  if (value === null) delete next[url];
  else next[url] = value;
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const supported = () => typeof window !== "undefined" && "caches" in window;

async function load() {
  if (loaded || !supported()) return;
  loaded = true;
  try {
    const keys = await (await caches.open(AUDIO_CACHE)).keys();
    for (const request of keys) update(request.url, "done");
  } catch {
    // Storage can be unavailable in private windows; downloads stay disabled.
  }
}

export function useDownloads() {
  useEffect(() => void load(), []);
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export const canDownload = supported;

/**
 * Stores a full-surah recording for offline playback. A readable (CORS) response
 * lets the service worker answer range requests for seeking; otherwise the opaque
 * response is still stored and played from the start.
 */
export async function download(url: string, extras: string[] = []) {
  if (!supported() || controllers.has(url)) return;
  const controller = new AbortController();
  controllers.set(url, controller);
  update(url, 0);
  try {
    void navigator.storage?.persist?.().catch(() => false);
    let response: Response;
    try {
      response = await fetch(url, { mode: "cors", signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      const total = Number(response.headers.get("content-length")) || 0;
      if (response.body && total) {
        const reader = response.body.getReader();
        const chunks: Uint8Array<ArrayBuffer>[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          received += value.length;
          update(url, Math.min(0.99, received / total));
        }
        response = new Response(new Blob(chunks, { type: response.headers.get("content-type") || "audio/mpeg" }), {
          headers: { "Content-Type": response.headers.get("content-type") || "audio/mpeg", "Content-Length": String(received) },
        });
      }
    } catch (error) {
      if (controller.signal.aborted) throw error;
      response = await fetch(url, { mode: "no-cors", signal: controller.signal });
    }
    await (await caches.open(AUDIO_CACHE)).put(url, response);
    // The page, its timings and text are small; keep them for opening the app offline.
    const pages = await caches.open(PAGE_CACHE);
    await Promise.all(extras.map((extra) => pages.add(extra).catch(() => undefined)));
    update(url, "done");
    return true;
  } catch (error) {
    update(url, null);
    if (controller.signal.aborted) return false;
    throw error;
  } finally {
    controllers.delete(url);
  }
}

export async function removeDownload(url: string) {
  controllers.get(url)?.abort();
  if (supported()) await (await caches.open(AUDIO_CACHE)).delete(url);
  update(url, null);
}

export function registerServiceWorker() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
}
