import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('notifyBcWebConsoleTheme', 'light');
  });
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
      await route.abort();
    } else if (request.resourceType() === 'document') {
      const response = await route.fetch();
      let html = await response.text();
      for (const [name, value] of Object.entries({
        apiUrlPrefix: '/api',
        oidcAuthority: '',
        oidcClientId: '',
      })) {
        const pattern = new RegExp(`var ${name} = '[^']*';`);
        if (!pattern.test(html)) throw new Error(`Missing ${name} in console HTML`);
        html = html.replace(pattern, `var ${name} = '${value}';`);
      }
      await route.fulfill({ response, body: html });
    } else if (url.pathname === '/api/administrators/whoami') {
      await route.fulfill({ json: { authnStrategy: 'ip', role: 'SuperAdmin' } });
    } else if (url.pathname === '/api/bounces') {
      await route.fulfill({ json: [] });
    } else if (url.pathname === '/api/bounces/count') {
      await route.fulfill({ json: { count: 0 } });
    } else if (url.pathname.startsWith('/api/')) {
      throw new Error(`Unexpected API request: ${url.pathname}`);
    } else {
      await route.continue();
    }
  });
});

test('preserves console layout and component spacing', async ({ page }) => {
  await page.goto('/home');

  await expect(page.locator('html')).toHaveCSS('overflow-y', 'scroll');
  await expect(page.locator('.v-container')).toHaveCSS('padding', '16px');
  await expect(page.locator('.v-list-item').first()).toHaveCSS('padding', '4px 16px');
  await expect(page.locator('.v-list-item-title').first()).toHaveCSS('font-size', '16px');
  await expect(page.locator('.v-footer')).toHaveCSS('padding', '8px 16px');
  await expect(page.locator('.v-app-bar')).toHaveCSS('height', '64px');

  await page.getByRole('navigation').getByRole('link', { name: 'Bounces' }).click();
  await expect(page.getByText('No data available')).toBeVisible();
  await expect(page.locator('.v-field__input').first()).toHaveCSS('padding', '16px');
  await expect(page.locator('.v-data-table th').first()).toHaveCSS('padding', '0px 16px');
  await expect(page.locator('.v-data-table th').first()).toHaveCSS('height', '56px');
  await expect(page.locator('.v-expansion-panel-title')).toHaveCSS('padding', '16px 24px');
});
