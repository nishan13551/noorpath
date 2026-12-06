import { defineConfig, devices, type Project } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3101';
const browsers: Project[] = [
  { name: 'Chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  { name: 'Edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
  { name: 'Firefox', use: { ...devices['Desktop Firefox'] } },
  { name: 'WebKit', use: { ...devices['Desktop Safari'] } },
  { name: 'Android Chrome', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  { name: 'iPhone WebKit', use: { ...devices['iPhone 13'] } },
];

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL || undefined },
  projects: process.env.PLAYWRIGHT_MATRIX ? browsers : undefined,
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: 'npm run dev -- --port 3101', url: baseURL, reuseExistingServer: !process.env.CI, timeout: 90000,
  },
});
