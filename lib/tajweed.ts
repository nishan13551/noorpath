/** Tajweed rules from Quran.com's markup, grouped into seven colours a learner can follow. */
export const tajweedGroups = [
  { id: "madd", bn: "মাদ — টেনে পড়ুন", en: "Madd — stretch" },
  { id: "ghunnah", bn: "গুন্নাহ — নাকে পড়ুন", en: "Ghunnah — nasal" },
  { id: "qalqalah", bn: "কলকলা — প্রতিধ্বনি", en: "Qalqalah — bounce" },
  { id: "ikhfa", bn: "ইখফা — হালকা গোপন", en: "Ikhfa — hide lightly" },
  { id: "idgham", bn: "ইদগাম — মিলিয়ে পড়ুন", en: "Idgham — merge" },
  { id: "iqlab", bn: "ইকলাব — ম-এ বদল", en: "Iqlab — change to m" },
  { id: "silent", bn: "উচ্চারণ হয় না", en: "Not pronounced" },
] as const;
export type TajweedGroup = (typeof tajweedGroups)[number]["id"];

const groupOf = (rule: string): TajweedGroup | undefined =>
  rule.startsWith("madda") ? "madd"
    : rule === "ghunnah" ? "ghunnah"
      : rule === "qalaqah" ? "qalqalah"
        : rule.startsWith("ikhafa") ? "ikhfa"
          : rule === "idgham_mutajanisayn" || rule === "idgham_mutaqaribayn" ? "silent"
            : rule.startsWith("idgham") ? "idgham"
              : rule === "iqlab" ? "iqlab"
                : rule === "ham_wasl" || rule === "laam_shamsiyah" || rule === "slnt" ? "silent"
                  : undefined;

export type TajweedPiece = { text: string; rule?: TajweedGroup };

/** Splits one ayah's markup into words, each a list of coloured pieces. */
export function tajweedWords(markup: string): TajweedPiece[][] {
  const result: TajweedPiece[][] = [[]];
  const pattern = /<tajweed class=([a-z_]+)>([^<]*)<\/tajweed>|<span class=end>[^<]*<\/span>|([^<]+)|<[^>]*>/g;
  for (const [, rule, ruled, plainText] of markup.matchAll(pattern)) {
    const text = ruled ?? plainText;
    if (!text) continue;
    const group = rule ? groupOf(rule) : undefined;
    for (const part of text.split(/(\s+)/u)) {
      if (!part) continue;
      if (/^\s+$/u.test(part)) { if (result[result.length - 1].length) result.push([]); continue; }
      result[result.length - 1].push(group ? { text: part, rule: group } : { text: part });
    }
  }
  return result.filter((word) => word.length);
}
