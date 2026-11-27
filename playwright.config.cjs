// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const os = require("node:os");
const path = require("node:path");

const baseURL = (process.env.WW_BASE_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '');
const puerto = new URL(baseURL).port || '4000';

module.exports = defineConfig({
  testDir: './test',
  testMatch: ['**/*.spec.js'],
  timeout: 30000,
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    trace: 'on-first-retry'
  },
  webServer: {
    command: 'npm run dev',
    url: baseURL + '/api/v1/health',
    env: {
      ...process.env,
      NODE_ENV: "test",
      TLS_ENABLED: "false",
      USE_MEMORY: "true",
      DEMO_AUTH: "true",
      PORT: puerto,
      DATA_DIR: path.join(os.tmpdir(), "ww-playwright-" + Date.now())
    },
    reuseExistingServer: !process.env.CI,
    timeout: 60000
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ]
});
