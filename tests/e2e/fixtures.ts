import { test as base, expect } from '@playwright/test';

/**
 * Extended test fixture that blocks ArcGIS OAuth redirects during E2E tests.
 * Without this, the ArcGIS SDK redirects the page to the OAuth authorize endpoint
 * when trying to load a protected map item (OAuthInfo configured with popup: false).
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.setItem('santa.helpSeen', '1'));
    await page.route('**/sharing/oauth2/authorize**', (route) => route.abort());
    await use(page);
  }
});

export { expect };
