import { expect, type Page } from '@playwright/test';
import { test, useSilentRecitations } from './silent-audio';

/** Starts the app in English with extra saved progress, before it hydrates. */
async function seed(page: Page, progress: Record<string, unknown> = {}) {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('noor:guest')) localStorage.setItem('noor:guest', JSON.stringify({ language: 'en', ...saved }));
  }, progress);
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('noor:guest') || '{}'));

test('every surah has word meanings and Bangla pronunciation', async ({ page }) => {
  await seed(page);
  await page.goto('/surah/67');
  await expect(page.locator('.ayah')).toHaveCount(30);
  await expect(page.getByRole('button', { name: 'Word by word' })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.ayah').first().getByRole('button', { name: /See word meaning/ }).first().click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.locator('.word-meaning-text')).not.toBeEmpty();
  await sheet.getByRole('button', { name: 'Close word notes' }).click();

  await page.getByRole('button', { name: 'Bangla pronunciation' }).click();
  await expect(page.locator('.ayah-pronunciation')).toHaveCount(30);
  await expect(page.locator('.ayah-pronunciation').first()).toContainText(/\p{Script=Bengali}/u);
  await expect(page.getByRole('link', { name: 'Notes & tafsir' }).nth(1)).toHaveAttribute('href', '/meaning/67/2');
});

test('search engines may index the site and find every surah', async ({ page, request }) => {
  const home = await request.get('/');
  expect(home.headers()['x-robots-tag']).toBeUndefined();
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Allow: /');
  expect(robots).toContain('Sitemap: https://surah-nishan.vercel.app/sitemap.xml');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://surah-nishan.vercel.app/surah/114</loc>');
  expect(sitemap).toContain('<loc>https://surah-nishan.vercel.app/meaning/2/255</loc>');
  expect(sitemap.match(/<loc>/g)).toHaveLength(10 + 114 + 6236);

  await page.goto('/surah/36');
  await expect(page).toHaveTitle(/Ya-Sin/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://surah-nishan.vercel.app/surah/36');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', 'https://surah-nishan.vercel.app/og/36.jpg');
  expect((await page.request.get('/og/36.jpg')).headers()['content-type']).toBe('image/jpeg');
});

test('hifz hides the text, marks ayahs memorised and reviews them when due', async ({ page }) => {
  await seed(page, { hifzSurah: 112 });
  await page.goto('/hifz');
  await expect(page.getByRole('heading', { name: 'Hifz', level: 1 })).toBeVisible();
  await expect(page.getByLabel('Surah', { exact: true })).toHaveValue('112');
  await expect(page.locator('.hifz-list .hifz-card')).toHaveCount(4);

  await page.getByRole('button', { name: 'Hide text' }).click();
  await expect(page.locator('.hifz-list .hifz-mask')).toHaveCount(4);
  await page.getByRole('button', { name: 'Show ayah 1' }).click();
  await expect(page.locator('.hifz-list .hifz-mask')).toHaveCount(3);

  const first = page.locator('.hifz-list .hifz-card').first();
  await first.getByRole('button', { name: 'I’ve memorised this' }).click();
  await expect(first).toContainText('Memorised · review in 1 day');
  await expect(page.getByText('1 of 4 ayahs memorised')).toBeVisible();
  expect((await saved(page)).hifz['112:1'].box).toBe(1);

  // Make it due, then review it.
  await page.evaluate(() => {
    const progress = JSON.parse(localStorage.getItem('noor:guest')!);
    progress.hifz['112:1'].due = '2000-01-01';
    localStorage.setItem('noor:guest', JSON.stringify(progress));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Start review' }).click();
  await expect(page.getByRole('heading', { name: /Ayah 1$/ })).toBeVisible();
  await expect(page.getByText('1 left')).toBeVisible();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'I remembered' }).click();
  await expect(page.getByRole('heading', { name: 'All caught up' })).toBeVisible();
  const { hifz } = await saved(page);
  expect(hifz['112:1'].box).toBe(2);
  expect(hifz['112:1'].due > '2000-01-01').toBe(true);
});

test('the player continues where the listener stopped', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);
  await seed(page, { resume: { id: 36, reciter: '7', t: 25 } });
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/');
  const bar = page.getByRole('complementary', { name: 'Recitation player' });
  await expect(bar).toContainText('Ya-Sin');
  await expect(bar).toContainText('Continues from 0:25');
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  const audio = page.locator('audio[data-audio="recitation"]');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThanOrEqual(25);
  await expect(audio).toHaveJSProperty('muted', false);
  await expect.poll(async () => (await saved(page)).resume).toMatchObject({ id: 36, reciter: '7' });
});

test('a deep link opens the player at a surah and time', async ({ page }) => {
  await seed(page);
  await page.setViewportSize({ width: 1300, height: 860 });
  await page.goto('/?surah=55&t=30&reciter=1');
  const bar = page.getByRole('complementary', { name: 'Recitation player' });
  await expect(bar).toContainText('Ar-Rahman');
  await expect(bar).toContainText('Continues from 0:30');
  await expect(bar).toContainText('Abdul Basit');
  await expect(page).toHaveURL(/\/$/);
});

test.describe('tafsir', () => {
// Requests the service worker makes would bypass page.route.
test.use({ serviceWorkers: 'block' });
test('the meaning page shows the chosen Bengali tafsir', async ({ page }) => {
  await seed(page);
  const requested: string[] = [];
  await page.route('**/api/tafsir/**', async (route) => {
    const url = new URL(route.request().url());
    requested.push(`${url.pathname}?${url.searchParams}`);
    const edition = url.searchParams.get('edition');
    await route.fulfill({ json: { text: edition === 'fathulmajid' ? null : `${edition} first paragraph\n\nsecond paragraph` } });
  });
  await page.goto('/meaning/2/255');
  await page.getByText('Tafsir (Bengali)').click();
  const tafsir = page.locator('.meaning-tafsir');
  await expect(tafsir.locator('.tafsir-body p')).toHaveText(['ahsanul first paragraph', 'second paragraph']);
  await tafsir.getByLabel('Tafsir', { exact: true }).selectOption('ibnkathir');
  await expect(tafsir.locator('.tafsir-body p').first()).toHaveText('ibnkathir first paragraph');
  await expect(tafsir).toContainText('Tawheed Publication');
  await tafsir.getByLabel('Tafsir', { exact: true }).selectOption('fathulmajid');
  await expect(tafsir.getByRole('link', { name: 'See ayah 254' })).toHaveAttribute('href', '/meaning/2/254');
  expect(requested).toEqual([
    '/api/tafsir/2/255?edition=ahsanul',
    '/api/tafsir/2/255?edition=ibnkathir',
    '/api/tafsir/2/255?edition=fathulmajid',
  ]);
  expect((await saved(page)).tafsir).toBe('fathulmajid');
});
});

test('a long surah renders every ayah and still opens at a linked ayah', async ({ page }) => {
  await seed(page);
  await page.goto('/surah/2#a255');
  await expect(page.locator('#a255')).toBeInViewport();
  await expect(page.locator('.ayah')).toHaveCount(286);
});

test('an unknown address shows a bilingual not-found page', async ({ page }) => {
  await seed(page);
  const response = await page.goto('/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'All surahs' }).click();
  await expect(page).toHaveURL(/\/quran$/);
});
