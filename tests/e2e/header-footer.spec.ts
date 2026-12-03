import { test, expect } from './fixtures';

test.describe('Festive chrome', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
  });

  test('shows the title, header garland, and footer trees', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Fircrest Santa Tracker' })).toBeVisible({ timeout: 30000 });
    await expect(
      page.locator('[data-testid=app-header] svg[aria-hidden=true]:not(calcite-icon svg)').first()
    ).toBeVisible();
    await expect(page.locator('[data-testid=app-footer] svg').first()).toBeVisible();
    await expect(page.getByText('Estimated and unofficial')).toBeVisible();
  });
});
