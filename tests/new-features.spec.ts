import { expect, type Page } from '@playwright/test';
import { test } from './silent-audio';

async function seed(page: Page, progress: Record<string, unknown> = {}) {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', ...saved }));
  }, progress);
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest') || '{}'));

test('the verse of the day loads one ayah and can be shared as a picture', async ({ page }) => {
  await seed(page);
  await page.goto('/');
  const daily = page.locator('.daily-excerpt');
  await expect(daily.locator('.daily-verse')).not.toBeEmpty();
  await expect(daily.locator('.daily-ref')).toHaveAttribute('href', /^\/surah\/\d+#a\d+$/);
  await daily.getByRole('button', { name: 'Share as a picture' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share as a picture' });
  const picture = dialog.getByRole('img');
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Save picture' }).click();
  expect((await download).suggestedFilename()).toMatch(/^noorpath-\d+-\d+\.png$/);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test('an ayah in the reader can be shared and a whole surah marked as read', async ({ page }) => {
  await seed(page);
  await page.goto('/surah/112');
  await expect(page.locator('.ayah')).toHaveCount(4);
  await page.getByRole('button', { name: 'Share verse 2 as a picture' }).click();
  const dialog = page.getByRole('dialog', { name: 'Share as a picture' });
  await expect(dialog.getByRole('img', { name: /Al-Ikhlas · 112:2|112:2/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Download for offline' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark whole surah as read' }).click();
  await expect(page.getByRole('button', { name: 'Whole surah read' })).toBeDisabled();
  expect((await saved(page)).studied).toEqual(['112:1', '112:2', '112:3', '112:4']);
  await expect(page.getByRole('link', { name: /Next surah/ })).toHaveAttribute('href', '/surah/113');
});

test('a reading goal is set on the profile and followed on the home page', async ({ page }) => {
  await seed(page, { studied: ['1:1', '1:2'] });
  await page.goto('/profile');
  await page.getByRole('button', { name: '30 days' }).click();
  await expect(page.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true');
  const goal = (await saved(page)).goal;
  expect(goal).toMatchObject({ days: 30, base: 2 });
  await page.goto('/');
  const card = page.locator('.home-goal');
  await expect(card).toContainText('Day 1 of 30 · read 208 ayahs today');
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
});

test('the daily reminder downloads a calendar file for the chosen time', async ({ page, request }) => {
  await seed(page);
  await page.goto('/profile');
  await page.getByLabel('Time').fill('21:15');
  await expect(page.getByRole('link', { name: 'Add to calendar' })).toHaveAttribute('href', '/api/reminder?time=21%3A15&lang=en');
  const response = await request.get('/api/reminder?time=21%3A15&lang=en');
  expect(response.headers()['content-type']).toContain('text/calendar');
  const body = await response.text();
  expect(body).toContain('RRULE:FREQ=DAILY');
  expect(body).toMatch(/DTSTART:\d{8}T211500\r\n/);
  await expect(page.getByRole('heading', { name: 'Offline surahs' })).toBeVisible();
});
