// module: designs:function — v2-fix B: the architecture-design templates. One list for both views;
// a power template opens in the power view; the description follows the selected template (once).
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

// pick a template on the (hidden) engine start screen and create the project, as the shell does
const create = async index => {
  const choices = [...document.querySelectorAll('#startScreen .af-template-choice')];
  (index === 'starter' ? choices.find(b => b.classList.contains('af16-simple')) : choices.filter(b => !b.classList.contains('af16-simple'))[index]).click();
  createWorkspaceProject('function', 'T', true);
  await new Promise(r => setTimeout(r, 300));
  const b = model.nodes.map(n => ({ ...size(n), x: n.x, y: n.y }));
  const by = name => model.nodes.find(n => n.partNumber === name);
  const link = (a, z) => model.edges.filter(e => e.a.node === by(a)?.id && e.b.node === by(z)?.id).map(e => e.name);
  return {
    name: currentDesign().name, type: currentDesign().type, nodes: model.nodes.map(n => n.partNumber),
    links: { battery: [...link('車用電池', 'HV Buck'), ...link('車用電池', 'HV LDO')], ldo: link('HV LDO', 'MCU'), buck: [...link('HV Buck', 'Buck-Boost'), ...link('HV Buck', 'PMIC')], bb: link('Buck-Boost', 'LED 背光'), bias: link('PMIC', 'LCD 面板') },
    red: model.edges.filter(e => routes.get(e.id)?.valid === false).length,
    overlap: b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)),
    title: model.texts[0]?.text,
  };
};

describe('architecture templates (B)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the list: starter + 01 automotive power + 02 automotive display, the same for both views', async () => {
    const r = await app.eval(() => ({ names: [...document.querySelectorAll('#startScreen .af-template-choice strong')].map(s => s.textContent), templates: window.afTemplates.map(t => [t.name, t.view]) }));
    expect(r.names).toEqual(['入門方塊圖', '車用電源架構', '車用顯示控制系統']);
    expect(r.templates).toEqual([['車用電源架構', 'power'], ['車用顯示控制系統', 'function']]);
  });

  it('01 車用電源架構: battery → HV Buck / HV LDO; HV LDO → MCU; HV Buck → Buck-Boost (LED) and PMIC (AVDD/AVEE/VGH/VGL); opens in the power view', async () => {
    const r = await app.eval(create, 0);
    expect(r).toMatchObject({ name: '車用電源架構', type: 'power', red: 0, overlap: false, title: '車用電源架構' });
    expect(r.nodes).toEqual(['車用電池', 'HV Buck', 'HV LDO', 'Buck-Boost', 'PMIC', 'MCU', 'LED 背光', 'LCD 面板']);
    expect(r.links).toEqual({ battery: ['VBAT', 'VBAT'], ldo: ['3V3'], buck: ['5V0', '5V0'], bb: ['LED+'], bias: ['AVDD', 'AVEE', 'VGH', 'VGL'] });
    // power view: the converters carry voltage / current / efficiency notes
    expect(await app.eval(() => { const n = model.nodes.find(n => n.partNumber === 'HV Buck'); return [n.voltage, n.current, n.efficiency, n.role]; })).toEqual(['5', '2', '92', 'converter']);
  });

  it('02 車用顯示控制系統: video path and control lines; opens in the function view', async () => {
    const r = await app.eval(create, 1);
    expect(r).toMatchObject({ name: '車用顯示控制系統', type: 'function', red: 0, overlap: false });
    expect(r.nodes).toEqual(['車機主機', '解串器', 'TCON', 'MCU', 'PMIC', 'LED 驅動', 'LCD 面板']);
    expect(await app.eval(() => model.edges.map(e => e.name))).toEqual(['FPD-Link', 'OLDI', 'mini-LVDS', 'I2C', 'EN', 'PWM', 'BIAS', 'LED+']);
  });

  it('starter stays the four-block diagram in the function view', async () => {
    const r = await app.eval(create, 'starter');
    expect(r).toMatchObject({ type: 'function', nodes: ['感測器', '微控制器', '無線模組', '電源'] });
  });

  it('the templates dialog describes the selected template once', async () => {
    await app.createProject('function');
    const r = await app.eval(async () => {
      document.getElementById('examplesBtn').click();
      const tick = () => new Promise(r => setTimeout(r, 100));
      await tick(); // the starter button and the captions are added by an observer
      const d = () => document.getElementById('afTemplateDescription').textContent, box = () => document.getElementById('exampleDescription').textContent;
      const pick = async test => { [...document.querySelectorAll('#examplesDialog .af-template-choice')].find(test).click(); await tick(); return [d(), box()]; };
      const out = { power: await pick(b => /車用電源/.test(b.textContent)), display: await pick(b => /車用顯示/.test(b.textContent)), starter: await pick(b => b.classList.contains('af16-simple')) };
      document.getElementById('examplesDialog')?.close?.();
      return out;
    });
    expect(r.power[0]).toMatch(/^電池分兩路/);
    expect(r.display[0]).toMatch(/^影像從車機/);
    expect(r.starter[0]).toMatch(/^四個方塊/);
    for (const [desc, box] of Object.values(r)) expect(box).not.toBe(desc);
  });
});
