import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './test/browser',
  testMatch: '**/*.pw.js',
  use: {
    viewport: { width: 1024, height: 768 },
    browserName: 'chromium',
  },
  projects: [
    { name: 'development', use: { baseURL: 'http://127.0.0.1:18771' } },
    { name: 'production', use: { baseURL: 'http://127.0.0.1:18772' } },
  ],
  webServer: [
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 18771 --strictPort',
      url: 'http://127.0.0.1:18771',
      reuseExistingServer: false,
      env: { BROWSER: 'none' },
    },
    {
      command: 'npm run preview -- --host 127.0.0.1 --port 18772 --strictPort',
      url: 'http://127.0.0.1:18772',
      reuseExistingServer: false,
    },
    {
      command: 'node test/browser/swagger-server.mjs',
      url: 'http://127.0.0.1:18773/api/explorer',
      reuseExistingServer: false,
    },
  ],
});
