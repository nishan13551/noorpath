import { expect, test } from './classic';

const routes = [
  ['/', '.pulse-hero'],
  ['/quran', '.surah-card'],
  ['/surah/1', '.ayah'],
  ['/surah/114', '.ayah'],
  ['/surah/2', '.ayah'],
  ['/learn', '.practice-reading'],
  ['/hifz', '.hifz-card'],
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
  for (const [id, source] of [
    ['7', /\/mishari_al_afasy\/murattal\/1\.mp3$/],
    ['1', /\/abdul_baset\/mujawwad\/1\.mp3$/],
    ['8', /\/yasser_ad-dussary\/+001\.mp3$/],
  ] as const) {
    await reciter.selectOption(id);
    await listen.click();
    await expect(audio).toHaveAttribute('src', source);
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.4);
    await player.getByRole('button', { name: 'বিরতি' }).click();
    await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  }
  await player.getByRole('combobox', { name: 'প্লেব্যাক গতি' }).selectOption('1.25');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.playbackRate)).toBe(1.25);
  await player.getByRole('slider').focus();
  await page.keyboard.press('Home');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeCloseTo(0, 1);
  await player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' }).click();
  await expect(player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' })).toHaveAttribute('aria-pressed', 'true');
  await player.getByRole('button', { name: 'পরের আয়াত' }).click();
  await expect(player.locator('.player-title')).toContainText('১:২');
  await expect(page.locator('#a2 .ayah-text [data-spoken="true"]')).toBeVisible();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 8.85; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeLessThan(4.5);
  await expect(player.locator('.player-title')).toContainText('১:২');
  await player.getByRole('button', { name: 'আয়াত পুনরাবৃত্তি' }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.readyState)).toBeGreaterThan(0);
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 8.85; });
  await expect(player.locator('.player-title')).toContainText('১:৩');
  await player.getByRole('button', { name: 'প্লেয়ার বন্ধ করুন' }).click();
  await expect(player).toHaveCount(0);

  await page.goto('/learn?word=1:1:1');
  await page.getByRole('button', { name: 'শব্দ শুনুন' }).click();
  await expect(clip).toHaveAttribute('src', 'https://audio.qurancdn.com/wbw/001_001_001.mp3');
  await expect.poll(() => clip.evaluate((el: HTMLAudioElement) => el.currentTime), { timeout: 15000 }).toBeGreaterThan(0.15);
});

test('Yasser’s Kawthar highlight follows words, seek, and pause', async ({ page }) => {
  test.skip(!process.env.PLAYWRIGHT_LIVE_AUDIO, 'Requires access to the recitation CDN');
  await page.goto('/surah/108');
  await page.getByRole('combobox', { name: 'কারি নির্বাচন' }).selectOption('8');
  const verse = page.locator('#a2');
  await expect(verse).toBeVisible();
  // Capture transitions as they happen: the first two words are both under one second.
  const spoken = await page.evaluateHandle(() => {
    const positions: number[] = [];
    new MutationObserver(() => {
      const index = [...document.querySelectorAll('#a2 .ayah-text button')].findIndex((word) => word.hasAttribute('data-spoken'));
      if (index >= 0 && index + 1 !== positions.at(-1)) positions.push(index + 1);
    }).observe(document.querySelector('main')!, { attributes: true, subtree: true, attributeFilter: ['data-spoken'] });
    return positions;
  });
  await verse.getByRole('button', { name: 'আয়াত ২ শুনুন' }).click();
  const audio = page.locator('audio[data-audio="recitation"]');
  await expect(audio).toHaveAttribute('src', /\/yasser_ad-dussary\/+108\.mp3$/);
  const words = verse.locator('.ayah-text button');
  await expect.poll(() => spoken.evaluate((positions) => positions.slice(0, 2)), { timeout: 15000 }).toEqual([1, 2]);
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 6.98; });
  await expect(words.nth(2)).toHaveAttribute('data-spoken', 'true');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  await expect(page.locator('[data-spoken="true"]')).toHaveCount(0);
  await expect(page.locator('.player-title')).toContainText('১০৮:২');
});

test('a surah outside the six study chapters can be played', async ({ page }) => {
  test.skip(!process.env.PLAYWRIGHT_LIVE_AUDIO, 'Requires access to the recitation CDN');
  await page.goto('/surah/67');
  await page.getByRole('combobox', { name: 'কারি নির্বাচন' }).selectOption('8');
  await expect(page.locator('.ayah')).toHaveCount(30);
  await page.getByRole('button', { name: 'সূরা শুনুন' }).click();
  const audio = page.locator('audio[data-audio="recitation"]');
  await expect(audio).toHaveAttribute('src', /(?:yasser_ad-dussary\/+067|Yasser_Ad-Dussary_128kbps\/067001)\.mp3$/);
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0.2);
});

test('language switch persists and the pause form stays distinct from the connected form', async ({ page }) => {
  await page.goto('/learn?word=1:2:4');
  await expect(page.locator('.practice-pron strong')).toHaveText('আল-আলামীন');
  await expect(page.locator('.practice-connected bdi')).toHaveText('আল-আলামীনা');
  const settings = page.getByRole('button', { name: /^(সেটিংস|Settings)$/ });
  if (await settings.isVisible()) {
    await settings.click();
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.keyboard.press('Escape');
  } else {
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: 'Word practice' })).toBeVisible();
  await expect(page.getByText('At an ayah-end pause')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hear the full verse' })).toBeEnabled();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.setViewportSize({ width: 768, height: 900 });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await page.locator('.pulse-quick').getByRole('link', { name: /Surahs/ }).click();
  await page.getByRole('searchbox', { name: 'Find a surah' }).fill('108');
  await expect(page.locator('.surah-card')).toHaveCount(1);
  await page.locator('.surah-card').click();
  await expect(page.getByRole('combobox', { name: 'Reciter' })).toBeVisible();
  await settings.click();
  await page.getByRole('button', { name: 'বাংলা', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('combobox', { name: 'কারি নির্বাচন' })).toBeVisible();
});
