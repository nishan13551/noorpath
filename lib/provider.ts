import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { reciterOrder, reciters, type Verse } from "./content";
import { verseSchema } from "./verse-schema";
import type { ReciterId } from "./progress";
import { attachTimings } from "./recitations";
import { tanzilChapter, tanzilText } from "./tanzil";
export const live = process.env.QURAN_PROVIDER === "foundation";
let token = "",
  expires = 0;
async function authorize() {
  if (token && Date.now() < expires) return token;
  const r = await fetch("https://oauth2.quran.foundation/oauth2/token", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          `${process.env.QF_CLIENT_ID}:${process.env.QF_CLIENT_SECRET}`,
        ).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope:
        process.env.QF_SCOPE ||
        "content.quran.read content.translations.read content.audio.read",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw Error("Authorization failed");
  const data = z
    .object({ access_token: z.string(), expires_in: z.number() })
    .parse(await r.json());
  token = data.access_token;
  expires = Date.now() + (data.expires_in - 60) * 1000;
  return token;
}
/** Amiri Quran draws the open fathatan only at its standard code point (U+08F0), not U+065E. */
const openTanween = (text: string) => text.replaceAll("\u065E", "\u08F0");

export async function chapter(id: number, reciter: string): Promise<Verse[]> {
  const verses = await sourceChapter(id, reciter);
  for (const verse of verses) {
    verse.text_uthmani = openTanween(verse.text_uthmani);
    if (verse.preface) verse.preface = openTanween(verse.preface);
    for (const word of verse.words) word.text_uthmani = openTanween(word.text_uthmani);
  }
  return verses;
}

async function sourceChapter(id: number, reciter: string): Promise<Verse[]> {
  if (
    !Number.isInteger(id) ||
    id < 1 ||
    id > 114 ||
    !reciterOrder.includes(reciter as ReciterId)
  )
    throw Error("Invalid chapter");
  const audioFolder = reciters[reciter as ReciterId].folder;
  const recitationFile = (verse: number) =>
    `https://everyayah.com/data/${audioFolder}/${padded(id)}${padded(verse)}.mp3`;

  if (!live) {
    let raw: string;
    try {
      raw = await readFile(path.join(process.cwd(), "data", `${id}.json`), "utf8");
    } catch {
      // Study data is bundled for all 114 surahs; Tanzil is only a safety net.
      const verses = await tanzilChapter(id, recitationFile);
      await attachTimings(verses, id, reciter as ReciterId);
      return verses;
    }
    const verses = z.array(verseSchema).parse(JSON.parse(raw).verses);
    // The basmala heading each surah (except 1 and 9) comes from Tanzil.
    const preface = id === 1 || id === 9 ? undefined : (await tanzilText(id))[0]?.preface;
    if (preface && verses[0] && !verses[0].preface) verses[0].preface = preface;
    for (const verse of verses) {
      verse.audio = { url: recitationFile(verse.verse_number) };
      for (const word of verse.words) {
        if (word.char_type_name === "word" && !word.audio_url) {
          word.audio_url = `wbw/${padded(id)}_${padded(verse.verse_number)}_${padded(word.position)}.mp3`;
        }
      }
    }
    await attachTimings(verses, id, reciter as ReciterId);
    return verses;
  }
  const all: Verse[] = [];
  let page: number | null = 1;
  while (page) {
    // Only Alafasy (7) and Abdul Basit (1) share IDs with the Foundation API; others use EveryAyah.
    const ownAudio = reciter === "7" || reciter === "1";
    const foundationReciter = ownAudio ? reciter : "7";
    const url = `https://apis.quran.foundation/content/api/v4/verses/by_chapter/${id}?language=bn&words=true&fields=text_uthmani&word_fields=text_uthmani&translations=161&audio=${foundationReciter}&per_page=50&page=${page}`;
    const get = async () =>
      fetch(url, {
        headers: {
          "x-client-id": process.env.QF_CLIENT_ID!,
          "x-auth-token": await authorize(),
        },
        cache: "no-store",
      });
    let response = await get();
    if (response.status === 401) {
      expires = 0;
      response = await get();
    }
    if (!response.ok) throw Error("Content temporarily unavailable");
    const result = z
      .object({
        verses: z.array(verseSchema.refine((verse) => verse.translations.length > 0)),
        pagination: z.object({ next_page: z.number().nullable() }),
      })
      .parse(await response.json());
    for (const verse of result.verses) {
      if (!ownAudio) verse.audio = { url: recitationFile(verse.verse_number) };
      all.push(verse);
    }
    page = result.pagination.next_page;
  }
  try {
    // Bangla pronunciation is bundled locally; the live API does not carry it.
    const local = z.array(verseSchema).parse(
      JSON.parse(await readFile(path.join(process.cwd(), "data", `${id}.json`), "utf8")).verses,
    );
    for (const verse of all) verse.pronunciation ??= local[verse.verse_number - 1]?.pronunciation;
  } catch {}
  await attachTimings(all, id, reciter as ReciterId);
  return all;
}

const padded = (number: number) => String(number).padStart(3, "0");
