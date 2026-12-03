import { test, expect } from './fixtures';

test.describe('Tool Panel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.locator('calcite-shell').waitFor({ timeout: 120000 });
  });

  test('displays four action buttons', async ({ page }) => {
    // Use evaluate to query light DOM only (not shadow DOM) to get our 4 panel actions
    const count = await page.evaluate(() => document.querySelectorAll('#shell-panel-end calcite-action').length);
    expect(count).toBe(4);
  });

  test('Layers panel is visible by default', async ({ page }) => {
    const layersPanel = page.locator('calcite-panel#panel-layers');
    await expect(layersPanel).toBeVisible({ timeout: 30000 });
  });

  test('clicking Styles action shows styles panel', async ({ page }) => {
    // calcite-action text is a DOM property, not an HTML attribute; use evaluate to find and click
    await page.evaluate(() => {
      const actions = Array.from(document.querySelectorAll('#shell-panel-end calcite-action')) as any[];
      actions.find((a) => a.text === 'Styles')?.click();
    });
    await expect(page.locator('calcite-panel#panel-styles')).toBeVisible({ timeout: 10000 });
  });

  test('clicking Filter action shows filter panel', async ({ page }) => {
    await page.evaluate(() => {
      const actions = Array.from(document.querySelectorAll('#shell-panel-end calcite-action')) as any[];
      actions.find((a) => a.text === 'Filter')?.click();
    });
    await expect(page.locator('calcite-panel#panel-filter')).toBeVisible({ timeout: 10000 });
  });
});
