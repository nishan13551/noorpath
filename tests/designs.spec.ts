import { expect, test } from './classic';

test.beforeEach(async ({ page }) => {
  await page.route(/quranicaudio|everyayah|qurancdn/, (route) => route.abort());
});

test('Pulse (the only design) has its own menus, a player bar on every page and a full-screen player', async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/');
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
