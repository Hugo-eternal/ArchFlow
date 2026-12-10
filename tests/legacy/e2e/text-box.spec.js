// module: designs:function, designs:schedule — v2-fix TX1–TX7 (user report 2026-12-02): typing in text boxes
// and their settings work the same in the architecture diagram and the project schedule.
import { test, expect } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';

const DESIGNS = [['架構圖', '架構圖設計'], ['時程', '專案時程']];

async function open(page, type) {
  const { app, errors } = await openIndex(page);
  await createProject(page, app, { type });
  const f = engine(page);
  await f.evaluate(() => localStorage.setItem('archflow-v2-tips-seen', '1'));
  const tip = app.getByRole('button', { name: '知道了' });
  if (await tip.isVisible().catch(() => false)) await tip.click({ timeout: 2000 }).catch(() => {}); // the card can close by itself
  return { app, errors, f };
}
/** 新增文字 → click the canvas at (x, y) → type. */
async function place(page, app, x, y, text = '') {
  await app.getByRole('button', { name: '新增文字' }).click();
  await page.mouse.click(x, y);
  await page.waitForTimeout(200);
  if (text) await page.keyboard.type(text);
}
const texts = f => f.evaluate(() => (model.texts || []).map(t => t.text));
const editing = f => f.evaluate(() => document.activeElement?.closest?.('.free-text')?.dataset.textId || null);
async function boxCentre(app, i = 0) {
  const b = await app.locator('.free-text').nth(i).boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

for (const [label, type] of DESIGNS) {
  test(`${label}: double-click a text box to edit it (TX2)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    await place(page, app, 700, 300, 'abc');
    await page.keyboard.press('Escape');
    await page.mouse.click(1000, 750);
    const c = await boxCentre(app);
    await page.mouse.dblclick(c.x, c.y);
    await expect.poll(() => editing(f)).not.toBeNull();
    await page.keyboard.type('Z');
    await page.keyboard.press('Escape');
    await expect.poll(() => texts(f)).toEqual(['abcZ']);
    expect(await f.evaluate(() => selection?.type)).toBe('text');
    expect(errors).toEqual([]);
  });
}

for (const [label, type] of DESIGNS) {
  test(`${label}: pressing another text box or the empty canvas ends the editing (TX3)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    await place(page, app, 500, 250, 'first');
    await place(page, app, 500, 600, 'second');
    // press the first box while typing in the second: the second stops editing, the first is selected
    const c = await boxCentre(app, 0);
    await page.mouse.click(c.x, c.y);
    await expect.poll(() => editing(f)).toBeNull();
    const ids = await f.evaluate(() => model.texts.map(t => t.id));
    expect(await f.evaluate(() => selection)).toEqual({ type: 'text', id: ids[0] });
    await page.keyboard.type('xx');
    expect(await texts(f)).toEqual(['first', 'second']);
    // typing in a box, then pressing the empty canvas: editing ends and the text is kept
    await place(page, app, 900, 600, 'third');
    await page.mouse.click(1000, 300);
    await expect.poll(() => editing(f)).toBeNull();
    await page.keyboard.type('yy');
    expect(await texts(f)).toEqual(['first', 'second', 'third']);
    // the finished text is an undo step (committed when the editing ended)
    expect(await f.evaluate(() => JSON.parse(past.at(-1)).texts.map(t => t.text))).toEqual(['first', 'second', 'third']);
    expect(errors).toEqual([]);
  });
}

