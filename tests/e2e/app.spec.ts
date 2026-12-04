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

  test('Live toggle is disabled by default and enabled by ?demo=live', async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-switch').waitFor({ timeout: 60000 });
    await expect(page.locator('calcite-switch')).toHaveAttribute('disabled', '');
    await expect(page.getByText('Available on the night')).toBeVisible();
    await expect(page.getByText('Wednesday, Dec 16')).toBeVisible();
    await expect(page.getByRole('button', { name: 'North End' })).toBeVisible();
    await expect(page.getByText('Find my street')).toHaveCount(0);

    await page.goto('/?demo=live');
    await page.locator('calcite-switch').waitFor({ timeout: 60000 });
    await expect(page.locator('calcite-switch')).not.toHaveAttribute('disabled', '');
    await page.locator('calcite-switch').click();
    await expect(page.getByText('Find my street')).toBeVisible();
  });

  test('switches 2D to 3D and back without errors', async ({ page }) => {
    test.setTimeout(120000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await page.locator('arcgis-map').waitFor({ timeout: 60000 });
    for (const mode of ['3D', '2D']) {
      // Each view carries its own toggle; click the one in the view being left.
      const from = page.locator(mode === '3D' ? 'arcgis-map' : 'arcgis-scene');
      await from.getByRole('button', { name: mode, exact: true }).click();
      await expect(page.locator(mode === '3D' ? 'arcgis-scene' : 'arcgis-map')).toBeVisible({ timeout: 30000 });
      await page.waitForTimeout(3000);
    }
    // Both views stay mounted during the crossfade, each with its own toggle, so scope to the 2D map's.
    await expect(page.locator('arcgis-map').getByRole('button', { name: '2D', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(errors).toEqual([]);
  });
});
