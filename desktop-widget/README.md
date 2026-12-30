# Noorpath desktop widget

The surah player as a card pinned to the Windows desktop, styled to match the Slate Rainmeter skins (256 px wide, frosted glass, sage accent, Oxanium / Geist Mono).

```sh
pip install pywebview
pythonw noorpath_widget.pyw          # pinned to the desktop
python noorpath_widget.pyw --float   # an ordinary window, for working on the design
```

**For users:** the site's Settings → "Desktop player" (shown on Windows only, `components/DesktopWidget.tsx`) walks through downloading `/downloads/NoorpathPlayer.exe`.

**Rebuild the exe** after changing the widget, then commit `public/downloads/NoorpathPlayer.exe`:

```sh
pip install pywebview pyinstaller
powershell -ExecutionPolicy Bypass -File desktop-widget\build.ps1
```

The exe is unsigned, so Windows SmartScreen asks "More info → Run anyway" the first time. Opening it twice does nothing (one widget at a time). "Start with Windows" copies the exe to `%LOCALAPPDATA%\Noorpath\NoorpathPlayer.exe` and starts that copy, so moving or deleting the download doesn't break it. Once the person has run it, the widget removes the "downloaded from the internet" mark (`Zone.Identifier`) from itself and that copy, so Windows doesn't ask again at every sign-in. Running a newer download also updates the copy.

- **On the desktop like a Rainmeter skin:** always under app windows, no taskbar button, and still there after Win+D (the window is owned by the desktop's `Progman` window). The first time it opens at the top right of the screen; drag it by the top row and the position is saved.
- **Player:** the same QuranicAudio recordings and 12 reciters as the site (`lib/content.ts`). The current ayah comes from the site's `/api/recitation-text/{surah}?reciter=` and is cached per recording. The card is 512 × 276 (two Slate columns wide): the player on the left; on the right a Surah dropdown (type a name, number, Arabic or Bengali, or a spelling like "yaseen", or open the full list), the Reciter dropdown and the volume bar.
- **Keys** (click the card first): Space/K play, ←/→ (J/L) seek 10 s, N/P next/previous, S shuffle, R repeat, M mute, F or / search.
- **Menu** (⋮ or right-click): open the website, read this surah on the site, start with Windows, close.
- Saved state: the surah, reciter, position, volume, repeat and shuffle live in the widget's own WebView storage under `%LOCALAPPDATA%\Noorpath\widget` (separate from the website's progress in your browser).

Fonts in `fonts/` are copied from Slate and are under the SIL Open Font License (`fonts/OFL-*.txt`). `chapters.json` is a copy of `data/chapters.json`.
