<div align="center">

<img src="public/icons/noorpath-192.png" width="88" alt="">

# নূরপাঠ · Noorpath

**Listen to the Quran for free, and read it with Bangla meaning, word by word.**<br>
বিনামূল্যে কুরআন তিলাওয়াত শুনুন, শব্দে শব্দে বাংলা অর্থসহ পড়ুন।

[![Open the website](https://img.shields.io/badge/Open%20the%20website-surah--nishan.vercel.app-0f4c81?style=for-the-badge)](https://surah-nishan.vercel.app)
[![Download for Windows](https://img.shields.io/badge/Download-Windows%20app-2b6b4f?style=for-the-badge&logo=windows)](https://github.com/nishan13551/noorpath/releases/latest/download/NoorpathPlayer.exe)
[![GitHub stars](https://img.shields.io/github/stars/nishan13551/noorpath?style=for-the-badge&color=c79a48)](https://github.com/nishan13551/noorpath/stargazers)

No sign-up · No ads · Works offline · বাংলা & English

<img src="docs/screenshots/desktop-home.png" alt="Noorpath home page with the Quran player" width="820">

</div>

## ⭐ Like it? Star it

If Noorpath helps you, please **star this repository** (the ⭐ button at the top right). It helps other people find a free Bangla Quran app, and it costs nothing.

## What you can do

- 🎧 **Listen to all 114 surahs** from 12 well-known reciters, including Mishary Alafasy, Abdul Basit and Yasser Al-Dossary. The current ayah and its Bangla meaning follow the recitation.
- 📖 **Read** the Arabic with a published Bangla translation, word-by-word meanings, Bangla pronunciation, tajweed colours and five Bangla tafsirs.
- 🔁 **Repeat, shuffle, sleep timer, speed, playlists** and "continue where you left off".
- 📥 **Download surahs** to listen offline.
- 🧠 **Hifz (memorisation)** mode with hidden text, ayah repetition and spaced review.
- 🗓️ **Today**: the Hijri date, what to do today, verses and hadith with references, and prayer times for Bangladesh.
- 🌙 **Ramadan**: sehri and iftar times and a one-juz-a-day khatm plan.
- 🖼️ **Share any ayah as a picture**, in Bangla or English.
- 🎨 Moving backgrounds, colour themes, dark mode, and a বাংলা / English switch.

<table>
  <tr>
    <td><img src="docs/screenshots/phone-home.png" width="250" alt="Home on a phone"></td>
    <td><img src="docs/screenshots/phone-player.png" width="250" alt="Full-screen player on a phone"></td>
    <td><img src="docs/screenshots/desktop-surah.png" width="420" alt="Reading Surah Ya-Sin"></td>
  </tr>
</table>

## Get it

### 🌐 In your browser (any phone or computer)

Open **[surah-nishan.vercel.app](https://surah-nishan.vercel.app)**. Nothing to install, nothing to sign up for.

### 📱 As an app on your phone

- **Android (Chrome):** open the site, tap **⋮ → Install app** (or "Add to Home screen"). The site also shows an **Install app** button.
- **iPhone / iPad (Safari):** open the site, tap **Share → Add to Home Screen**.

It then opens full screen from your home screen, like any other app.

### 🪟 Windows desktop player

A small Quran player that sits on your Windows desktop, like a widget.

1. **[Download NoorpathPlayer.exe](https://github.com/nishan13551/noorpath/releases/latest/download/NoorpathPlayer.exe)** (about 11 MB, Windows 10 or 11).
2. Open the downloaded file from your **Downloads** folder.
3. The app isn't code-signed yet, so the first time Windows may show *"Windows protected your PC"*. Click **More info → Run anyway**.
4. The player appears at the top right of your desktop. Drag it by the top row to move it.
5. Right-click it (or press **?**) and choose **Start with Windows** to have it there every time you turn on your computer.

Keys (click the player first): **Space** play/pause, **← →** seek, **N / P** next/previous surah, **S** shuffle, **R** repeat, **M** mute, **F** search.

All versions are on the [Releases page](https://github.com/nishan13551/noorpath/releases).

## বাংলায়

**নূরপাঠ** একটি বিনামূল্যের কুরআন অ্যাপ: ১১৪টি সূরা, ১২ জন ক্বারীর তিলাওয়াত, বাংলা অনুবাদ, শব্দে শব্দে অর্থ, বাংলা উচ্চারণ, তাফসির, হিফজ, অফলাইন শোনা, আজকের আমল ও রমজানের সময়সূচি। কোনো অ্যাকাউন্ট বা বিজ্ঞাপন নেই।

- **ওয়েবসাইট:** [surah-nishan.vercel.app](https://surah-nishan.vercel.app)
- **ফোনে অ্যাপ হিসেবে:** Android-এ Chrome-এর ⋮ মেনু থেকে **Install app**; iPhone-এ Safari-র **Share → Add to Home Screen**।
- **Windows:** [NoorpathPlayer.exe ডাউনলোড করুন](https://github.com/nishan13551/noorpath/releases/latest/download/NoorpathPlayer.exe), খুলুন, আর Windows সতর্কবার্তা দেখালে **More info → Run anyway** চাপুন।

ভালো লাগলে উপরে ডান দিকের ⭐ **Star** বোতাম চাপুন, যাতে আরও মানুষ খুঁজে পায়।

## License

Copyright © 2026 nishan13551. **All rights reserved.** See [LICENSE](LICENSE).

You're welcome to use the website and the Windows app for free. The source code is public so you can read it and learn from it, but it isn't open source: please don't copy, republish or reuse it without permission.

The Quran text, translations, tafsir, hadith, recitations and fonts belong to their own publishers and keep their own licences. They are listed below.

## Sources and credits

`lib/provider.ts` exposes a single chapter interface checked by Zod. UI components use SWR through `useChapter`. There is no translation generation or runtime language model.

| Resource | Local demo source |
|---|---|
| Metadata, Uthmani text, Bengali translation | [quran-json 3.1.2](https://www.npmjs.com/package/quran-json/v/3.1.2), Risan Bagja Pradana, CC BY-SA 4.0. Upstream credits Noble Qur’an Encyclopedia for Arabic and Muhiuddin Khan via Tanzil for Bengali. Included extracts are reformatted into verse/word records; original text is preserved. See `data/QURAN-JSON-LICENSE.txt`. |
| Basmala headings, recitation captions, fallback Arabic | [Tanzil Project](https://tanzil.net/), Uthmani 1.1, preserved verbatim in `data/tanzil-uthmani.txt`, including its [copyright notice and terms](https://tanzil.net/docs/text_license). |
| Bengali meaning reader | [Dr. Abu Bakr Muhammad Zakaria, Encyclopedia of the Noble Quran (QuranEnc.com), v1.1.1](https://quranenc.com/en/browse/bengali_zakaria). Translation and footnote strings for all 6,236 ayahs are preserved as published via the API. Each lesson links to the original ayah and to Quran.com for comparison. Run `node scripts/bengali-translation.mjs` after checking the source edition version and terms. |
| Bengali tafsir | Five published works — Ahsanul Bayaan (Bayaan Foundation), Abu Bakr Zakaria (King Fahd Complex), Al-Mukhtasar, Ibn Kathir (Tawheed Publication), Fathul Majid — fetched per ayah by `/api/tafsir/{surah}/{ayah}?edition=` from the [Tafsir API](https://github.com/spa5k/tafsir_api) release `v1.2.3` (exports of [QUL](https://qul.tarteel.ai/resources/tafsir)) and cached for 30 days. Nothing is bundled or edited. Redistribution rights stay with each publisher; confirm permission before wider publication. |
| Contextual Bengali glosses, Latin word pronunciation, Bengali ayah pronunciation | [Khalid Hassan / al_quran](https://github.com/Khalidhassan3011/al_quran), `lib/src/data/full_quran_data.dart`; repository MIT notice in `data/PRONUNCIATION-LICENSE.txt`. |
| Roots, segment categories and concordances | [Quranic Arabic Corpus](https://corpus.quran.com/), Kais Dukes / University of Leeds. `scripts/corpus.mjs` extracts attested facts for the 29 Al-Fatihah positions. Counts refer to the linked **lemma and part-of-speech query**, not every occurrence of a root. |
| Word-level Bengali pronunciation aid | Derived deterministically from the Uthmani Arabic in `lib/pronounce.ts`. Shown as a reading aid alongside the sourced Latin spelling; recitation audio remains the reference for tajwid. |
| Word audio | [Quran.com](https://quran.com/) word clips, matched to the demo text by chapter, ayah and word position. This audio is separate from the selected ayah reciter. |
| Recitation and word timing | [Quran.com chapter recitations](https://api.quran.com/api/v4/resources/chapter_reciters) and the matching [QuranicAudio](https://quranicaudio.com/) recordings: Mishary Alafasy (7), Abdul Basit Mujawwad (1), and Yasser Al-Dossary (97). `node scripts/recitations.mjs` refreshes the six demo surahs’ timestamps. Word highlighting uses only time ranges that cover the verse’s word positions; when timings are missing, playback still works without word highlighting. Untimed demo audio is available via [EveryAyah](https://everyayah.com/). Recordings are streamed. |
| Ayah-end pronunciation | [About Tajweed: Stopping on the Ends of Words](https://www.abouttajweed.com/tajweed-rules/61-stopping-on-the-ends-of-words/152-stopping-on-the-ends-of-words). The reading aid uses the ordinary full stop, including common tanwin and tāʾ marbūṭah cases, and keeps the connected form for comparison. Arabic text and its marks are unchanged. |

`scripts/demo.mjs` regenerates all 114 chapter files (`data/1.json`…`data/114.json`), checking verse and word alignment. Ten ayahs whose word split differs between the two sources (2:72, 2:181, 8:6, 13:37, 15:7, 27:20, 36:22, 37:130, 37:164, 41:47) keep their Arabic and translation but get no word glosses; the script lists them. Set `AL_QURAN_DART` and `QURAN_JSON_DIR` to use local copies of the sources. These maintenance scripts require `curl`. Review upstream changes before replacing checked-in data. Bengali pronunciation is sourced at ayah level for every surah (the source has none for 26:1 and 26:227). Word-level Bengali readings are a rule-based aid generated from the Arabic text (`lib/pronounce.ts`), clearly labelled as a reading hint; the word panel still shows the sourced Latin transcription next to it, and recitation remains the reference for correct pronunciation.

English ayah share images use M. Pickthall’s translation ([Quran.com, resource 19](https://api.quran.com/api/v4/quran/translations/19?fields=verse_key)). Refresh the bundled text with `node scripts/share-translations.mjs`.

Fonts in `desktop-widget/fonts/` are under the SIL Open Font License (`desktop-widget/fonts/OFL-*.txt`).

## For developers

### Run locally

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. No environment file is necessary for guest mode. Copy `.env.example` to `.env.local` for optional integrations.

### Product

- `/`: full-surah player with search, reciter switching, volume, seeking, and previous/next surah controls. Daily verses, reading progress, and vocabulary practice remain below the player.
  - **Repeat** cycles keep playing (next surah, wrapping 114 → 1), repeat this surah, and stop after this surah. **Shuffle** picks a random surah, avoiding the last 20 heard; Previous returns to the surah heard before.
  - **Current ayah** shows under the surah name and in the mini player, from the recording's ayah timestamps.
  - **Repeat ayahs** loops a chosen range (e.g. 1–5) 2–10 times or until stopped, for memorisation. It needs ayah timestamps for the recording.
  - **Sleep timer** stops playback after 15–60 minutes or when the surah ends.
  - **Download** stores the recording in the browser's Cache Storage. `public/sw.js` (registered in production only) serves downloaded audio, including byte ranges for seeking, and keeps visited pages, app assets and API answers so the app opens offline.
  - **Lock screen and headset controls** use the Media Session API: title, reciter, play/pause, next/previous and seeking.
  - **Keyboard**: Space/K play or pause, ←/→ (J/L) seek 10 s, N/P next/previous surah, S shuffle, R repeat mode, M mute.
  - **Continue listening**: the surah, reciter and position (in 5-second steps) are saved as `resume` in progress; the deck reopens there and offers "Start over". Deep links such as `/?surah=36&t=90&reciter=7` open the deck at that place (playing still needs a tap).
- Surah search (homepage picker, `/quran`, and `/meaning`): surah names and numbers rank first, followed by matches within Latin-script ayah pronunciations. The pronunciation index covers all 6,236 ayahs using [Quran411’s English transliteration](https://quran411.com/) via [Al Quran Cloud](https://alquran.cloud/api). Refresh it with `node scripts/transliteration.mjs`. The `/quran` index also has revelation-place and studied filters.
- `/surah/1`–`/surah/114`: RTL word controls with contextual Bengali meanings, Bengali ayah pronunciation, and a link to each ayah's notes and tafsir. Al-Fatihah adds sourced morphology, concordance links and vocabulary takeaways. Native modal dialogs support Escape and restore focus.
- `/today`: what to do on this date in the Islamic calendar (Bangladesh): occasions, fasting, a checklist, things to avoid, verses, hadith, tonight, prayer times and coming dates. Every card can be shared as a picture or copied. The rules are in `lib/today.ts`; hadith passages are cut from published editions by `node scripts/today-hadith.mjs` into `data/today-hadith.json` (`--check` compares) and are never edited by hand. The Hijri date follows the moon-sighting shift shared with `/ramadan`.
- `/hifz`: pick a surah, hide the text (or show only the first word), reveal ayah by ayah, play with "repeat each ayah", and mark ayahs memorised. Memorised ayahs come back for review after 1, 3, 7, 14, 30 and 60 days (Leitner boxes in `progress.hifz`); a miss starts again at 1 day.
- `/learn`: five-word daily practice, reversible flashcards, meaning matching and in-ayah word recognition. A saved word can start a targeted session.
- `/meaning`: searchable index of all 114 surahs, with a focused Arabic-and-Bengali ayah reader, direct ayah links, the translator’s notes and a choice of five Bengali tafsirs, loaded when opened.
- Search engines: `app/robots.ts` allows crawling (except `/api/`, `/saved`, `/profile`), `app/sitemap.ts` lists every surah and every ayah meaning page, and each surah and meaning page has its own title, description and canonical URL.
- `/saved`: bookmarks, saved words and learned words, accessible from Profile. Guest progress survives refresh.
- `/profile`: preferences, quiz totals and optional account backup/restore.
- `/about`, `/privacy`, `/terms`: visible credits and data-use disclosures.

Audio starts only on request. Full-surah playback advances through ayahs; individual playback stops after one. Speed, repeat and reciter settings persist, with Mishary Alafasy, Abdul Basit (Mujawwad) and Yasser Al-Dossary selectable. Synchronized word highlighting uses timestamps for the same recording. The reader can still play verses without word timing.

### Live content

1. Register a backend application in [Quran Foundation Developer Console](https://dev-console.quran.foundation/). Enable Client Credentials and obtain **production** credentials.
2. Set `QURAN_PROVIDER=foundation`, `QF_CLIENT_ID`, `QF_CLIENT_SECRET` and the space-separated `QF_SCOPE` from `.env.example`. Older grants may require `content` instead.
3. Restart the server. `/api/chapter/1?reciter=7` should return seven verses. The live reader follows pagination, requests Bengali word glosses, translation 161 (Taisirul Quran, Tawheed Publication), and reciter-specific audio. Unavailable content reports an error; it never silently substitutes a different translation.

Secrets remain server-side. Access tokens expire in memory and a 401 is retried once. API responses use `no-store`; client query caching is in memory. Only learning references/preferences persist. No Foundation response snapshots or audio files are bundled. See the [OAuth guide](https://api-docs.quran.foundation/docs/quickstart/), [developer terms](https://api-docs.quran.foundation/legal/developer-terms/) and [content attribution requirements](https://api-docs.quran.foundation/docs/connected-apps/). A future offline Foundation library must use Content Sync for supported resources. Loaded reading sessions remain usable offline; this is not an installable offline Quran.

### Accounts and database

Create a Supabase project and execute `supabase/migrations/001_progress.sql`. Enable email OTP/magic links, configure delivery, set the Site URL, and allow the exact local and production `/profile` redirects. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to the project's URL and **public** key.

The schema stores user progress as a private JSONB snapshot with owner-only RLS. Content is supplied by the provider, not duplicated in PostgreSQL. Account upload and restore are explicit profile actions; restore replaces that account's local copy, and upload replaces its server copy. Guest and signed-in storage are separate. This MVP does not merge simultaneous edits from different devices.

### Verify and deploy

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

#### Vercel deployment

[surah-nishan.vercel.app](https://surah-nishan.vercel.app) is linked to this [GitHub repository](https://github.com/nishan13551/noorpath). Push or merge to `main` to deploy to production. Other branches get preview deployments.

Server functions run in Singapore (`sin1`, set in `vercel.json`), the closest Vercel region to Bangladesh, so pages load faster for readers there.

The site and its API are publicly accessible without Vercel sign-in. Search engines may index it: `app/robots.ts` allows crawling (except `/api/`, `/saved` and `/profile`), `app/sitemap.ts` lists every page, and `app/layout.tsx` adds keywords and structured data. To verify the site in Google Search Console, set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel.

The deployment includes all surahs’ Arabic, Bengali meanings, and recitation without credentials. To enable account sync, set the optional environment variables in Vercel and add the production `/profile` URL to Supabase's redirect allowlist.

The header’s বাংলা / EN switch changes the interface and remembers the choice in this browser. Quran text stays in Arabic; verses and word meanings keep their sourced Bengali translations.
