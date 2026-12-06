/**
 * Rule-based Bengali reading aid for Quranic Arabic words.
 *
 * The Arabic text is the source of truth; this module only renders a
 * pronunciation hint in Bengali script. It is deterministic (no model calls)
 * and deliberately simple. Recitation remains the reference for tajwid and
 * exact vowel length, so keep the audio control beside every use.
 */

const SUN = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);

const LETTER: Record<string, string> = {
  ب: "ব",
  ت: "ত",
  ث: "স",
  ج: "জ",
  ح: "হ",
  خ: "খ",
  د: "দ",
  ذ: "য",
  ر: "র",
  ز: "য",
  س: "স",
  ش: "শ",
  ص: "স",
  ض: "দ",
  ط: "ত",
  ظ: "য",
  غ: "গ",
  ف: "ফ",
  ق: "ক",
  ك: "ক",
  ل: "ল",
  م: "ম",
  ن: "ন",
  ه: "হ",
};

const FATHA = "\u064E";
const DAMMA = "\u064F";
const KASRA = "\u0650";
const SUKUN = "\u0652";
const SHADDA = "\u0651";
const FATHATAN = "\u064B";
const DAMMATAN = "\u064C";
const KASRATAN = "\u064D";

const OVERRIDES_RAW: Record<string, string> = {
  "ٱللَّهُ": "আল্লাহু",
  "ٱللَّهِ": "আল্লাহি",
  "ٱللَّهَ": "আল্লাহা",
  "ٱلرَّحْمَٰنِ": "আর-রাহমানি",
  "ٱلرَّحِيمِ": "আর-রাহীমি",
  "نَسْتَعِينُ": "নাসতাঈনু",
  "ٱلْمُسْتَقِيمَ": "আল-মুস্তাকীমা",
  "ٱلضَّآلِّينَ": "আদ-দাল্লীনা",
  "ٱلْعَٰلَمِينَ": "আল-আলামীনা",
  "ٱلْمَغْضُوبِ": "আল-মাগদুবি",
  "عَلَيْهِمْ": "আলাইহিম",
  "كُفُوًا": "কুফুওয়ান",
  "شَانِئَكَ": "শানিআকা",
  "وَإِيَّاكَ": "ওয়াইয়্যাকা",
  "ٱلْكَوْثَرَ": "আল-কাউসারা",
  "ءَامَنُواْ": "আমানু",
  "وَعَمِلُواْ": "ওয়াআমিলু",
  "لَّهُۥ": "লাহু",
  "يُوَسْوِسُ": "ইউয়াসউইসু",
  "شَرِّ": "শাররি",
};

const MARK_RANK: Record<string, number> = {
  [SHADDA]: 0,
  [FATHA]: 1,
  [DAMMA]: 1,
  [KASRA]: 1,
  [FATHATAN]: 1,
  [DAMMATAN]: 1,
  [KASRATAN]: 1,
  [SUKUN]: 2,
};

/** Put combining marks in one order so overrides match regardless of source. */
function canon(word: string) {
  let out = "";
  let marks: string[] = [];
  for (const ch of normalize(word)) {
    if (MARK_RANK[ch] !== undefined) marks.push(ch);
    else {
      if (marks.length) {
        out += marks.sort((a, b) => MARK_RANK[a] - MARK_RANK[b]).join("");
        marks = [];
      }
      out += ch;
    }
  }
  if (marks.length) out += marks.sort((a, b) => MARK_RANK[a] - MARK_RANK[b]).join("");
  return out;
}

const OVERRIDES: Record<string, string> = Object.fromEntries(
  Object.entries(OVERRIDES_RAW).map(([k, v]) => [canon(k), v]),
);

type Token = { letter: string; marks: string[] };

function normalize(word: string) {
  return word
    .replace(/ا\u0653/g, "آ")
    .replace(/\u0670/g, "ا")
    .replace(/\u06E1/g, SUKUN)
    // In this Uthmani spelling a small mīm after a vowel marks iqlāb of tanwin.
    .replace(/[\u064E-\u0650]\u06E2/g, (v) => String.fromCharCode(v.charCodeAt(0) - 3))
    .replace(/[\u06D6-\u06ED\u0640]/g, "")
    .replace(/[\u0653-\u0655]/g, "");
}

function tokenize(word: string): Token[] {
  const tokens: Token[] = [];
  for (const ch of normalize(word)) {
    if (/[\u064B-\u0652]/.test(ch) && tokens.length) tokens[tokens.length - 1].marks.push(ch);
    else tokens.push({ letter: ch, marks: [] });
  }
  return tokens;
}

