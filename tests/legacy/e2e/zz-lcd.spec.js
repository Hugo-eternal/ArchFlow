import { test } from '@playwright/test';
import { openIndex, engine, createProject } from './helpers.js';
const OUT = '/tmp/claude-0/-home-user-ArchFlow/6f3b9d48-941e-5040-89bd-7072a3b32ce9/scratchpad/';
test('lcd', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { app, errors } = await openIndex(page);
  await createProject(page, app);
  await app.getByRole('button', { name: /知道了/ }).click().catch(() => {});
  const f = engine(page);
  for (const [name, patch] of [['100', { scale: 1 }], ['200', { scale: 2 }], ['hide', { scale: 2, cnHide: true }]]) {
    const r = await f.evaluate(async ([patch]) => {
      const vr = document.getElementById('view').getBoundingClientRect();
      if (!model.nodes.some(n => n.afLcd)) { window.afLib.insert('blk_lcd', { x: vr.left + 300, y: vr.top + 200 }); const n = model.nodes.find(n => n.afLcd); n.afLcd.bl = { ...n.afLcd.bl, type: 'direct' }; }
      const n = model.nodes.find(n => n.afLcd); n.afLcd = { ...n.afLcd, ...patch, bl: { ...n.afLcd.bl, cnHide: !!patch.cnHide } }; window.afLcd.layout(n); select(null); render(); commit(); fit(); await new Promise(r => setTimeout(r, 400));
      const el = document.getElementById(n.id); const sz = {}; for (const t of el.querySelectorAll('text')) { const c = (t.getAttribute('class') || '-').split(' ')[0]; sz[c] = t.getAttribute('font-size'); }
      return { w: n.w, h: n.h, ports: n.ports.length, sz };
    }, [patch]);
    console.log('R', name, JSON.stringify(r));
    await page.screenshot({ path: OUT + 'lm13-' + name + '.png' });
  }
  console.log('ERR', errors.length);
});
