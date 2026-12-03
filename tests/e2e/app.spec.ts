import { test, expect } from './fixtures';

test.describe('App', () => {
  test('loads and displays the application', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('calcite-shell')).toBeVisible({ timeout: 120000 });
  });

  test('page title is set', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/.+/);
  });

  test('renders the app header', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-testid=app-header]')).toBeVisible({ timeout: 30000 });
  });

  test('renders the info sheet', async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 60000 });
    await expect(page.locator('[data-testid=info-sheet]')).toBeVisible({ timeout: 30000 });
  });
});
