import { test, expect } from './fixtures';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
  });

  test('displays the application title in the nav logo', async ({ page }) => {
    const logo = page.locator('calcite-navigation-logo');
    await expect(logo).toBeVisible({ timeout: 30000 });
    // React 19 sets custom element props as DOM properties, not HTML attributes
    const heading = await logo.evaluate((el: any) => el.heading ?? el.getAttribute('heading'));
    expect(heading).toBeTruthy();
  });

  test('renders the dark mode switch in navigation', async ({ page }) => {
    await expect(page.locator('calcite-switch')).toBeVisible({ timeout: 30000 });
  });
});
