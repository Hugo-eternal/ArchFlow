// Screenshots for README and docs/v2-screens (not part of v2:check). Run:
//   npx playwright test -c tools/screens.config.js --trace off
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: 'screens.spec.js',
  timeout: 120000,
  workers: 1,
  reporter: 'line',
  use: { trace: 'off' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' } }],
});
