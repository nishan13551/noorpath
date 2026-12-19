import { expect, test } from '@playwright/test';

test('a new visitor gets the Pulse design', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'pulse');
  await expect(page.locator('.pulse-bar')).toBeVisible();
  await expect(page.locator('header[role="banner"]')).toHaveCount(0);
});

test('old saved settings move to Pulse unless Classic was picked', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('noor:look', JSON.stringify({ dark: false, palette: 'emerald', layout: 'classic' }));
    }
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-layout', 'pulse');
});
