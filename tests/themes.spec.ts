import { expect, test } from '@playwright/test';

test('Iznik is the default colour and shuffle picks one of five others, kept before the app loads', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.addInitScript(() => { if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en' })); });
  await page.goto('/quran');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'iznik');
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(237, 243, 244)');
  await page.getByRole('button', { name: 'Settings' }).click();
  const colours = page.getByRole('group', { name: 'Colours' });
  await expect(colours.getByRole('button')).toHaveCount(2);
  await expect(colours.getByRole('button', { name: 'Iznik tiles' })).toHaveAttribute('aria-pressed', 'true');

  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const before = await page.locator('html').getAttribute('data-palette');
    await colours.getByRole('button', { name: /Shuffle colours/ }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-palette', before!);
    const now = (await page.locator('html').getAttribute('data-palette'))!;
    expect(['rose', 'olive', 'amethyst', 'slate', 'saffron']).toContain(now);
    seen.add(now);
  }
  expect(seen.size).toBeGreaterThan(1);
  await expect(colours.getByRole('button', { name: /Shuffle colours/ })).toContainText('Now:');
  const picked = await page.locator('html').getAttribute('data-palette');

  // The saved colour is applied before the app loads, so it never flashes.
  await page.route(/\/_next\/static\/chunks\/.*\.js/, (route) => route.abort());
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette', picked!);
});

test('colours and designs saved before this version fall back to Iznik and Pulse', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('noor:look', JSON.stringify({ dark: false, palette: 'parchment', layout: 'classic', chosen: true }));
      localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', palette: 'madinah', layout: 'bento', layoutChosen: true, bookmarks: ['1:1'] }));
    }
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'pulse');
  await expect(page.locator('html')).toHaveAttribute('data-palette', 'iznik');
  await expect(page.locator('.pulse-bar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Settings' }).first()).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest')!).bookmarks)).toEqual(['1:1']);
});
