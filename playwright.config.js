const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  testMatch: ['interfaz.spec.js', 'rimarium.spec.js'],
  use: {
    baseURL: 'http://127.0.0.1:18767',
    browserName: 'chromium',
    channel: 'chrome',
    viewport: { width: 900, height: 800 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'python3 -m http.server 18767 --bind 127.0.0.1',
    url: 'http://127.0.0.1:18767/',
    reuseExistingServer: false,
    timeout: 10000,
  },
});
