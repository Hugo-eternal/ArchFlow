// module: shell — v2-fix D27: the English text tidy (spaces inside brackets / before punctuation) is now in
// both files but only runs on the English page, so the two sources have the same structure.
import { describe, it, expect } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('English text tidy', () => {
  for (const [locale, want] of [['en', '(Optional) Save, then close'], ['zh-Hant', '( Optional ) Save , then close']]) {
    it(`${locale}: ${locale === 'en' ? 'tidies' : 'leaves'} UI text`, async () => {
      const app = await openApp({ locale });
      try {
        const got = await app.eval(async () => { const p = document.createElement('p'); p.textContent = '( Optional ) Save , then close'; document.body.append(p); await new Promise(r => setTimeout(r, 50)); const t = p.textContent; p.remove(); return t; });
        expect(got).toBe(want);
        expect(app.errors).toEqual([]);
      } finally { await app.close(); }
    });
  }
});
