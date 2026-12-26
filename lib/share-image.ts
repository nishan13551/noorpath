/** Draws an ayah, a hadith or a task as a PNG card for sharing. */
export type Card = {
  arabic: string; translation: string; reference: string; brand: string; site: string;
  /** A title and a line under it, above the Arabic. */
  heading?: string; detail?: string;
  /** Small print under the reference, such as a hadith's grade. */
  note?: string;
  /** Make the card taller rather than cut a long text short. */
  grow?: boolean;
};

const W = 1080;
const MIN_H = 1350;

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

export async function drawCard(card: Card): Promise<Blob> {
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
    document.fonts.load(`40px ${banglaFont}`, `${card.translation}${card.detail ?? ""}${card.reference}${card.note ?? ""}`),
    document.fonts.load(`600 40px ${banglaFont}`, `${card.brand}${card.heading ?? ""}${card.reference}`),
  ]).catch(() => undefined);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = MIN_H;
  const ctx = canvas.getContext("2d")!;
  const width = W - 260;
  const top = 230;
  const foot = card.note ? 260 : 230;
  let bottom = MIN_H - foot;
  // Shrink the text until everything fits on the card.
  let arabicSize = 66;
  let banglaSize = 38;
  let arabicLines: string[] = [];
  let banglaLines: string[] = [];
  let headingSize = 46;
  let headingLines: string[] = [];
  let detailLines: string[] = [];
  const detailSize = () => Math.round(headingSize * 0.68);
  const headingHeight = () => headingLines.length
    ? headingLines.length * headingSize * 1.4 + detailLines.length * detailSize() * 1.55 + 50 : 0;
  const height = () => headingHeight() + arabicLines.length * arabicSize * 1.95 + (banglaLines.length ? 70 : 0) + banglaLines.length * banglaSize * 1.6;
  for (let scale = 1; scale >= 0.4; scale -= 0.05) {
    arabicSize = Math.round(66 * scale);
    banglaSize = Math.max(card.grow ? 30 : 24, Math.round(38 * scale));
    if (card.grow) arabicSize = Math.max(44, arabicSize);
    headingSize = Math.max(38, Math.round(46 * scale));
    ctx.font = `600 ${headingSize}px ${banglaFont}`;
    headingLines = wrap(ctx, card.heading ?? "", width);
    ctx.font = `${detailSize()}px ${banglaFont}`;
    detailLines = wrap(ctx, card.detail ?? "", width);
    ctx.font = `${arabicSize}px ${arabicFont}`;
    ctx.direction = "rtl";
    arabicLines = wrap(ctx, card.arabic, width);
    ctx.direction = "ltr";
    ctx.font = `${banglaSize}px ${banglaFont}`;
    banglaLines = wrap(ctx, card.translation, width);
    if (height() <= bottom - top) break;
  }
  if (card.grow) bottom = Math.max(bottom, Math.ceil(top + height() + 40));
  const H = bottom + foot;
  // A very long ayah: keep the Arabic whole and cut the meaning short.
  while (banglaLines.length > 1 && height() > bottom - top) banglaLines.pop();
  if (banglaLines.length && height() > bottom - top) banglaLines = [];
  const words = card.translation.split(/\s+/).filter(Boolean).length;
  if (banglaLines.length && banglaLines.join(" ").split(/\s+/).length < words)
    banglaLines[banglaLines.length - 1] = `${banglaLines[banglaLines.length - 1].replace(/[,;।.]?$/, "")} …`;

  canvas.height = H;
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

  let y = top + (bottom - top - height()) / 2;
  if (headingLines.length) {
    ctx.fillStyle = text;
    ctx.font = `600 ${headingSize}px ${banglaFont}`;
    for (const item of headingLines) {
      ctx.fillText(item, W / 2, y + headingSize);
      y += headingSize * 1.4;
    }
    y += 14;
    ctx.fillStyle = muted;
    ctx.font = `${detailSize()}px ${banglaFont}`;
    for (const item of detailLines) {
      ctx.fillText(item, W / 2, y + detailSize());
      y += detailSize() * 1.55;
    }
    y += 36;
  }
  if (arabicLines.length) y += arabicSize * 1.3;
  ctx.fillStyle = text;
  ctx.font = `${arabicSize}px ${arabicFont}`;
  ctx.direction = "rtl";
  for (const item of arabicLines) {
    ctx.fillText(item, W / 2, y);
    y += arabicSize * 1.95;
  }
  ctx.direction = "ltr";
  if (arabicLines.length) y += 10 - arabicSize * 0.6;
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

  // One line each: a long reference or grade is set smaller.
  const oneLine = (value: string, weight: string, size: number, at: number) => {
    ctx.font = `${weight}${size}px ${banglaFont}`;
    const fitted = Math.min(size, Math.floor((size * (W - 200)) / ctx.measureText(value).width));
    ctx.font = `${weight}${fitted}px ${banglaFont}`;
    ctx.fillText(value, W / 2, at);
  };
  ctx.fillStyle = primary;
  if (card.reference) oneLine(card.reference, "600 ", 34, H - (card.note ? 205 : 170));
  ctx.fillStyle = muted;
  if (card.note) oneLine(card.note, "", 26, H - 163);
  ctx.font = `26px ${banglaFont}`;
  ctx.fillText(card.site, W / 2, H - 122);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(Error("No image"))), "image/png"));
}
