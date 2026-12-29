import { expect, test } from '@playwright/test';

const guest = (art: object) => {
  localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', art }));
};

test('the home player background shuffles, moves on with the button, and can be kept or turned off', async ({ page }) => {
  // A theme picked 31 minutes ago is due for a shuffle.
  await page.addInitScript(guest, { mode: 'shuffle', theme: 'tawaf', at: Date.now() - 31 * 60 * 1000 });
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  const hero = page.locator('.pulse-hero');
  const art = hero.locator('.player-art svg');
  await expect(art).toBeVisible();
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest') || '{}').art);
  await expect.poll(async () => (await stored()).theme).not.toBe('tawaf');
  expect(Date.now() - (await stored()).at).toBeLessThan(60_000);

  // The button moves to a different background straight away.
  const next = hero.getByRole('button', { name: /^Next background/ });
  const before = (await stored()).theme;
  await next.click();
  await expect.poll(async () => (await stored()).theme).not.toBe(before);

  // The card's own off button turns the background off, and back on.
  await hero.getByRole('button', { name: 'Turn off the background' }).click();
  await expect(art).toHaveCount(0);
  await expect(next).toHaveCount(0);
  await hero.getByRole('button', { name: 'Turn on the background' }).click();
  await expect(art).toBeVisible();
  expect((await stored()).mode).toBe('shuffle');

  // Settings: plain removes the moving background and the button.
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.locator('#pulse-settings');
  await settings.getByRole('button', { name: /^Plain/ }).click();
  await expect(art).toHaveCount(0);
  await expect(next).toHaveCount(0);
  await settings.getByRole('button', { name: /^Keep one/ }).click();
  await expect(art).toBeVisible();
  await expect(settings.getByRole('button', { name: /^Keep one/ })).toHaveAttribute('aria-pressed', 'true');
});

test('a kept background does not shuffle, and the card stays readable on a phone', async ({ page }) => {
  await page.addInitScript(guest, { mode: 'keep', theme: 'fireworks', at: Date.now() - 2 * 60 * 60 * 1000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const hero = page.locator('.pulse-hero');
  await expect(hero.locator('.player-art svg')).toBeVisible();
  await expect(hero.getByRole('button', { name: 'Next background (now: Eid Fireworks)' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await hero.screenshot({ path: test.info().outputPath('phone-hero.png') });
});
