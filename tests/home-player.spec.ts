import { expect } from '@playwright/test';
import { test, useSilentRecitations } from './silent-audio';

const english = () => {
  if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' }));
};

test('the Pulse player plays on demand, follows the ayahs, and supports transport, volume and reciters', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await page.addInitScript(english);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  const audio = page.locator('audio[data-audio="recitation"]');
  await expect(audio).not.toHaveAttribute('src', /.+/);
  const bar = page.getByRole('complementary', { name: 'Recitation player' });
  await expect(bar.getByRole('button', { name: 'Previous' })).toBeDisabled();
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/1\.mp3$/);
  const timeline = bar.getByRole('slider', { name: 'Audio position' });
  await expect(timeline).toHaveAttribute('max', '40');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0);

  await bar.getByRole('button', { name: 'Full screen player' }).click();
  const now = page.getByRole('dialog', { name: 'Al-Fatihah' });
  // The first caption request can be slow while the development server compiles.
  await expect(now.locator('.pulse-now-ayahno')).toHaveText('Ayah 1', { timeout: 20000 });
  await expect(now.locator('.pulse-now-ayah')).toContainText('بِسْمِ');
  await expect(now.locator('.pulse-now-meaning')).toContainText('নামে');
  // Ayah 2 starts at 6.09 s; seek past it rather than rely on playback speed under load.
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 6.3; });
  await expect(now.locator('.pulse-now-ayahno')).toHaveText('Ayah 2');
  await now.getByRole('button', { name: 'Pause' }).click();
  await expect(now.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 1; });
  await expect(now.locator('.pulse-now-ayahno')).toHaveText('Ayah 1');
  await now.getByRole('button', { name: 'Minimise player' }).click();
  await expect(now).toBeHidden();

  const volume = bar.getByRole('slider', { name: 'Volume', exact: true });
  await volume.press('ArrowLeft');
  await expect(volume).toHaveValue('0.95');
  await bar.getByRole('button', { name: 'Mute', exact: true }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.muted || el.volume === 0)).toBe(true);
  await bar.getByRole('button', { name: 'Unmute' }).click();
  await expect(volume).toHaveValue('0.95');

  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(bar).toContainText('Al-Baqarah');
  await bar.getByRole('button', { name: 'Previous' }).click();
  await expect(bar).toContainText('Al-Fatihah');

  // At the end of a surah the next one starts.
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.8; });
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/2\.mp3$/);
  await expect(bar).toContainText('Al-Baqarah');

  // Pick a surah from the home search, then change reciter in the full-screen player.
  const box = page.getByRole('combobox', { name: 'Find a surah' });
  await box.fill('114');
  await page.getByRole('list', { name: 'Surah list' }).getByRole('button', { name: 'Play: An-Nas' }).click();
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/114\.mp3$/);
  await expect(bar.getByRole('button', { name: 'Next' })).toBeDisabled();
  await bar.getByRole('button', { name: 'Full screen player' }).click();
  const nas = page.getByRole('dialog', { name: 'An-Nas' });
  await nas.getByRole('combobox', { name: 'Reciter' }).selectOption({ label: 'Yasser Al-Dossary' });
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
  await expect(nas.getByRole('button', { name: 'Pause' })).toBeVisible();
  await nas.getByRole('button', { name: 'Pause' }).click();
  // Yasser pauses between 5.71 and 6.03; keep ayah 1 until ayah 2 begins.
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 5.9; });
  await expect(nas.locator('.pulse-now-ayahno')).toHaveText('Ayah 1');
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 6.1; });
  await expect(nas.locator('.pulse-now-ayahno')).toHaveText('Ayah 2');

  // Spotify-style repeat: keep playing → repeat this surah → stop after this surah.
  const repeat = nas.getByRole('button', { name: /^Repeat:/ });
  await expect(repeat).toHaveAccessibleName('Repeat: Keep playing');
  await repeat.click();
  await expect(repeat).toHaveAccessibleName('Repeat: Repeat this surah');
  await nas.getByRole('button', { name: 'Play', exact: true }).click();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.8; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime > 0 && el.currentTime < 39)).toBe(true);
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
  await repeat.click();
  await expect(repeat).toHaveAccessibleName('Repeat: Stop after this surah');
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.8; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.ended)).toBe(true);
  await expect(nas.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await nas.getByRole('link', { name: 'Read surah' }).click();
  await expect(page).toHaveURL(/\/surah\/114$/);
  await expect(bar).toBeVisible();
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
});

test('Pulse fits narrow phones; the settings menu switches language and dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await expect(page.locator('.pulse-hero .pulse-play-big')).toBeInViewport();
  expect(await fits()).toBe(true);
  await page.getByRole('button', { name: 'সেটিংস' }).click();
  const panel = page.locator('#pulse-settings');
  await expect(panel.getByRole('button', { name: 'বাংলা', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'English', exact: true }).click();
  await panel.getByRole('button', { name: 'Dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { name: /Assalamu alaikum/ })).toBeVisible();
  await page.getByRole('button', { name: 'Show all surahs' }).click();
  await expect(page.locator('.hero-results li')).toHaveCount(114);
  expect(await fits()).toBe(true);
});

test('surah search finds ayah pronunciations after name matches', async ({ page }) => {
  await page.goto('/');
  const box = page.getByRole('combobox', { name: 'সূরা খুঁজুন' });
  await box.fill('mulk');
  const results = page.locator('.hero-results li');
  await expect(results.first()).toContainText('আল-মুলক');
  await box.fill('Qul huwallahu ahad');
  await expect(results.first()).toContainText('আল-ইখলাস');
  await box.fill('১১৪');
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('আন-নাস');

  await page.goto('/meaning');
  await page.getByRole('searchbox').fill('fa bi ayyi alaa i rabbikuma tukaththibaan');
  await expect(page.locator('.surah-card').first()).toHaveAttribute('href', '/meaning/55');
});
