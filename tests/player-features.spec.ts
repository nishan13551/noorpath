import { expect, type Page } from '@playwright/test';
import { fixture, test, useSilentRecitations } from './silent-audio';

async function openEnglishHome(page: Page) {
  // Seed before the app loads: it saves its own defaults once it hydrates.
  await page.addInitScript(() => {
    if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' }));
  });
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  const bar = page.getByRole('complementary', { name: 'Recitation player' });
  await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeEnabled();
  return bar;
}

const audioTime = (page: Page) =>
  page.locator('audio[data-audio="recitation"]').evaluate((el: HTMLAudioElement) => el.currentTime);
const setAudioTime = (page: Page, seconds: number) =>
  page.locator('audio[data-audio="recitation"]').evaluate((el: HTMLAudioElement, at) => { el.currentTime = at; }, seconds);
const blur = (page: Page) => page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

test('the player shows the current ayah and repeats a range of ayahs', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  const bar = await openEnglishHome(page);
  await expect(bar).toContainText('7 ayahs');
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(bar).toContainText('Ayah 1 / 7');
  await setAudioTime(page, 7);
  await expect(bar).toContainText('Ayah 2 / 7');
  await expect.poll(() => page.evaluate(() => navigator.mediaSession.metadata?.title)).toBe('Al-Fatihah · Ayah 2');
  expect(await page.evaluate(() => navigator.mediaSession.metadata?.artist)).toBe('Mishary Alafasy');

  await bar.getByRole('button', { name: 'Full screen player' }).click();
  const now = page.getByRole('dialog', { name: 'Al-Fatihah' });
  const repeat = now.getByRole('region', { name: 'Repeat ayahs' });
  await repeat.getByLabel('From ayah').selectOption('1');
  await repeat.getByLabel('To ayah').selectOption('2');
  await repeat.getByLabel('Times').selectOption('2');
  await repeat.getByRole('button', { name: 'Start' }).click();
  const status = repeat.getByRole('status');
  await expect(status).toHaveText('Ayah 1–2 · 1/2');
  expect(await audioTime(page)).toBeLessThan(2);
  await setAudioTime(page, 11.6);
  await expect(status).toHaveText('Ayah 1–2 · 2/2');
  await expect.poll(() => audioTime(page)).toBeLessThan(3);
  await setAudioTime(page, 11.6);
  await expect(repeat.getByRole('button', { name: 'Start' })).toBeVisible();
  await expect(now.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Ayah repetition finished.' })).toBeVisible();
});

test('shuffle, keyboard shortcuts and the sleep timer', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  const bar = await openEnglishHome(page);
  const shuffle = bar.getByRole('button', { name: 'Shuffle surahs' });
  await shuffle.click();
  await expect(shuffle).toHaveAttribute('aria-pressed', 'true');
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(bar.getByRole('button', { name: 'Pause' })).toBeVisible();
  await bar.getByRole('button', { name: 'Next' }).click();
  await expect(bar.locator('.pulse-bar-text strong')).not.toHaveText('Al-Fatihah');
  await bar.getByRole('button', { name: 'Previous' }).click();
  await expect(bar.locator('.pulse-bar-text strong')).toHaveText('Al-Fatihah');

  await blur(page);
  await page.keyboard.press('s');
  await expect(shuffle).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('n');
  await expect(bar.locator('.pulse-bar-text strong')).toHaveText('Al-Baqarah');
  await page.keyboard.press('p');
  await expect(bar.locator('.pulse-bar-text strong')).toHaveText('Al-Fatihah');
  await expect(bar.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(bar.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await setAudioTime(page, 5);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => audioTime(page)).toBeGreaterThan(14);
  await page.keyboard.press('r');
  await expect(bar.getByRole('button', { name: 'Repeat: Repeat this surah' })).toBeVisible();
  await page.keyboard.press('r');
  await page.keyboard.press('r');
  await expect(bar.getByRole('button', { name: 'Repeat: Keep playing' })).toBeVisible();

  await bar.getByRole('button', { name: 'Full screen player' }).click();
  const now = page.getByRole('dialog', { name: 'Al-Fatihah' });
  const timer = now.getByRole('group', { name: 'Sleep timer' });
  await timer.getByRole('button', { name: '15 min' }).click();
  await expect(now.getByRole('status').filter({ hasText: 'Sleep timer is on' })).toBeVisible();
  await timer.getByRole('button', { name: 'End of surah' }).click();
  await expect(timer.getByRole('button', { name: 'End of surah' })).toHaveAttribute('aria-pressed', 'true');
  await now.getByRole('button', { name: 'Play', exact: true }).click();
  await setAudioTime(page, 39.8);
  await expect(page.getByRole('status').filter({ hasText: 'Sleep timer: playback stopped.' })).toBeVisible();
  await expect(now.getByRole('heading', { name: 'Al-Fatihah' })).toBeVisible();
  await expect(now.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(timer.getByRole('button', { name: 'End of surah' })).toHaveAttribute('aria-pressed', 'false');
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
  await page.addInitScript(() => localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })));
  await page.goto('/surah/1');
  await page.getByRole('button', { name: 'Download for offline' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Al-Fatihah saved for offline listening.' })).toBeVisible();
  const remove = page.getByRole('button', { name: 'Offline · remove' });
  await expect(remove).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(async () => {
    const stored = await (await caches.open('noor-audio-v1')).match('https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/1.mp3');
    return stored ? (await stored.arrayBuffer()).byteLength : 0;
  })).toBe(fixture.length);
  await page.reload();
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(page.getByRole('button', { name: 'Download for offline' })).toBeVisible();
});
});
