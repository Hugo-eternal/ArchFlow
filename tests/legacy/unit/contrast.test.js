// module: designs:power — v2-fix B13: text on the power metrics band meets 4.5:1 contrast
// (V2.10.1: the unit text was #6f84a0 on #f0f5fc ≈ 3.5:1).
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('power metrics contrast', () => {
  it('metric keys and units are at least 4.5:1 against their background', async () => {
    const app = await openApp();
    try {
      await app.createProject('power');
      const ratios = await app.eval(() => {
        const lum = c => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const bgOf = el => { while (el) { const b = getComputedStyle(el).backgroundColor; if (b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)) return b; el = el.parentElement; } return 'rgb(255, 255, 255)'; };
        return [...document.querySelectorAll('.metric-unit,.metric-key')].map(el => { const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); });
      });
      expect(ratios.length).toBeGreaterThan(0);
      expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
    } finally { await app.close(); }
  });
});
