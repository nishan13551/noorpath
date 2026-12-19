import { expect } from '@playwright/test';
import { test, useSilentRecitations } from './silent-audio';

test('the home player searches all surahs, plays on demand, and supports transport and volume', async ({ page, silentUrl }) => {
  await useSilentRecitations(page, silentUrl);

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'কুরআন শুনুন' })).toBeVisible();
  const audio = page.locator('audio[data-audio="recitation"]');
  await expect(audio).not.toHaveAttribute('src', /.+/);
  const settings = page.getByRole('button', { name: 'সেটিংস' });
  if (await settings.isVisible()) {
    await settings.click();
    await page.getByRole('button', { name: 'English', exact: true }).click();
    await page.keyboard.press('Escape');
  } else {
    await page.getByRole('button', { name: 'EN', exact: true }).click();
  }
  const region = page.getByRole('region', { name: 'Listen to the Quran' });
  await expect(region.getByRole('button', { name: 'Previous surah' })).toBeDisabled();
  await region.getByRole('button', { name: 'Play surah' }).click();
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/1\.mp3$/);
  const timeline = region.getByRole('slider', { name: 'Surah playback position' });
  await expect(timeline).toHaveAttribute('max', '40');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(0);
  const captions = page.getByRole('region', { name: 'Follow the recitation' });
  // The first caption request can be slow while the development server compiles.
  await expect(captions.locator('header')).toContainText('Al-Fatihah · Ayah 1', { timeout: 20000 });
  await expect(captions.locator('[lang="ar"]')).toContainText('بِسْمِ');
  await expect(captions.locator('[lang="bn"]')).toContainText('নামে');
  // Ayah 2 starts at 6.09 s; seek past it rather than rely on playback speed under load.
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 6.3; });
  await expect(captions.locator('header')).toContainText('Al-Fatihah · Ayah 2');
  await region.getByRole('button', { name: 'Pause' }).click();
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeVisible();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 1; });
  await expect(captions.locator('header')).toContainText('Al-Fatihah · Ayah 1');
  await timeline.press('End');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime)).toBeGreaterThan(38);

  const volume = region.getByRole('slider', { name: 'Volume', exact: true });
  await volume.press('ArrowLeft');
  await expect(volume).toHaveValue('0.95');
  await region.getByRole('button', { name: 'Mute', exact: true }).click();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.muted)).toBe(true);
  await region.getByRole('button', { name: 'Unmute' }).click();
  await expect(volume).toHaveValue('0.95');
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.muted)).toBe(false);

  await region.getByRole('button', { name: 'Next surah' }).click();
  await expect(region.getByRole('heading', { name: 'Al-Baqarah' })).toBeVisible();
  await region.getByRole('button', { name: 'Previous surah' }).click();
  await expect(region.getByRole('heading', { name: 'Al-Fatihah' })).toBeVisible();

  await region.getByRole('button', { name: 'Play surah' }).click();
  await expect(timeline).toHaveAttribute('max', '40');
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.5; });
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/2\.mp3$/);
  await expect(region.getByRole('heading', { name: 'Al-Baqarah' })).toBeVisible();
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime > 0 && el.currentTime < 39)).toBe(true);

  await region.locator('.home-deck').getByRole('button', { name: 'Find a surah' }).click();
  const picker = page.getByRole('dialog', { name: 'Find a surah' });
  await expect(picker.getByRole('listitem')).toHaveCount(114);
  const search = picker.getByRole('searchbox');
  const searchTop = (await search.boundingBox())?.y;
  const list = picker.getByRole('list', { name: 'Surah list' });
  await list.getByRole('listitem').last().scrollIntoViewIfNeeded();
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect((await search.boundingBox())?.y).toBe(searchTop);
  await search.fill('১১৪');
  await picker.getByRole('button', { name: /An-Nas/ }).click();
  await expect(picker).not.toBeVisible();
  await expect(audio).toHaveAttribute('data-test-recording', /mishari_al_afasy\/murattal\/114\.mp3$/);
  await expect(region.getByRole('button', { name: 'Next surah' })).toBeDisabled();
  await region.getByRole('button', { name: /Change reciter/ }).click();
  const reciters = page.getByRole('dialog', { name: 'Choose a reciter' });
  await reciters.getByRole('button', { name: 'Yasser Al-Dossary' }).click();
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
  await expect(region.getByRole('button', { name: 'Pause' })).toBeVisible();
  await region.getByRole('button', { name: 'Pause' }).click();
  // Yasser pauses between 5.71 and 6.03; keep ayah 1 until ayah 2 begins.
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 5.9; });
  await expect(captions.locator('header')).toContainText('An-Nas · Ayah 1');
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 6.1; });
  await expect(captions.locator('header')).toContainText('An-Nas · Ayah 2');

  // Spotify-style repeat: keep playing → repeat this surah → stop after this surah.
  const repeat = region.getByRole('button', { name: /^Repeat:/ });
  await expect(repeat).toHaveAccessibleName('Repeat: Keep playing');
  await repeat.click();
  await expect(repeat).toHaveAccessibleName('Repeat: Repeat this surah');
  await region.getByRole('button', { name: 'Play surah' }).click();
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.5; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.currentTime > 0 && el.currentTime < 39)).toBe(true);
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
  await expect(region.getByRole('button', { name: 'Pause' })).toBeVisible();
  await repeat.click();
  await expect(repeat).toHaveAccessibleName('Repeat: Stop after this surah');
  await audio.evaluate((el: HTMLAudioElement) => { el.currentTime = 39.5; });
  await expect.poll(() => audio.evaluate((el: HTMLAudioElement) => el.ended)).toBe(true);
  await expect(region.getByRole('button', { name: 'Play surah' })).toBeVisible();
  await expect(captions.locator('header')).toContainText('An-Nas · Ayah 6');
  await region.getByRole('link', { name: 'Read surah' }).click();
  await expect(page).toHaveURL(/\/surah\/114$/);
  await expect(page.getByRole('complementary', { name: 'Recitation player' })).toBeVisible();
  await expect(audio).toHaveAttribute('data-test-recording', /yasser_ad-dussary\/+114\.mp3$/);
});

