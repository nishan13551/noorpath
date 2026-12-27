import { devices, expect } from '@playwright/test';
import { test } from './silent-audio';

const friday = new Date('2026-12-25T10:00:00+06:00');

test('Friday shows its date, tasks, hadith and verses, and keeps what was ticked', async ({ page }) => {
  await page.clock.setFixedTime(friday);
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'আজ' }).first().click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.locator('.page-header')).toContainText('১৫ রজব ১৪৪৮ হিজরি');
  await expect(page.locator('.page-header [lang="en"]')).toHaveText('15 Rajab 1448 AH');
  await expect(page.locator('.today-week button[aria-pressed="true"] small')).toHaveText('15 Rajab');
  await expect(page.locator('.today-hero')).toContainText('জুমার দিন');
  await expect(page.locator('.today-fast')).toContainText('শুধু শুক্রবার একা না রেখে');

  const kahf = page.getByRole('checkbox', { name: 'সূরা কাহফ পড়ুন বা শুনুন' });
  await kahf.click();
  await expect(kahf).toBeChecked();
  await page.reload();
  await expect(kahf).toBeChecked();
  const row = page.locator('.today-task').filter({ has: kahf });
  await row.locator('.today-source').click();
  await expect(row.locator('.today-evidence')).toContainText('দুর্বল');

  const verse = page.locator('.today-list .today-card').first();
  await expect(verse.locator('.arabic')).not.toBeEmpty();
  await expect(verse.getByRole('link')).toHaveAttribute('href', '/surah/62#a9');
  await page.goto('/');
  await expect(page.locator('.pulse-kahf')).toHaveClass(/done/);
});

test('every kind of card can be copied and shared as a picture', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.clock.setFixedTime(friday);
  await page.goto('/today');
  const cards = [
    page.locator('.today-task').nth(1),
    page.locator('[aria-labelledby="today-verses"] .today-card').first(),
    page.locator('[aria-labelledby="today-hadiths"] .today-card').first(),
    page.locator('.today-hero article').first(),
  ];
  for (const card of cards) {
    await card.getByRole('button', { name: /^কপি করুন/ }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text.length).toBeGreaterThan(60);
    expect(text).toMatch(/http.+\/(today|surah\/\d+#a\d+)$/);
    await card.getByRole('button', { name: /^ছবি হিসেবে/ }).click();
    const picture = page.getByRole('dialog').getByRole('img');
    await expect(picture).toBeVisible();
    expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
    const bengaliPicture = await picture.getAttribute('src');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(picture).toHaveAttribute('lang', 'en');
    await expect(picture).not.toHaveAttribute('src', bengaliPicture!);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'ছবি সেভ করুন' }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/-en\.png$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'bn');
    await dialog.getByRole('button', { name: 'বাংলা', exact: true }).click();
    await expect(picture).toHaveAttribute('lang', 'bn');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});

test('other days can be previewed and the Hijri date moved with the moon', async ({ page }) => {
  await page.clock.setFixedTime(friday);
  await page.goto('/today');
  await page.getByRole('button', { name: /ঈদুল আজহা/ }).click();
  await expect(page.locator('.page-header')).toContainText('১০ জিলহজ');
  await expect(page.locator('.today-fast')).toContainText('রোজা রাখা নিষেধ');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'আজকের দিনে ফিরুন' }).click();
  await page.getByRole('button', { name: 'হিজরি তারিখ এক দিন কমান' }).click();
  await expect(page.locator('.page-header')).toContainText('১৪ রজব ১৪৪৮');
  await expect(page.locator('.today-week button[aria-pressed="true"] small')).toHaveText('14 Rajab');
});

test('the phone menu has Today in place of Surahs, which is on the home page', async ({ browser }) => {
  const { defaultBrowserType: _type, ...phone } = devices['Pixel 7'];
  void _type;
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  await page.goto('/');
  const tabs = page.getByRole('navigation', { name: 'মোবাইল নেভিগেশন' });
  await expect(tabs.getByRole('link')).toHaveText(['হোম', 'আজ', 'শিখুন', 'হিফজ', 'রমজান']);
  await page.locator('.pulse-quick').getByRole('link', { name: /সব ১১৪টি সূরা/ }).click();
  await expect(page).toHaveURL(/\/quran$/);
  await page.goto('/today');
  await expect(page.locator('.today-hero')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await context.close();
});
