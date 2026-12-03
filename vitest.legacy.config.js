import { defineConfig } from 'vitest/config';
import os from 'node:os';

// V2.10.1 characterisation tests (stage 2): they drive legacy/app.<locale>.html and record the
// golden snapshots in tests/golden/<type>/__snapshots__ that the V3 tests compare against.
export default defineConfig({
  test: {
    include: ['tests/legacy/unit/**/*.test.{js,ts}', 'tests/legacy/golden/**/*.test.{js,ts}'],
    environment: 'node',
    testTimeout: 60000,
    // about a third of each file is fixed waits (openApp 0.5 s, createProject 0.6 s) with an idle CPU, so more
    // files than cores run at once: 4 cores → 6 workers (measured 155 s → 113 s, 256/256 passed)
    maxWorkers: Math.max(2, Math.min(6, Math.floor(os.cpus().length * 1.5))),
    minWorkers: 1,
  },
});
