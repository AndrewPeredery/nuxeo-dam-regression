const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  globalSetup: './fixtures/global-setup.js',
  testDir: './api',
  workers: 1,
  timeout: 30000,

  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],

  use: {
    baseURL: 'http://localhost:8080',
    httpCredentials: {
      username: process.env.NUXEO_USER,
      password: process.env.NUXEO_PASSWORD,
      origin: 'http://localhost:8080',
      send: 'always'
    }
  }
});