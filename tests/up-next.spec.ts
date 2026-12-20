import { expect, type Page } from '@playwright/test';
import { test, useSilentRecitations } from './silent-audio';

/** Pulse, in English, on a phone. */
async function pulse(page: Page, progress: Record<string, unknown> = {}) {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.addInitScript((saved) => {
    localStorage.setItem('noor:look', JSON.stringify({ layout: 'pulse', layoutChosen: true, chosen: true }));
    if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', layout: 'pulse', layoutChosen: true, ...saved }));
  }, progress);
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest') || '{}'));
const audio = (page: Page) => page.locator('audio[data-audio="recitation"]');
/** Lets the playing recording run to its end. */
async function finish(page: Page) {
  await expect(audio(page)).toHaveJSProperty('paused', false);
  await audio(page).evaluate((el: HTMLAudioElement) => { el.currentTime = el.duration - 0.2; });
}

test('surahs line up in Up next, play in order and save as a playlist', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await pulse(page);
  await page.goto('/');
  const box = page.getByRole('combobox', { name: 'Find a surah' }).first();
  await box.click();
  // Nothing playing yet: "Play next" just plays.
  await page.getByRole('button', { name: 'Play next: Al-Mulk' }).click();
  await expect(page.locator('.pulse-bar-track')).toHaveAttribute('aria-label', /Al-Mulk/);
  await box.click();
  await page.getByRole('button', { name: 'Play next: Ya-Sin' }).click();
  await page.getByRole('button', { name: 'Play next: Ar-Rahman' }).click();
  expect((await saved(page)).queue).toEqual([36, 55]);

  await page.keyboard.press('Escape');
  await page.locator('.pulse-bar-track').click();
  const player = page.getByRole('dialog');
  const upNext = player.getByRole('region', { name: /Up next/ });
  await expect(upNext.locator('li')).toHaveCount(2);
  await upNext.getByRole('button', { name: 'Save as playlist' }).click();
  expect((await saved(page)).playlists[0].surahs).toEqual([36, 55]);

  // When a surah ends, the next one in line starts.
  await finish(page);
  await expect(page.locator('.pulse-bar-track')).toHaveAttribute('aria-label', /Ya-Sin/);
  await expect(upNext.locator('li')).toHaveCount(1);
  await upNext.getByRole('button', { name: 'Remove: Ar-Rahman' }).click();
  await expect(upNext).toHaveCount(0);
  expect((await saved(page)).queue).toEqual([]);
});

test('the full-screen player saves the ayah being recited', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await pulse(page);
  await page.goto('/');
  await page.locator('.hero-chips button').first().click();
  await page.locator('.pulse-bar-track').click();
  const save = page.getByRole('dialog').getByRole('button', { name: 'Save this ayah' });
  await save.click();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Remove from saved' })).toHaveAttribute('aria-pressed', 'true');
  expect((await saved(page)).bookmarks).toEqual([expect.stringMatching(/^36:\d+$/)]);
  await page.getByRole('dialog').getByRole('button', { name: 'Share as a picture' }).click();
  await expect(page.getByRole('dialog', { name: /Share/ })).toBeVisible();
});

test('playlists play with one tap and Al-Kahf shows on Fridays', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00'));
  await pulse(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Play: Before sleep' }).click();
  await expect(page.locator('.pulse-bar-track')).toHaveAttribute('aria-label', /Al-Mulk/);
  expect((await saved(page)).queue).toEqual([32, 112, 113, 114]);

  const kahf = page.getByRole('region', { name: /Friday/ });
  await kahf.getByRole('button', { name: 'Play Al-Kahf' }).click();
  await expect(page.locator('.pulse-bar-track')).toHaveAttribute('aria-label', /Al-Kahf/);
  await finish(page);
  await expect(kahf).toContainText('You finished Al-Kahf today');
  expect((await saved(page)).kahfDone).toBe('2026-12-25');
});

test('no Al-Kahf card on other days', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T10:00:00'));
  await pulse(page);
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Playlists' })).toBeVisible();
  await expect(page.getByRole('region', { name: /Friday/ })).toHaveCount(0);
});
