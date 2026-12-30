import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 9000 },
  use: {
    baseURL: process.env.SHOP_URL || 'http://127.0.0.1:13000',
    viewport: { width: 1440, height: 980 },
    screenshot: 'only-on-failure',
  },
})