const has = (t: Token, mark: string) => t.marks.includes(mark);
const shadda = (t: Token) => has(t, SHADDA);
const vowel = (t: Token) => (has(t, FATHA) ? "a" : has(t, DAMMA) ? "u" : has(t, KASRA) ? "i" : "");
const tanwin = (t: Token) =>
  has(t, FATHATAN) ? "an" : has(t, DAMMATAN) ? "un" : has(t, KASRATAN) ? "in" : "";

const VOWEL_BN: Record<string, string> = { a: "া", u: "ু", i: "ি" };
const TANWIN_BN: Record<string, string> = { an: "ান", un: "ুন", in: "িন" };
const INDEPENDENT: Record<string, string> = { a: "আ", u: "উ", i: "ই" };

function applyVowel(base: string, t: Token): { text: string; v: string } {
  const tan = tanwin(t);
  if (tan) return { text: base + TANWIN_BN[tan], v: tan[0] };
  const v = vowel(t);
  if (v) return { text: base + VOWEL_BN[v], v };
  return { text: base, v: "" };
}

function consonant(t: Token): string {
  const base = LETTER[t.letter] || "";
  if (!base) return "";
  return shadda(t) ? base + "্" + base : base;
}

export function bnPronounce(arabic: string): string {
  const raw = canon(arabic.trim());
  if (!raw) return "";
  if (OVERRIDES[raw]) return OVERRIDES[raw];

  const tokens = tokenize(raw);
  let out = "";
  let prevVowel = "";
  let prevLetter = "";

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const letter = t.letter;

    // Definite article, including after a prefix such as بِ or وَ.
    if (
      (letter === "ٱ" || letter === "ا" || letter === "أ") &&
      tokens[i + 1]?.letter === "ل" &&
      !vowel(tokens[i + 1]) &&
      !tanwin(tokens[i + 1]) &&
      tokens[i + 2]
    ) {
      const next = tokens[i + 2];
      const initial = out === "";
      if (next.letter === "ل" && shadda(next)) {
        out += initial ? "আল্ল" : "ল্ল";
        next.marks = next.marks.filter((m) => m !== SHADDA);
        const applied = applyVowel("", next);
        out += applied.text;
        prevVowel = applied.v;
        prevLetter = "ل";
        i += 2;
        continue;
      } else if (SUN.has(next.letter)) {
        out += (initial ? "আ" : "") + (LETTER[next.letter] || "") + "-";
        next.marks = next.marks.filter((m) => m !== SHADDA);
        prevVowel = "";
      } else {
        out += initial ? "আল-" : "ল-";
        prevVowel = "";
      }
      prevLetter = "ل";
      i += 1;
      continue;
    }

    if (letter === "ء" || letter === "ع") {
      const v = vowel(t);
      if (v) {
        out += INDEPENDENT[v];
        prevVowel = v;
      } else prevVowel = "";
      prevLetter = letter;
      continue;
    }
    if (letter === "أ" || letter === "آ") {
      if (letter === "آ" && /[াঊী]$/.test(out)) {
        // maddah inside a word, e.g. الضَّآلِّينَ
      } else {
        out += "আ";
      }
      prevVowel = "a";
      prevLetter = letter;
      continue;
    }
    if (letter === "إ") {
      out += "ই";
      prevVowel = "i";
      prevLetter = letter;
      continue;
    }
    if (letter === "ؤ") {
      out += "উ";
      prevVowel = "u";
      prevLetter = letter;
      continue;
    }
    if (letter === "ئ") {
      out += "ই";
      prevVowel = "i";
      prevLetter = letter;
      continue;
    }
    if (letter === "ا" || letter === "ٱ" || letter === "ى") {
      if (i === 0 || out === "") {
        const next = tokens[i + 1];
        let v = next ? vowel(next) : "";
        if (!v) {
          for (let j = i + 1; j < Math.min(tokens.length, i + 4); j++) {
            const cv = vowel(tokens[j]);
            if (cv) {
              v = cv;
              break;
            }
          }
        }
        out += v === "i" ? "ই" : v === "u" ? "উ" : "আ";
        prevVowel = v === "i" ? "i" : v === "u" ? "u" : "a";
      } else if (
        prevLetter === "و" ||
        prevLetter === "ي" ||
        prevLetter === "ع" ||
        prevLetter === "ء" ||
        /[াঊী]$/.test(out) ||
        tanwin(tokens[i - 1])
      ) {
        // silent or already written long vowel
      } else {
        out += "া";
      }
      prevLetter = letter;
      continue;
    }
    if (letter === "ة") {
      const applied = applyVowel("ত", t);
      out += applied.v ? applied.text : "হ";
      prevVowel = applied.v;
      prevLetter = letter;
      continue;
    }

    // Waw
    if (letter === "و") {
      const v = vowel(t);
      const tan = tanwin(t);
      if (tan) {
        out += "ওয়ান";
        prevVowel = "a";
      } else if (v === "u" && !shadda(t)) {
        out = out.replace(/ু$/, "ূ");
        prevVowel = "";
      } else if (!v && (has(t, SUKUN) || prevVowel === "u")) {
        if (prevVowel === "u") out = out.replace(/ু$/, "ূ");
        else out += "ও";
        prevVowel = "";
      } else if (v === "a" && prevVowel === "u") {
        out += "য়া";
        prevVowel = "a";
      } else if (v === "a") {
        out += "ওয়া";
        prevVowel = "a";
      } else if (v === "i") {
        out += "ওয়ি";
        prevVowel = "i";
      } else {
        out += "ও";
        prevVowel = "";
      }
      prevLetter = letter;
      continue;
    }

    // Ya
    if (letter === "ي") {
      const v = vowel(t);
      const geminate = shadda(t);
      if (!v && !has(t, SUKUN) && prevVowel === "i") {
        out = out.replace(/ি$/, "ী");
        prevVowel = "";
      } else if (!v && !has(t, SUKUN) && prevVowel === "u") {
        out = out.replace(/ু$/, "ূ");
        prevVowel = "";
      } else if (!v && !has(t, SUKUN) && prevVowel === "a") {
        out += "ই";
        prevVowel = "i";
      } else if (v === "a") {
        if (geminate) out += "য়্যা";
        else out += out === "" ? "ইয়া" : "য়া";
        prevVowel = "a";
      } else if (v === "i") {
        out += geminate ? "য়্যি" : "য়ি";
        prevVowel = "i";
      } else if (v === "u") {
        out += geminate ? "য়্যু" : out === "" ? "ইয়ু" : "য়ু";
        prevVowel = "u";
      } else {
        out += geminate ? "য়্য" : "য়";
        prevVowel = "";
      }
      prevLetter = letter;
      continue;
    }

    // Ordinary consonant
    const base = consonant(t);
    if (!base) {
      prevVowel = "";
      prevLetter = letter;
      continue;
    }
    const applied = applyVowel(base, t);
    out += applied.text;
    prevVowel = applied.v;
    prevLetter = letter;
  }

  return out
    .replace(/াা+/g, "া")
    .replace(/িি+/g, "ি")
    .replace(/ুু+/g, "ু")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
}

