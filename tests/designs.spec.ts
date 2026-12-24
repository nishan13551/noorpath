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
  const reciter = now.getByRole('combobox', { name: 'Reciter' });
  await reciter.selectOption({ label: 'Yasser Al-Dossary' });
  await expect(reciter).toHaveValue('8');
  await page.setViewportSize({ width: 1118, height: 967 });
  const reading = now.getByRole('region', { name: 'Ayah and Bengali meaning' });
  const panel = await reading.boundingBox();
  const selector = await reciter.boundingBox();
  expect(panel!.x + panel!.width).toBeLessThan(selector!.x);
  expect(selector!.y).toBeLessThan(panel!.y + panel!.height);
  await page.setViewportSize({ width: 360, height: 740 });
  expect((await reciter.boundingBox())!.y).toBeGreaterThan((await reading.boundingBox())!.y);
  expect(await now.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await now.getByRole('button', { name: 'Minimise player' }).click();
  await expect(now).toBeHidden();
});
