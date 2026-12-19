/** Draws an ayah card (Arabic, Bangla meaning, reference) as a PNG for sharing. */
export type AyahCard = { arabic: string; translation: string; reference: string; brand: string; site: string };

const W = 1080;
const H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function drawAyahCard(card: AyahCard): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const value = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  const bg = value("--bg", "#f6f0e5");
  const paper = value("--bg-elevated", "#fcf8ef");
  const text = value("--text", "#292521");
  const muted = value("--text-muted", "#5f534b");
  const primary = value("--primary", "#633e33");
  const line = value("--line", "#dcd1c1");
  const arabicFont = `${value("--font-arabic", "")}${value("--font-arabic", "") ? ", " : ""}"Amiri Quran", "Amiri", serif`;
  const banglaFont = `${value("--font-bangla", "")}${value("--font-bangla", "") ? ", " : ""}"Hind Siliguri", "Noto Sans Bengali", sans-serif`;
  await Promise.all([
    document.fonts.load(`64px ${arabicFont}`, card.arabic),
    document.fonts.load(`40px ${banglaFont}`, card.translation || card.reference),
    document.fonts.load(`600 40px ${banglaFont}`, card.brand),
  ]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = paper;
  roundRect(ctx, 48, 48, W - 96, H - 96, 36);
  ctx.fill();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3;
  roundRect(ctx, 72, 72, W - 144, H - 144, 26);
  ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.5;
  roundRect(ctx, 84, 84, W - 168, H - 168, 20);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = primary;
  ctx.font = `600 38px ${banglaFont}`;
  ctx.fillText(`۞ ${card.brand} ۞`, W / 2, 170);

  const width = W - 260;
  const top = 230;
  const bottom = H - 230;
  // Shrink the text until the whole ayah and its meaning fit on the card.
  let arabicSize = 66;
  let banglaSize = 38;
  let arabicLines: string[] = [];
  let banglaLines: string[] = [];
  const height = () => arabicLines.length * arabicSize * 1.95 + 70 + banglaLines.length * banglaSize * 1.6;
  for (let scale = 1; scale >= 0.4; scale -= 0.05) {
    arabicSize = Math.round(66 * scale);
    banglaSize = Math.max(24, Math.round(38 * scale));
    ctx.font = `${arabicSize}px ${arabicFont}`;
    ctx.direction = "rtl";
    arabicLines = wrap(ctx, card.arabic, width);
    ctx.direction = "ltr";
    ctx.font = `${banglaSize}px ${banglaFont}`;
    banglaLines = wrap(ctx, card.translation, width);
    if (height() <= bottom - top) break;
  }
  // A very long ayah: keep the Arabic whole and cut the meaning short.
  while (banglaLines.length > 1 && height() > bottom - top) banglaLines.pop();
  if (banglaLines.length && height() > bottom - top) banglaLines = [];
  const words = card.translation.split(/\s+/).filter(Boolean).length;
  if (banglaLines.length && banglaLines.join(" ").split(/\s+/).length < words)
    banglaLines[banglaLines.length - 1] = `${banglaLines[banglaLines.length - 1].replace(/[,;।.]?$/, "")} …`;

  let y = top + (bottom - top - height()) / 2 + arabicSize * 1.3;
  ctx.fillStyle = text;
  ctx.font = `${arabicSize}px ${arabicFont}`;
  ctx.direction = "rtl";
  for (const item of arabicLines) {
    ctx.fillText(item, W / 2, y);
    y += arabicSize * 1.95;
  }
  ctx.direction = "ltr";
  y += 10 - arabicSize * 0.6;
  if (banglaLines.length) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 90, y);
    ctx.lineTo(W / 2 + 90, y);
    ctx.stroke();
    y += 60 + banglaSize * 0.4;
    ctx.fillStyle = muted;
    ctx.font = `${banglaSize}px ${banglaFont}`;
    for (const item of banglaLines) {
      ctx.fillText(item, W / 2, y);
      y += banglaSize * 1.6;
    }
  }

  ctx.fillStyle = primary;
  ctx.font = `600 34px ${banglaFont}`;
  ctx.fillText(card.reference, W / 2, H - 170);
  ctx.fillStyle = muted;
  ctx.font = `26px ${banglaFont}`;
  ctx.fillText(card.site, W / 2, H - 122);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error("No image"))), "image/png"));
}
