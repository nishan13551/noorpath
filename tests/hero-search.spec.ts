import { expect, test } from '@playwright/test';

test('the Pulse home card lists every surah, narrows as you type and plays it; swiping the bar changes surah', async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('/');
  const name36 = new RegExp(`${await page.locator('.hero-chips button').first().innerText().then((text) => text.trim())}|Ya-Sin`);
  const box = page.getByRole('combobox', { name: /সূরা খুঁজুন|Find a surah/ }).first();
  await box.click();
  await expect(page.locator('.hero-results li')).toHaveCount(114);
  await box.fill('yaseen');
  const first = page.locator('.hero-results li').first();
  await expect(first).toContainText(/৩৬|36|Ya-Sin/);
  await first.getByRole('button').first().click();
  await expect(page.locator('.hero-dropdown')).toHaveCount(0);
  await expect(page.locator('.pulse-bar-track')).toHaveAttribute('aria-label', name36);
  await expect(box).toHaveValue('');
  await expect(page.locator('.hero-chips button')).toHaveCount(6);

  await page.locator('.pulse-bar-track').evaluate((el) => {
    const touch = (x: number) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 10 });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(300)], changedTouches: [touch(300)], bubbles: true }));
    el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [touch(120)], bubbles: true }));
  });
  await expect(page.locator('.pulse-bar-track')).not.toHaveAttribute('aria-label', name36);
});
