// V2.10.1 E2E (stage 2, index.html + the V2 shell). Run with: npm run test:legacy:e2e.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/legacy/e2e',
  timeout: 60000,
  // every test opens its own page in its own browser context, so tests of one file can run on different workers
  // (tools.spec.js alone was 49 s on one worker); measured 4 workers: 207 s → 170 s, 42/42 passed
  fullyParallel: true,
  reporter: 'list',
  // Speed (2026-12-14): the start screen's drifting icons (the shell's canvas, af2-start-fx) are drawn about 30 times a
  // second for as long as it shows, half a core per test before its project is made (it stops under reduced motion,
  // as every animation of the app does). Tests that check motion ask for it again: test.use({ reducedMotion: 'no-preference' }).
  use: { trace: 'off', viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1500, height: 950 }, reducedMotion: 'reduce' } }],
});
