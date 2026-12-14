// module: designs:schedule — SQ36: a task name was cut at 100 characters in the properties panel and at 80 when renamed
// on the card, without a word (files keep up to 200). Both now take 100: the panel field has maxlength 100 and the card
// says when it cut the name.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('SQ36 task name length', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('schedule'); });
  afterAll(async () => { await app?.close(); });

  it('panel and card both keep 100 characters', async () => {
    const pg = app.page;
    await app.eval(() => { select({ type: 'node', id: model.nodes[1].id }); inspector(); }); await pg.waitForTimeout(300);
    const t = pg.locator('#inspector input[type=text]').first();
    expect(await t.getAttribute('maxlength')).toBe('100');
    await t.click(); await pg.keyboard.press('Control+A'); await pg.keyboard.insertText('名'.repeat(150)); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
    expect(await app.eval(() => model.nodes[1].title.length)).toBe(100);
    await app.eval(() => { select({ type: 'node', id: model.nodes[2].id }); document.activeElement?.blur(); }); await pg.waitForTimeout(200);
    await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
    await pg.keyboard.press('Control+A'); await pg.keyboard.insertText('卡'.repeat(150)); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
    expect(await app.eval(() => model.nodes[2].title.length)).toBe(100);
    expect(await app.eval(() => document.getElementById('notice').textContent)).toBe('任務名稱最多 100 字，已截斷。');
  });
});
