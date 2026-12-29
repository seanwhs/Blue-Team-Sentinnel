import { defineConfig } from '@playwright/test';

// Port 4517: deliberately not the vite default (4173) — shared sandboxes may
// have stale preview servers from other projects squatting there.
export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  expect: { timeout: 10000 },
  retries: 1,
  use: {
    baseURL: 'http://localhost:4517',
    trace: 'retain-on-failure'
  },
  webServer: {
    command: 'npm run preview -- --port 4517 --strictPort',
    port: 4517,
    reuseExistingServer: false,
    timeout: 30000
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } }
  ]
});
