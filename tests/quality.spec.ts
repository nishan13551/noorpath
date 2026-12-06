import { expect, test } from '@playwright/test';

const routes = [
  ['/', '.daily-excerpt'],
  ['/quran', '.surah-card'],
  ['/surah/1', '.ayah'],
  ['/surah/114', '.ayah'],
  ['/surah/2', '.empty'],
  ['/learn', '.practice-reading'],
  ['/saved', '.empty'],
  ['/profile', '#profile-reciter'],
  ['/about', '.prose'],
  ['/privacy', '.prose'],
  ['/terms', '.prose'],
];

test('main routes render without errors or horizontal overflow', async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  for (const [route, ready] of routes) {
    const response = await page.goto(route);
    expect(response?.ok(), route).toBe(true);
    await expect(page.locator(ready).first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 }), route).toHaveCount(1);
    await expect(page.getByRole('main')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    // Let background Next.js requests settle before the next full navigation.
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(1);
  }
  expect(errors).toEqual([]);
});

test('recitations and practice words play from their audio sources', async ({ page }) => {
  test.skip(!process.env.PLAYWRIGHT_LIVE_AUDIO, 'Requires access to the recitation and word CDNs');
  test.setTimeout(100_000);
  await page.goto('/surah/1');
  const reciter = page.getByRole('combobox', { name: 'কারি নির্বাচন' });
  const listen = page.getByRole('button', { name: 'সূরা শুনুন' });
  const audio = page.locator('audio[data-audio="recitation"]');
  const clip = page.locator('audio[data-audio="word"]');
  const player = page.getByRole('complementary', { name: 'তিলাওয়াত প্লেয়ার' });
  for (const [id, folder] of [['7', 'Alafasy'], ['1', 'Abdul_Basit_Mujawwad'], ['8', 'Yasser_Ad-Dussary']]) {
    await reciter.selectOption(id);
    await listen.click();
    await expect(audio).toHaveAttribute('src', `https://everyayah.com/data/${folder}_128kbps/001001.mp3`);
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.15);
    await player.getByRole('button', { name: 'বিরতি' }).click();
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  }
  await player.getByRole('combobox', { name: 'প্লেব্যাক গতি' }).selectOption('1.25');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.playbackRate)).toBe(1.25);
  await player.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeLessThan(0.15);
  await player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' }).click();
  await expect(player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' })).toHaveAttribute('aria-pressed', 'true');
  await player.getByRole('button', { name: 'পরের আয়াত' }).click();
  await expect(audio).toHaveAttribute('src', /Yasser_Ad-Dussary_128kbps\/001002\.mp3$/);
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.15);
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = el.duration - 0.2; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeLessThan(1.5);
  await expect(audio).toHaveAttribute('src', /001002\.mp3$/);
  await player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.readyState)).toBeGreaterThan(0);
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = el.duration - 0.2; });
  await expect(audio).toHaveAttribute('src', /Yasser_Ad-Dussary_128kbps\/001003\.mp3$/, { timeout: 15000 });
  await player.getByRole('button', { name: 'প্লেয়ার বন্ধ করুন' }).click();
  await expect(player).toHaveCount(0);

  await page.goto('/learn?word=1:1:1');
  await page.getByRole('button', { name: 'শব্দ শুনুন' }).click();
  await expect(clip).toHaveAttribute('src', 'https://audio.qurancdn.com/wbw/001_001_001.mp3');
  await expect.poll(() => clip.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.15);
});
