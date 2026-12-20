import { chapters } from "@/lib/content";
import { surahHue } from "./useDailyVerse";

const made = new Map<number, string>();

/**
 * A square cover for the lock screen and Dynamic Island: the surah's colour and
 * its Arabic name, drawn like the surah tiles in the app. Cached per surah.
 */
export function surahArtwork(id: number): string | null {
  if (typeof document === "undefined") return null;
  const cached = made.get(id);
  if (cached) return cached;
  try {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d");
    if (!g) return null;
    const hue = surahHue(id);
    const base = g.createLinearGradient(0, 0, size, size);
    base.addColorStop(0, `hsl(${hue} 48% 38%)`);
    base.addColorStop(1, `hsl(${hue + 35} 55% 16%)`);
    g.fillStyle = base;
    g.fillRect(0, 0, size, size);
    const glow = g.createRadialGradient(size * .78, size * .18, 0, size * .78, size * .18, size * .45);
    glow.addColorStop(0, `hsl(${hue + 50} 70% 70% / .55)`);
    glow.addColorStop(1, "transparent");
    g.fillStyle = glow;
    g.fillRect(0, 0, size, size);
    g.strokeStyle = "rgb(255 255 255 / .18)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(size / 2, size / 2, size * .4, 0, Math.PI * 2);
    g.stroke();
    const arabic = getComputedStyle(document.documentElement).getPropertyValue("--font-arabic").trim();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.shadowColor = "rgb(0 0 0 / .35)";
    g.shadowBlur = 16;
    g.font = `110px ${arabic || ""} "Noto Naskh Arabic", serif`;
    g.direction = "rtl";
    g.fillText(chapters[id - 1]?.ar ?? "", size / 2, size / 2 + 6, size * .72);
    const url = canvas.toDataURL("image/png");
    made.set(id, url);
    return url;
  } catch {
    return null;
  }
}
