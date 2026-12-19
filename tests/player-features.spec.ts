import { expect, type Page } from '@playwright/test';
import { fixture, test, useSilentRecitations } from './silent-audio';

async function openEnglishHome(page: Page) {
  // Seed before the app loads: it saves its own defaults once it hydrates.
  await page.addInitScript(() => {
    if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' }));
  });
  await page.goto('/');
  const region = page.getByRole('region', { name: 'Listen to the Quran' });
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeEnabled();
  return region;
}

const audioTime = (page: Page) =>
  page.locator('audio[data-audio="recitation"]').evaluate((el: HTMLAudioElement) => el.currentTime);
const setAudioTime = (page: Page, seconds: number) =>
  page.locator('audio[data-audio="recitation"]').evaluate((el: HTMLAudioElement, at) => { el.currentTime = at; }, seconds);
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test('the player shows the current ayah and repeats a range of ayahs', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  const region = await openEnglishHome(page);
  await expect(region.getByText('7 ayahs')).toBeVisible();
  await expect(region.getByRole('button', { name: 'Repeat ayahs' })).toBeDisabled();
  await region.getByRole('button', { name: 'Play surah' }).click();
  await expect(region.getByText('Ayah 1 / 7')).toBeVisible();
  await setAudioTime(page, 7);
  await expect(region.getByText('Ayah 2 / 7')).toBeVisible();
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Al-Fatihah · Ayah 2');
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe('Mishary Alafasy');

  await region.getByRole('button', { name: 'Repeat ayahs' }).click();
  const dialog = page.getByRole('dialog', { name: 'Repeat ayahs' });
  await dialog.getByLabel('From ayah').selectOption('1');
  await dialog.getByLabel('To ayah').selectOption('2');
  await dialog.getByLabel('Times').selectOption('2');
  await dialog.getByRole('button', { name: 'Start' }).click();
  const loop = region.getByRole('button', { name: /^Ayah 1–2/ });
  await expect(loop).toHaveText('Ayah 1–2 · 1/2');
  expect(await audioTime(page)).toBeLessThan(2);
  await setAudioTime(page, 11.6);
  await expect(loop).toHaveText('Ayah 1–2 · 2/2');
  await expect.poll(() => audioTime(page)).toBeLessThan(3);
  await setAudioTime(page, 11.6);
  await expect(region.getByRole('button', { name: 'Repeat ayahs' })).toBeVisible();
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Ayah repetition finished.' })).toBeVisible();
});

test('shuffle, keyboard shortcuts and the sleep timer', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  const region = await openEnglishHome(page);
  const shuffle = region.getByRole('button', { name: 'Shuffle surahs' });
  await shuffle.click();
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true');
  await region.getByRole('button', { name: 'Play surah' }).click();
  await expect(region.getByRole('button', { name: 'Pause' })).toBeVisible();
  await region.getByRole('button', { name: 'Next surah' }).click();
  await expect(region.getByRole('heading', { level: 2, name: 'Al-Fatihah' })).toHaveCount(0);
  await region.getByRole('button', { name: 'Previous surah' }).click();
  await expect(region.getByRole('heading', { level: 2, name: 'Al-Fatihah' })).toBeVisible();

  await blur(page);
  await page.keyboard.press('s');
  await expect(shuffle).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('n');
  await expect(region.getByRole('heading', { level: 2, name: 'Al-Baqarah' })).toBeVisible();
  await page.keyboard.press('p');
  await expect(region.getByRole('heading', { level: 2, name: 'Al-Fatihah' })).toBeVisible();
  await expect(region.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeVisible();
  await setAudioTime(page, 5);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => audioTime(page)).toBeGreaterThan(14);
  await page.keyboard.press('r');
  await expect(region.getByRole('button', { name: 'Repeat: Repeat this surah' })).toBeVisible();
  await page.keyboard.press('r');
  await page.keyboard.press('r');
  await expect(region.getByRole('button', { name: 'Repeat: Keep playing' })).toBeVisible();

  await region.getByRole('button', { name: 'Sleep timer' }).click();
  const timer = page.getByRole('dialog', { name: 'Sleep timer' });
  await timer.getByRole('button', { name: 'In 15 minutes' }).click();
  await expect(region.getByRole('button', { name: 'Stops in 15 min' })).toHaveAttribute('aria-pressed', 'true');
  await region.getByRole('button', { name: 'Stops in 15 min' }).click();
  await timer.getByRole('button', { name: 'When this surah ends' }).click();
  await region.getByRole('button', { name: 'Play surah' }).click();
  await setAudioTime(page, 39.5);
  await expect(page.getByRole('status').filter({ hasText: 'Sleep timer: playback stopped.' })).toBeVisible();
  await expect(region.getByRole('heading', { level: 2, name: 'Al-Fatihah' })).toBeVisible();
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeVisible();
  await expect(region.getByRole('button', { name: 'Sleep timer' })).toHaveAttribute('aria-pressed', 'false');
});

test.describe('offline downloads', () => {
  // Page routes do not see requests a service worker makes (production builds register one).
  test.use({ serviceWorkers: 'block' });

test('a surah can be downloaded for offline listening and removed', async ({ page }) => {
  await page.route('https://download.quranicaudio.com/**', (route) => route.fulfill({
    status: 200,
    body: fixture,
    headers: { 'Content-Type': 'audio/mpeg', 'Access-Control-Allow-Origin': '*', 'Content-Length': String(fixture.length) },
  }));
  const region = await openEnglishHome(page);
  await region.getByRole('button', { name: 'Download Al-Fatihah for offline' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Al-Fatihah saved for offline listening.' })).toBeVisible();
  const remove = region.getByRole('button', { name: 'Remove Al-Fatihah download' });
  await expect(remove).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(async () => {
    const stored = await (await caches.open('noor-audio-v1')).match('https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/1.mp3');
    return stored ? (await stored.arrayBuffer()).byteLength : 0;
  })).toBe(fixture.length);
  await page.reload();
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(region.getByRole('button', { name: 'Download Al-Fatihah for offline' })).toBeVisible();
});
});
