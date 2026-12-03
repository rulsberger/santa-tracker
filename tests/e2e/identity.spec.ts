import { test, expect } from './fixtures';

test.describe('Identity / Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
  });

  test('sign-in button is present when not authenticated', async ({ page }) => {
    // The Identity component renders a sign-in action when user is not signed in
    const navUser = page.locator('calcite-navigation-user, calcite-button').first();
    await expect(navUser).toBeVisible({ timeout: 30000 });
  });
});
