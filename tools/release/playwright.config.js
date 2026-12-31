const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: __dirname,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4195',
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'python3 -m http.server 4195 --bind 127.0.0.1 --directory ../../dist',
    url: 'http://127.0.0.1:4195',
    reuseExistingServer: !process.env.CI,
  },
});
