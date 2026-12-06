# নূরপাঠ · Noorpath

A Bengali-first Quran reader and vocabulary practice app. The credential-free demo includes six complete surahs, a 114-chapter index and a detailed Al-Fatihah study experience.

## Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. No environment file is necessary for guest mode. Copy `.env.example` to `.env.local` for optional integrations.

## Product

- `/`: illustrated dashboard, return to last studied ayah, daily verse, progress and recommended surahs.
- `/quran`: Arabic, Bengali, transliterated and numeric search; revelation-place and studied filters.
- `/surah/1`: seven ayahs, RTL word controls, Bengali ayah pronunciation, contextual meanings, sourced morphology, concordance links, and vocabulary takeaways. Native modal dialogs support Escape and restore focus.
- `/learn`: five-word daily practice, reversible flashcards, meaning matching and in-ayah word recognition. A saved word can start a targeted session.
- `/saved`: bookmarks, saved words and learned words. Guest progress survives refresh.
- `/profile`: preferences, quiz totals and optional account backup/restore.
- `/about`, `/privacy`, `/terms`: visible credits and data-use disclosures.

Audio starts only on request. Full-surah playback advances through ayahs; individual playback stops after one. Speed, repeat and reciter settings persist, with Mishary Alafasy, Abdul Basit (Mujawwad) and Yasser Al-Dossary selectable. Standalone word audio and synchronized word highlighting are enabled when the live provider supplies them. The local demo streams ayahs from EveryAyah and offers ayah listening in the word panel instead of guessing word boundaries.

## Content, rights and provenance

`lib/provider.ts` exposes a single chapter interface checked by Zod. UI components use SWR through `useChapter`. There is no translation generation or runtime language model.

| Resource | Local demo source |
|---|---|
| Metadata, Uthmani text, Bengali translation | [quran-json 3.1.2](https://www.npmjs.com/package/quran-json/v/3.1.2), Risan Bagja Pradana, CC BY-SA 4.0. Upstream credits Noble Qur’an Encyclopedia for Arabic and Muhiuddin Khan via Tanzil for Bengali. Included extracts are reformatted into verse/word records; original text is preserved. See `data/QURAN-JSON-LICENSE.txt`. |
| Contextual Bengali glosses, Latin word pronunciation, Bengali ayah pronunciation | [Khalid Hassan / al_quran](https://github.com/Khalidhassan3011/al_quran), `lib/src/data/full_quran_data.dart`; repository MIT notice in `data/PRONUNCIATION-LICENSE.txt`. |
| Roots, segment categories and concordances | [Quranic Arabic Corpus](https://corpus.quran.com/), Kais Dukes / University of Leeds. `scripts/corpus.mjs` extracts attested facts for the 29 Al-Fatihah positions. Counts refer to the linked **lemma and part-of-speech query**, not every occurrence of a root. |
| Word-level Bengali pronunciation aid | Derived deterministically from the Uthmani Arabic in `lib/pronounce.ts`. Shown as a reading aid alongside the sourced Latin spelling; recitation audio remains the reference for tajwid. |
| Word audio | [Quran.com](https://quran.com/) word clips, matched to the demo text by chapter, ayah and word position. This audio is separate from the selected ayah reciter. |
| Ayah recitations | [EveryAyah](https://everyayah.com/), Mishary Rashid Alafasy 128kbps, Abdul Basit Mujawwad 128kbps and Yasser Al-Dossary 128kbps. Yasser uses EveryAyah in both demo and live modes. Stream only; no recordings bundled or rehosted. |

`scripts/demo.mjs` regenerates the six demo chapter files, checking verse and word alignment. These maintenance scripts require `curl`. Review upstream changes before replacing checked-in data. Bengali pronunciation is sourced at ayah level for Al-Fatihah. Word-level Bengali readings are a rule-based aid generated from the Arabic text (`lib/pronounce.ts`), clearly labelled as a reading hint; the word panel still shows the sourced Latin transcription next to it, and recitation remains the reference for correct pronunciation.

## Live content

1. Register a backend application in [Quran Foundation Developer Console](https://dev-console.quran.foundation/). Enable Client Credentials and obtain **production** credentials.
2. Set `QURAN_PROVIDER=foundation`, `QF_CLIENT_ID`, `QF_CLIENT_SECRET` and the space-separated `QF_SCOPE` from `.env.example`. Older grants may require `content` instead.
3. Restart the server. `/api/chapter/1?reciter=7` should return seven verses. The live reader follows pagination, requests Bengali word glosses, translation 161 (Taisirul Quran, Tawheed Publication), and reciter-specific audio. Unavailable content reports an error; it never silently substitutes a different translation.

Secrets remain server-side. Access tokens expire in memory and a 401 is retried once. API responses use `no-store`; client query caching is in memory. Only learning references/preferences persist. No Foundation response snapshots or audio files are bundled. See the [OAuth guide](https://api-docs.quran.foundation/docs/quickstart/), [developer terms](https://api-docs.quran.foundation/legal/developer-terms/) and [content attribution requirements](https://api-docs.quran.foundation/docs/connected-apps/). A future offline Foundation library must use Content Sync for supported resources. Loaded reading sessions remain usable offline; this is not an installable offline Quran.

## Accounts and database

Create a Supabase project and execute `supabase/migrations/001_progress.sql`. Enable email OTP/magic links, configure delivery, set the Site URL, and allow the exact local and production `/profile` redirects. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project's URL and **public** key.

The schema stores user progress as a private JSONB snapshot with owner-only RLS. Content is supplied by the provider, not duplicated in PostgreSQL. Account upload and restore are explicit profile actions; restore replaces that account's local copy, and upload replaces its server copy. Guest and signed-in storage are separate. This MVP does not merge simultaneous edits from different devices.

## Verify and deploy

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm start
```

To use installed Chrome for tests, set `PLAYWRIGHT_CHANNEL=chrome`. Set `PLAYWRIGHT_MATRIX=1` for installed Chrome and Edge, Playwright Firefox and WebKit, and Android/iPhone emulation (install Firefox and WebKit with `npx playwright install firefox webkit`). Set `PLAYWRIGHT_LIVE_AUDIO=1` to verify real CDN playback. To test a running production build instead of the usual test server, set `PLAYWRIGHT_BASE_URL=http://localhost:3000`. After rebuilding a production preview, restart `npm start` so it serves the new build.

### Private Vercel deployment

[surah-nishan.vercel.app](https://surah-nishan.vercel.app) is linked to the private [GitHub repository](https://github.com/nishan13551/surah-nishan). Push or merge to `main` to deploy to production. Other branches get preview deployments.

Keep **Deployment Protection → Vercel Authentication → All Deployments** enabled. It protects the production and preview URLs, including API requests. To check protection, open the site and `/api/chapter/1?reciter=8` in a signed-out browser; both should require Vercel sign-in. The `X-Robots-Tag` header provides a separate instruction against indexing.

The deployment works in demo mode without credentials. To enable live content or account sync, set the optional environment variables in Vercel and add the production `/profile` URL to Supabase's redirect allowlist.
