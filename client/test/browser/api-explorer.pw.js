import { expect, test } from '@playwright/test';

const server = 'http://127.0.0.1:18773';
const consoleUrl = testInfo =>
  testInfo.project.name === 'development' ? 'http://127.0.0.1:18771' : server;

test.beforeEach(async ({ page }, testInfo) => {
  if (testInfo.project.name === 'development') {
    await page.route('**/api/**', async route => {
      const url = new URL(route.request().url());
      const response = await route.fetch({ url: `${server}${url.pathname}${url.search}` });
      await route.fulfill({ response });
    });
    await page.route('**/api-explorer/', async route => {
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
    });
  }
  await page.route('**/api/administrators/whoami', route =>
    route.fulfill({ json: { authnStrategy: 'ip', role: 'SuperAdmin' } }),
  );
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
});

test('renders and resizes the embedded Swagger UI', async ({ page }, testInfo) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${consoleUrl(testInfo)}/api-explorer/`);

  const iframe = page.locator('#nb-api-explorer');
  const swagger = page.frameLocator('#nb-api-explorer');
  await expect(swagger.locator('.swagger-ui .info .title')).toContainText('NotifyBC');
  await expect(swagger.locator('.opblock').first()).toBeVisible();
  await expect(page.locator('.v-container')).toHaveCSS('padding', '0px');
  await expect(iframe).toHaveCSS('display', 'block');
  await expect.poll(() => iframe.evaluate(el => ({
    overflow: getComputedStyle(el.contentDocument.documentElement).overflowY,
    scrollbarWidth: el.clientWidth - el.contentDocument.documentElement.clientWidth,
  }))).toEqual({ overflow: 'hidden', scrollbarWidth: 0 });
  await expect(swagger.locator('script[src="/index.umd.js"]')).toHaveCount(0);
  await expect.poll(() => iframe.evaluate(el => el.getBoundingClientRect().height))
    .toBeGreaterThan(300);
  await expect.poll(() => iframe.evaluate(el =>
    el.contentDocument.querySelector('.swagger-ui').getBoundingClientRect().bottom - el.clientHeight,
  )).toBeLessThanOrEqual(1);

  const collapsedHeight = await iframe.evaluate(el => el.clientHeight);
  await swagger.locator('.opblock-summary').first().click();
  await expect.poll(() => iframe.evaluate(el => el.clientHeight))
    .toBeGreaterThan(collapsedHeight + 30);
  const expandedHeight = await iframe.evaluate(el => el.clientHeight);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await iframe.evaluate(el => el.contentDocument.documentElement.scrollTop)).toBe(0);
  await swagger.locator('.opblock-summary').first().click();
  await expect.poll(() => iframe.evaluate(el => el.clientHeight))
    .toBeLessThan(expandedHeight - 30);

  await swagger.locator('.btn.authorize').first().click();
  const dialog = swagger.locator('.dialog-ux .modal-ux');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('top', '10px');
  await swagger.locator('.dialog-ux .close-modal').click();

  await page.setViewportSize({ width: 650, height: 768 });
  await expect.poll(() => iframe.evaluate(el =>
    el.contentDocument.querySelector('.swagger-ui').getBoundingClientRect().bottom - el.clientHeight,
  )).toBeLessThanOrEqual(1);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'API Explorer' }).click();
  await expect(page.frameLocator('#nb-api-explorer').locator('.opblock').first()).toBeVisible();
  expect(errors).toEqual([]);
});

for (const initialTheme of ['light', 'dark']) {
  test(`synchronizes Swagger with the console's ${initialTheme} theme`, async ({ page }, testInfo) => {
    await page.emulateMedia({ colorScheme: initialTheme === 'light' ? 'dark' : 'light' });
    await page.addInitScript(theme => {
      if (window === window.top && !localStorage.getItem('notifyBcWebConsoleTheme')) {
        localStorage.setItem('notifyBcWebConsoleTheme', theme);
      }
    }, initialTheme);
    await page.goto(`${consoleUrl(testInfo)}/api-explorer/`);

    const swagger = page.frameLocator('#nb-api-explorer');
    const themeButton = swagger.locator('.dark-mode-toggle button');
    const expectTheme = async dark => {
      await expect(themeButton).toHaveAttribute('aria-pressed', String(dark));
      if (dark) {
        await expect(swagger.locator('html')).toHaveClass(/dark-mode/);
        await expect(swagger.locator('.swagger-ui.swagger-container')).toHaveCSS('background-color', 'rgb(28, 32, 34)');
      } else {
        await expect(swagger.locator('html')).not.toHaveClass(/dark-mode/);
        await expect(swagger.locator('.swagger-ui.swagger-container')).not.toHaveCSS('background-color', 'rgb(28, 32, 34)');
      }
    };

    await expectTheme(initialTheme === 'dark');
    await page.locator('.v-app-bar .v-switch').click();
    const changedDark = initialTheme === 'light';
    await expectTheme(changedDark);
    await Promise.all([
      page.waitForEvent('framenavigated', frame => frame.url().endsWith('/api/explorer')),
      page.locator('#nb-api-explorer').evaluate(el => el.contentWindow.location.reload()),
    ]);
    await expectTheme(changedDark);
    await page.reload();
    await expectTheme(changedDark);
    await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'API Explorer' }).click();
    await expectTheme(changedDark);

    await themeButton.click();
    await expectTheme(!changedDark);
    await page.locator('.v-app-bar .v-switch').click();
    await expectTheme(!changedDark);
    await page.locator('.v-app-bar .v-switch').click();
    await expectTheme(changedDark);
  });
}

test('uses the latest console theme when Swagger loads slowly', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'light' });
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let requested;
  const requestStarted = new Promise(resolve => { requested = resolve; });
  await page.route('**/api/explorer', async route => {
    requested();
    await pending;
    await route.fallback();
  });
  try {
    await page.goto(`${consoleUrl(testInfo)}/api-explorer/`, { waitUntil: 'domcontentloaded' });
    await requestStarted;
    await page.locator('.v-app-bar .v-switch').click();
  } finally {
    release();
  }
  const swagger = page.frameLocator('#nb-api-explorer');
  await expect(swagger.locator('.dark-mode-toggle button')).toHaveAttribute('aria-pressed', 'true');
  await expect(swagger.locator('html')).toHaveClass(/dark-mode/);
});

test('offers a direct link if the iframe cannot be resized', async ({ page }, testInfo) => {
  await page.goto(`${consoleUrl(testInfo)}/api-explorer/`);
  await expect(page.frameLocator('#nb-api-explorer').locator('.opblock').first()).toBeVisible();
  await page.locator('#nb-api-explorer').evaluate(el => {
    el.src = 'data:text/html,<p>Unavailable</p>';
  });
  await expect(page.getByRole('alert')).toContainText('could not be displayed or resized');
  await expect(page.getByRole('link', { name: 'Open the API explorer directly.' }))
    .toHaveAttribute('href', '/api/explorer');
});

test('offers a direct link when Swagger is unavailable', async ({ page }, testInfo) => {
  await page.route('**/api/explorer', route =>
    route.fulfill({ status: 404, contentType: 'text/html', body: 'Swagger unavailable' }),
  );
  await page.goto(`${consoleUrl(testInfo)}/api-explorer/`);
  await expect(page.getByRole('alert')).toContainText('could not be displayed or resized');
  await expect(page.getByRole('link', { name: 'Open the API explorer directly.' }))
    .toHaveAttribute('href', '/api/explorer');
});
