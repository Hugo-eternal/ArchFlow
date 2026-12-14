// module: designs:sequence — PQ29 (power-sequence audit 2026-12-14): wording of the power-sequence editor.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('PQ29 power-sequence wording', () => {
  for (const locale of ['zh-Hant', 'en']) {
    describe(locale, () => {
      let app, sq;
      beforeAll(async () => {
        app = await openApp({ locale, now: new Date('2026-12-14T10:00:00') });
        await app.createProject('sequence', { examples: true });
        for (let i = 0; i < 100 && !app.page.frame({ name: 'af2-seq-frame' }); i++) await app.page.waitForTimeout(100);   // the shell inserts the frame after the project
        sq = app.page.frame({ name: 'af2-seq-frame' });
        await sq.waitForFunction(() => !!window.afSeqApi && document.querySelector('.tbl-wrap th.c-after'));
      });
      afterAll(async () => { await app?.close(); });
      it('trigger header, bottom add button, singular rows', async () => {
        const en = locale === 'en';
        const r = await sq.evaluate(() => ({ th: document.querySelector('.tbl-wrap th.c-after').textContent, title: document.querySelector('.tbl-wrap th.c-after').title, buttons: [...document.querySelectorAll('button.btn.ghost-l')].map(b => b.textContent.trim()) }));
        expect(r.th).toBe(en ? 'Trigger' : '觸發來源');                        // was 在誰完成之後開始 / Starts after
        expect(r.title).toBe(en ? 'Starts after' : '在誰完成之後開始');
        expect(r.buttons).toContain(en ? 'Add control signal' : '新增控制訊號');
        if (en) {
          await sq.evaluate(() => window.afSeqApi.load(window.afSeqApi.designId(), { name: 'One', rails: [{ id: 'a', name: 'A', kind: 'rail', v: 3.3, color: '#2B5C8A', note: '', on: { after: null, edge: 'end', delay: 0, ramp: 1 }, off: { after: null, edge: 'end', delay: 0, ramp: 1 } }] }));
          await expect.poll(() => app.eval(() => document.querySelector('.af2-status, .af2-statusbar')?.textContent || ''), { timeout: 10000 }).toMatch(/· 1 row(?!s)/);
        }
        expect(app.errors).toEqual([]);
      });
    });
  }
});
