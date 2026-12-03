import { test, expect } from './fixtures';

test.describe('URL Hash Params', () => {
  test('loads without hash params and renders the map', async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
    await expect(page.locator('arcgis-scene, arcgis-map')).toBeVisible({ timeout: 30000 });
  });

  test('accepts hash params in URL without crashing', async ({ page }) => {
    await page.goto('/#mapCenter=-75.494,40.613,13');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
    await expect(page.locator('calcite-shell')).toBeVisible();
  });
});
