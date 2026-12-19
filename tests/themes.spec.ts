import { expect, test } from '@playwright/test';

test('parchment is the default and a theme picked from the menu is kept', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/quran');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'parchment');
  await page.getByRole('button', { name: 'Settings' }).click();
  const menu = page.locator('#mobile-settings');
  await expect(menu.getByRole('button', { name: 'Parchment' })).toHaveAttribute('aria-pressed', 'true');
  await menu.getByRole('button', { name: 'Madinah' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'madinah');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(239, 242, 234)');

  // The saved theme is applied before the app loads, so it never flashes.
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'madinah');
});

test('the moving sky can be switched off and the desktop header has a theme menu', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/');
  await expect(page.locator('.deck-art .night-sky')).toHaveCount(1);
  await page.getByRole('button', { name: 'Change theme' }).click();
  const menu = page.locator('#theme-menu');
  await menu.getByRole('button', { name: 'Night sky', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'layl');
  await menu.getByRole('button', { name: /Moving night sky/ }).click();
  await expect(page.locator('.deck-art .night-sky')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest') || '{}'))).toMatchObject({ palette: 'layl', sky: false });
});

test('a whole-site design can be picked and changes the page layout', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/quran');
  await expect(page.locator('html')).not.toHaveAttribute('data-layout', /mushaf|studio|zen/);
  const header = page.locator('header[role="banner"]');
  expect((await header.boundingBox())!.width).toBeGreaterThan(1000);

  // Studio turns the header into a side menu.
  await page.getByRole('button', { name: 'Change theme' }).click();
  await page.locator('#theme-menu').getByRole('button', { name: /^Studio/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'studio');
  await expect.poll(async () => (await header.boundingBox())!.width).toBeLessThan(300);
  await expect(page.getByRole('link', { name: 'Surahs' }).first()).toBeVisible();

  // The design is kept and applied before the app loads.
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'studio');
  expect((await header.boundingBox())!.width).toBeLessThan(300);
});
