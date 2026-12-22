import { devices, expect } from '@playwright/test';
import { test, useSilentRecitations } from './silent-audio';

test('Ramadan shows Dhaka sehri and iftar, counts down and keeps the khatm', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-02-12T13:00:00+06:00'));
  await page.goto('/');
  await page.getByRole('navigation').getByRole('link', { name: 'রমজান' }).first().click();
  await expect(page).toHaveURL(/\/ramadan$/);
  await expect(page.getByText('আজ রমজানের ৪তম দিন')).toBeVisible();
  const times = page.locator('.ramadan-times');
  await expect(times).toContainText('৫:১৪ AM');
  await expect(times).toContainText('৫:৫৪ PM');
  await expect(times).toContainText('৪:৫৪:০০');
  await page.getByLabel(/শহর/).selectOption('sylhet');
  await expect(times).not.toContainText('৫:৫৪ PM');

  await expect(page.getByRole('heading', { name: 'পারা ৪' })).toBeVisible();
  await page.getByRole('button', { name: 'পড়া হলে চিহ্ন দিন' }).click();
  await expect(page.getByRole('button', { name: /পারা ৪/ }).last()).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('progressbar', { name: 'খতমের অগ্রগতি' })).toHaveAttribute('aria-valuenow', '1');

  await page.getByRole('button', { name: 'এক দিন পরে' }).click();
  await expect(page.getByText('আজ রমজানের ৩তম দিন')).toBeVisible();
});

test('tajweed colours mark the rules and explain them', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await page.route('**/api/tajweed/112', (route) => route.fulfill({
    json: {
      '112:1': 'قُلْ هُوَ <tajweed class=ham_wasl>ٱ</tajweed>للَّهُ أَحَ<tajweed class=qalaqah>د</tajweed>ٌ <span class=end>١</span>',
      '112:2': 'ٱللَّهُ <tajweed class=ham_wasl>ٱ</tajweed><tajweed class=laam_shamsiyah>ل</tajweed>صَّمَ<tajweed class=qalaqah>د</tajweed>ُ <span class=end>٢</span>',
      '112:3': 'لَمْ يَلِ<tajweed class=qalaqah>دْ</tajweed> وَلَمْ يُولَ<tajweed class=qalaqah>دْ</tajweed> <span class=end>٣</span>',
      '112:4': 'وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَ<tajweed class=qalaqah>دٌۢ</tajweed> <span class=end>٤</span>',
    },
  }));
  await page.goto('/surah/112');
  const toggle = page.getByRole('button', { name: 'তাজবীদের রং' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.tajweed-legend li')).toHaveCount(7);
  await expect(page.locator('#a1 .tj-qalqalah')).toHaveText('د');
  await expect(page.locator('#a2 .tj-silent')).toHaveCount(2);
  await page.reload();
  await expect(page.locator('#a3 .tj-qalqalah')).toHaveCount(2);
  await page.getByRole('button', { name: 'তাজবীদের রং' }).click();
  await expect(page.locator('.tj')).toHaveCount(0);
});

test('all twelve reciters are offered and a new one can be chosen', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await page.goto('/surah/1');
  const select = page.getByLabel('কারি নির্বাচন');
  await expect(select.locator('option')).toHaveCount(12);
  await select.selectOption('3');
  await expect(select.locator('option:checked')).toHaveText('আবদুর রহমান আস-সুদাইস (Abdur-Rahman As-Sudais)');
  await expect(select).toHaveValue('3');
});

test.describe('install', () => {
  test.use({ viewport: devices['iPhone 15 Pro'].viewport, isMobile: true, hasTouch: true, userAgent: devices['iPhone 15 Pro'].userAgent });
  test('iPhone users get a how-to; the card can be closed for good', async ({ page }) => {
    await page.goto('/');
    const card = page.getByRole('region', { name: 'নূরপাঠ অ্যাপ হিসেবে রাখুন' });
    await card.getByRole('button', { name: 'অ্যাপ ইনস্টল করুন' }).click();
    const guide = page.getByRole('dialog', { name: 'অ্যাপ হিসেবে যোগ করুন' });
    await expect(guide).toContainText('Add to Home Screen');
    await guide.getByRole('button', { name: 'ঠিক আছে' }).click();
    await expect(guide).toBeHidden();
    await card.getByRole('button', { name: 'বন্ধ করুন' }).click();
    await expect(card).toBeHidden();
    await page.reload();
    await expect(page.getByRole('heading', { name: /আসসালামু আলাইকুম/ })).toBeVisible();
    await expect(card).toBeHidden();
  });
});
