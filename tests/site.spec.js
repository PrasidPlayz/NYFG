const { test, expect } = require('@playwright/test');

test('the complete New Year story loads with its main sections', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(/Happy New Year/i);
  for (const id of ['home', 'progressBar', 'beginBtn', 'replayBtn', 'musicToggle']) {
    await expect(page.locator('#' + id)).toHaveCount(1);
  }
  for (const section of ['.intro', '.memories', '.letter', '.wishes', '.promise', '.finale']) {
    await expect(page.locator(section)).toHaveCount(1);
  }
});

test('begin and replay controls navigate to the correct sections', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('#beginBtn').click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.locator('#replayBtn').click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(10);
});

test('music control exposes a working on/off state', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const music = page.locator('#musicToggle');
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  await music.click();
  await expect(music).toHaveAttribute('aria-pressed', 'true');
  await expect(music).toContainText('Music on');
  await music.click();
  await expect(music).toHaveAttribute('aria-pressed', 'false');
  await expect(music).toContainText('Tap for music');
});

test('mobile layout has no horizontal page overflow', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test('reduced-motion preference is respected', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.hero h1')).toBeVisible();
  const behavior = await page.locator('html').evaluate(el => getComputedStyle(el).scrollBehavior);
  expect(behavior).toBe('auto');
});
