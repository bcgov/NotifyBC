import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('notifyBcWebConsoleTheme', 'light');
  });
  await page.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (
      url.hostname === 'fonts.googleapis.com' ||
      url.hostname === 'fonts.gstatic.com'
    ) {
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
        if (!pattern.test(html))
          throw new Error(`Missing ${name} in console HTML`);
        html = html.replace(pattern, `var ${name} = '${value}';`);
      }
      await route.fulfill({ response, body: html });
    } else if (url.pathname === '/api/administrators/whoami') {
      await route.fulfill({
        json: { authnStrategy: 'ip', role: 'SuperAdmin' },
      });
    } else if (url.pathname === '/api/bounces') {
      await route.fulfill({ json: [] });
    } else if (url.pathname === '/api/bounces/count') {
      await route.fulfill({ json: { count: 0 } });
    } else if (url.pathname === '/api/notifications') {
      await route.fulfill({ json: request.method() === 'POST' ? {} : [] });
    } else if (url.pathname === '/api/notifications/count') {
      await route.fulfill({ json: { count: 0 } });
    } else if (url.pathname === '/api/subscriptions/services') {
      await route.fulfill({ json: [] });
    } else if (url.pathname.startsWith('/api/')) {
      throw new Error(`Unexpected API request: ${url.pathname}`);
    } else {
      await route.continue();
    }
  });
});

test('creates an email notification without overlapping message schema errors', async ({
  page,
}) => {
  await page.goto('/notifications');
  await page.locator('.v-expansion-panel-title').click();

  const editor = page.locator('#nb-item-editor');
  await editor.locator('[name="root[serviceName]"]').fill('test-service');
  await editor
    .locator('[name="root[userChannelId]"]')
    .fill('recipient@example.test');
  await editor
    .locator('[name="root[message][from]"]')
    .fill('sender@example.test');
  await editor.locator('[name="root[message][subject]"]').fill('Test subject');
  await editor
    .locator('[name="root[message][textBody]"]')
    .fill('Plain text message');
  await editor.locator('.jodit-wysiwyg').fill('HTML message');
  await expect(editor).not.toContainText(
    'Value must validate against exactly one',
  );

  const request = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/notifications' &&
      request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const payload = (await request).postDataJSON();
  expect(payload.channel).toBe('email');
  expect(payload.userChannelId).toBe('recipient@example.test');
  expect(payload.skipSubscriptionConfirmationCheck).toBe(false);
  expect(payload.message).toMatchObject({
    from: 'sender@example.test',
    subject: 'Test subject',
    textBody: 'Plain text message',
    htmlBody: expect.stringContaining('HTML message'),
  });
});

test('preserves the email message after a failed save', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/notifications', async (route) => {
    if (route.request().method() === 'POST') {
      attempts++;
      if (attempts === 1) {
        await route.fulfill({
          status: 400,
          json: { statusCode: 400, message: 'Invalid notification' },
        });
      } else {
        await route.fulfill({ json: {} });
      }
    } else {
      await route.fallback();
    }
  });
  await page.goto('/notifications');
  await page.locator('.v-expansion-panel-title').click();
  const editor = page.locator('#nb-item-editor');
  await editor.locator('[name="root[serviceName]"]').fill('test-service');
  await editor
    .locator('[name="root[message][from]"]')
    .fill('sender@example.test');
  await editor.locator('[name="root[message][subject]"]').fill('Test subject');
  await editor.locator('.jodit-wysiwyg').fill('Retry message');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText(/Invalid notification/)).toBeVisible();
  await expect(editor.locator('[name="root[message][from]"]')).toHaveValue(
    'sender@example.test',
  );
  await expect(editor.locator('[name="root[message][subject]"]')).toHaveValue(
    'Test subject',
  );
  await expect(editor.locator('.jodit-wysiwyg')).toContainText('Retry message');
  const retry = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/notifications' &&
      request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await retry).postDataJSON().message).toMatchObject({
    from: 'sender@example.test',
    subject: 'Test subject',
    htmlBody: expect.stringContaining('Retry message'),
  });
});

test('preserves sms and free-form in-app message editors', async ({ page }) => {
  await page.goto('/notifications');
  await page.locator('.v-expansion-panel-title').click();

  const editor = page.locator('#nb-item-editor');
  const messageSwitcher = editor.locator('[id="root[message]switcher"]');
  await messageSwitcher.selectOption({ label: 'sms' });
  await editor
    .locator('[name="root[message][textBody]"]:visible')
    .fill('SMS message');
  await expect(editor).not.toContainText(
    'Value must validate against exactly one',
  );

  await editor.locator('[name="root[channel]"]').selectOption('in-app');
  await messageSwitcher.selectOption({ label: 'in-app' });
  await editor.locator('.json-editor-btntype-editjson:visible').last().click();
  await editor
    .locator('.je-edit-json--textarea:visible')
    .fill('{"subject":"In-app","custom":42}');
  await editor.locator('.json-editor-btntype-save:visible').click();
  await expect(editor).not.toContainText(
    'Value must validate against exactly one',
  );

  const request = page.waitForRequest(
    (request) =>
      new URL(request.url()).pathname === '/api/notifications' &&
      request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({
    channel: 'in-app',
    message: { subject: 'In-app', custom: 42 },
  });
});

test('preserves console layout and component spacing', async ({ page }) => {
  await page.goto('/home');

  await expect(page.locator('html')).toHaveCSS('overflow-y', 'scroll');
  await expect(page.locator('.v-container')).toHaveCSS('padding', '16px');
  await expect(page.locator('.v-list-item').first()).toHaveCSS(
    'padding',
    '4px 16px',
  );
  await expect(page.locator('.v-list-item-title').first()).toHaveCSS(
    'font-size',
    '16px',
  );
  await expect(page.locator('.v-footer')).toHaveCSS('padding', '8px 16px');
  await expect(page.locator('.v-app-bar')).toHaveCSS('height', '64px');

  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Bounces' })
    .click();
  await expect(page.getByText('No data available')).toBeVisible();
  await expect(page.locator('.v-field__input').first()).toHaveCSS(
    'padding',
    '16px',
  );
  await expect(page.locator('.v-data-table th').first()).toHaveCSS(
    'padding',
    '0px 16px',
  );
  await expect(page.locator('.v-data-table th').first()).toHaveCSS(
    'height',
    '56px',
  );
  await expect(page.locator('.v-expansion-panel-title')).toHaveCSS(
    'padding',
    '16px 24px',
  );
});
