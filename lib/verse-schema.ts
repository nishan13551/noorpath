import { z } from "zod";

/** Checks surah data from the content API (server only, keeps zod out of the pages). */
export const audioSchema = z.object({
  url: z.string(),
  segments: z.array(z.array(z.number())).optional(),
  timing: z.object({
    start: z.number().nonnegative(),
    end: z.number().positive(),
    words: z.array(z.tuple([z.number().int().positive(), z.number().nonnegative(), z.number().positive()])),
  }).optional(),
});
export const verseSchema = z.object({
  verse_key: z.string(),
  verse_number: z.number(),
  text_uthmani: z.string(),
  preface: z.string().optional(),
  pronunciation: z.string().optional(),
  words: z.array(
    z.object({
      position: z.number(),
      char_type_name: z.string(),
      text_uthmani: z.string(),
      audio_url: z.string().nullable(),
      translation: z.object({ text: z.string() }),
      transliteration: z.object({ text: z.string().nullable() }),
    }),
  ),
  translations: z.array(z.object({ text: z.string() })),
  audio: audioSchema,
});
export type Verse = z.infer<typeof verseSchema>;
export type Word = Verse["words"][number];
