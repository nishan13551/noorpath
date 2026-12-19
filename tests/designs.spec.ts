import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route(/quranicaudio|everyayah|qurancdn/, (route) => route.abort());
});

test('Pulse has its own menus, a player bar on every page and a full-screen player', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/');
  await page.getByRole('button', { name: 'Change theme' }).click();
  await page.locator('#theme-menu').getByRole('button', { name: /^Pulse/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'pulse');
  await expect(page.locator('.pulse-side')).toBeVisible();
  await expect(page.locator('body > header[role="banner"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Assalamu alaikum/ })).toBeVisible();

  await page.locator('.pulse-tile').filter({ hasText: 'Al-Ikhlas' }).first().hover();
  await page.getByRole('button', { name: 'Play: Al-Ikhlas' }).first().click();
  const bar = page.getByRole('complementary', { name: 'Recitation player' });
  await expect(bar).toContainText('Al-Ikhlas');

  await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Surahs' }).click();
  await expect(page).toHaveURL(/\/quran$/);
  await expect(bar).toContainText('Al-Ikhlas');

  await page.getByRole('button', { name: 'Full screen player' }).click();
  const now = page.getByRole('dialog', { name: 'Al-Ikhlas' });
  await expect(now).toBeVisible();
  await now.getByRole('button', { name: 'Yasser Al-Dossary' }).click();
  await expect(now.getByRole('button', { name: 'Yasser Al-Dossary' })).toHaveAttribute('aria-pressed', 'true');
  await now.getByRole('button', { name: 'Minimise player' }).click();
  await expect(now).toBeHidden();
});

test('Bento has a search box, a dock and a round player', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', layout: 'bento' })); });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'bento');
  await expect(page.locator('.bento-dock')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reading goal' })).toBeVisible();

  await page.getByRole('button', { name: /Search surahs, pages/ }).click();
  await page.getByRole('searchbox').fill('36');
  await page.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL(/\/surah\/36$/);
  await expect(page.locator('.bento-dock a.current')).toContainText('Surahs');

  await page.locator('.bento-orb').click();
  const card = page.getByRole('region', { name: 'Recitation player' });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(card.getByRole('button', { name: 'Close player' })).toBeVisible();

  // Back to the original look from the settings menu.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('#bento-settings').getByRole('button', { name: /^Classic/ }).click();
  await expect(page.locator('body > header[role="banner"]')).toHaveCount(1);
  await expect(page.locator('.bento-dock')).toHaveCount(0);
});
