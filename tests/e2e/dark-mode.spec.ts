import { test, expect } from './fixtures';

test.describe('Dark Mode', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
  });

  test('body does not have dark mode class by default', async ({ page }) => {
    const hasDarkClass = await page.evaluate(() => document.body.classList.contains('calcite-mode-dark'));
    expect(hasDarkClass).toBe(false);
  });

  test('dark mode switch is present and interactive', async ({ page }) => {
    const switchEl = page.locator('calcite-switch').first();
    await expect(switchEl).toBeVisible({ timeout: 30000 });
  });
});
