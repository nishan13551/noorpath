import { expect, test } from './classic';

test('find a surah and study its Bengali meaning one ayah at a time', async ({ page }) => {
  // The Meanings tab was removed from the menu; the page stays reachable by address and from each ayah.
  await page.goto('/meaning');
  await expect(page.getByRole('heading', { name: 'কুরআনের বাংলা অর্থ' })).toBeVisible();
  await expect(page.locator('.surah-card')).toHaveCount(114);
  await page.getByRole('link', { name: /আল-ফাতিহা দিয়ে শুরু/ }).click();
  await expect(page.getByRole('heading', { name: 'আয়াত ১:১' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'আগের আয়াত' })).toBeDisabled();
  await expect(page.locator('.meaning-translation p')).toContainText('আল্লাহ্‌র নামে');
  await page.getByText('অনুবাদকের টীকা', { exact: true }).click();
  await expect(page.locator('.meaning-notes[open] p')).toBeVisible();
  await page.getByRole('link', { name: 'পরের আয়াত' }).click();
  await expect(page).toHaveURL(/\/meaning\/1\/2$/);
  await expect(page.getByRole('heading', { name: 'আয়াত ১:২' })).toBeVisible();
  await expect(page.locator('.meaning-notes[open]')).toHaveCount(0);
  await page.getByRole('link', { name: 'আগের আয়াত' }).click();
  await expect(page.getByRole('heading', { name: 'আয়াত ১:১' })).toBeVisible();
  await page.getByRole('link', { name: 'সব সূরার বাংলা অর্থ' }).click();
  await page.getByRole('searchbox', { name: 'সূরা খুঁজুন' }).fill('বাকারা');
  await expect(page.locator('.surah-card')).toHaveCount(1);
  await page.locator('.surah-card').click();
  await page.getByLabel('আয়াতে যান').selectOption('282');
  await page.getByRole('button', { name: 'যান', exact: true }).click();
  await expect(page).toHaveURL(/\/meaning\/2\/282$/);
  await expect(page.getByRole('heading', { name: 'আয়াত ২:২৮২' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'QuranEnc.com' })).toHaveAttribute('href', /bengali_zakaria\/2\/282$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
});