for (const [label, type] of DESIGNS) {
  test(`${label}: a text box left empty is removed (TX4)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    await place(page, app, 700, 300, 'keep');
    await page.keyboard.press('Escape');
    const steps = await f.evaluate(() => past.length);
    // placed and left with Esc: gone, and no undo step left behind
    await place(page, app, 500, 600);
    await page.keyboard.press('Escape');
    await expect.poll(() => texts(f)).toEqual(['keep']);
    expect(await f.evaluate(() => [past.length, selection])).toEqual([steps, null]);
    // placed, typed, erased, then the canvas pressed: gone
    await place(page, app, 500, 600, 'ab');
    await page.keyboard.press('Backspace'); await page.keyboard.press('Backspace');
    await page.mouse.click(1000, 750);
    await expect.poll(() => texts(f)).toEqual(['keep']);
    expect(await f.evaluate(() => past.length)).toBe(steps);
    // an existing box emptied on the canvas: removed as one undo step, Ctrl+Z brings it back
    const c = await boxCentre(app, 0);
    await page.mouse.dblclick(c.x, c.y);
    await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
    await page.keyboard.press('Escape');
    await expect.poll(() => texts(f)).toEqual([]);
    expect(await app.locator('.free-text').count()).toBe(0);
    await page.keyboard.press('Control+z');
    await expect.poll(() => texts(f)).toEqual(['keep']);
    expect(errors).toEqual([]);
  });
}

for (const [label, type] of DESIGNS) {
  test(`${label}: line breaks at the end are not kept (TX5)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    await place(page, app, 700, 300, 'line 1');
    await page.keyboard.press('Enter'); await page.keyboard.type('line 2');
    await page.keyboard.press('Enter'); // Enter to "finish" — a habit
    await page.keyboard.press('Escape');
    await expect.poll(() => texts(f)).toEqual(['line 1\nline 2']);
    const h1 = (await app.locator('.free-text').first().boundingBox()).height;
    // editing again and ending with two more breaks: still the same text, same height, the panel shows the same
    const c = await boxCentre(app, 0);
    await page.mouse.dblclick(c.x, c.y);
    await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
    await page.mouse.click(1000, 750);
    await expect.poll(() => texts(f)).toEqual(['line 1\nline 2']);
    expect((await app.locator('.free-text').first().boundingBox()).height).toBe(h1);
    await page.mouse.click(c.x, c.y);
    await expect(app.locator('#inspector textarea').first()).toHaveValue('line 1\nline 2');
    expect(errors).toEqual([]);
  });
}

for (const [label, type] of DESIGNS) {
  test(`${label}: the status bar follows the text tool (TX6)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    const notice = () => f.evaluate(() => document.getElementById('notice').textContent);
    await app.getByRole('button', { name: '新增文字' }).click();
    expect(await notice()).toBe('點擊畫布空白處輸入文字；Esc 取消。');
    await page.mouse.click(700, 300);
    await expect.poll(notice).toBe('已新增文字框：直接輸入，按 Esc 或點別處結束。');
    await expect(app.locator('.af2-status-notice')).toHaveText('已新增文字框：直接輸入，按 Esc 或點別處結束。'); // the shell's status bar shows it
    await page.keyboard.type('note');
    await page.keyboard.press('Escape');
    await expect.poll(notice).toBe('');
    // the tool turned on and cancelled with Esc
    await app.getByRole('button', { name: '新增文字' }).click();
    await page.keyboard.press('Escape');
    await expect.poll(notice).toBe('文字工具已關閉。');
    expect(await texts(f)).toEqual(['note']);
    expect(errors).toEqual([]);
  });
}

for (const [label, type] of DESIGNS) {
  test(`${label}: arrow keys move the selected text box (TX7)`, async ({ page }) => {
    const { app, errors, f } = await open(page, type);
    await place(page, app, 700, 300, 'move me');
    await page.keyboard.press('Escape');
    const pos = () => f.evaluate(() => { const t = model.texts[0], el = document.querySelector('.free-text'); return [t.x, t.y, parseFloat(el.style.left), parseFloat(el.style.top)]; });
    const [x, y] = await pos();
    const step = await f.evaluate(() => Number(model.afGrid?.size) || 10);
    await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
    expect(await pos()).toEqual([x + 2 * step, y + step, x + 2 * step, y + step]);
    await page.keyboard.press('Shift+ArrowUp');
    expect(await pos()).toEqual([x + 2 * step, y - 4 * step, x + 2 * step, y - 4 * step]);
    // each press is an undo step
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await pos()).slice(0, 2)).toEqual([x + 2 * step, y + step]);
    // while typing, arrows move the caret, not the box
    const c = await boxCentre(app, 0);
    await page.mouse.dblclick(c.x, c.y);
    const before = await pos();
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp');
    expect(await pos()).toEqual(before);
    await page.keyboard.press('Escape');
    // in the panel's text field too
    await app.locator('#inspector textarea').first().click();
    await page.keyboard.press('ArrowLeft');
    expect(await pos()).toEqual(before);
    expect(await texts(f)).toEqual(['move me']);
    expect(errors).toEqual([]);
  });
}