test('the primary player fits narrow phones in Bangla and English', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const play = page.getByRole('button', { name: 'সূরা শুনুন' });
  await expect(play).toBeInViewport();
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await fits()).toBe(true);
  const settings = page.getByRole('button', { name: /^(সেটিংস|Settings)$/ });
  const panel = page.locator('#mobile-settings');
  await expect(page.getByRole('button', { name: 'বাংলা', exact: true })).toBeHidden();
  await expect(page.getByRole('button', { name: 'ডার্ক মোড' })).toBeHidden();
  await settings.click();
  await expect(panel.getByRole('button', { name: 'বাংলা', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await panel.getByRole('button', { name: 'English', exact: true }).click();
  await panel.getByRole('button', { name: 'Dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Play surah' })).toBeInViewport();
  await page.getByRole('button', { name: 'Find a surah' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await fits()).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Find a surah' })).toBeFocused();
});

test('surah search finds ayah pronunciations after name matches', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'সূরা খুঁজুন', exact: true }).click();
  const picker = page.getByRole('dialog');
  const search = picker.getByRole('searchbox');
  await search.fill('mulk');
  const results = picker.getByRole('listitem');
  await expect(results.first()).toContainText('আল-মুলক');
  await expect.poll(() => results.count()).toBeGreaterThan(1);
  await search.fill('Qul huwallahu ahad');
  await expect(results.first()).toContainText('আল-ইখলাস');
  await search.fill('১১৪');
  await expect(results).toHaveCount(1);
  await expect(results.first()).toContainText('আন-নাস');

  await picker.getByRole('button', { name: 'বন্ধ করুন', exact: true }).click();
  await page.getByRole('link', { name: 'বাংলা অর্থ', exact: true }).click();
  await page.getByRole('searchbox').fill('fa bi ayyi alaa i rabbikuma tukaththibaan');
  await expect(page.locator('.surah-card').first()).toHaveAttribute('href', '/meaning/55');
});