/** A plain stop (sukūn), with the common fathatan and tāʾ marbūṭah exceptions. */
export function wordReading(arabic: string, latin: string | null, verseEnd: boolean) {
  const connected = bnPronounce(arabic);
  if (!verseEnd) return { bengali: connected, latin };
  const tokens = tokenize(arabic);
  let last = tokens.at(-1);
  const previous = tokens.at(-2);
  if (last && /^[اى]$/.test(last.letter) && previous && has(previous, FATHATAN)) last = previous;
  if (!last) return { bengali: connected, latin };

  let paused = connected;
  let latinAtStop = latin;
  const finalTanwin = tanwin(last);
  const finalVowel = vowel(last);
  if (last.letter === "ة") {
    const ending = `ত${TANWIN_BN[finalTanwin] ?? VOWEL_BN[finalVowel] ?? ""}`;
    if (connected.endsWith(ending)) paused = `${connected.slice(0, -ending.length)}হ`;
    latinAtStop = latin?.replace(/t(?:un|in|an|[aiu])$/, "h") ?? null;
  } else if (finalTanwin && connected.endsWith(TANWIN_BN[finalTanwin])) {
    const stem = connected.slice(0, -TANWIN_BN[finalTanwin].length);
    paused = finalTanwin === "an" ? `${stem}া` : stem;
    if (latin?.endsWith(finalTanwin)) latinAtStop = latin.slice(0, -2) + (finalTanwin === "an" ? "ā" : "");
  } else if (finalVowel && connected.endsWith(VOWEL_BN[finalVowel])) {
    paused = connected.slice(0, -1);
    if (latin?.endsWith(finalVowel)) latinAtStop = latin.slice(0, -1);
  }
  return {
    bengali: paused,
    latin: latinAtStop,
    connected: paused !== connected ? connected : undefined,
  };
}
