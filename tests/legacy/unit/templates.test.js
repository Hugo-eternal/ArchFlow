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
    return {
    name: currentDesign().name, type: currentDesign().type, nodes: model.nodes.map(n => n.partNumber),
        red: model.edges.filter(e => routes.get(e.id)?.valid === false).length,
    overlap: b.some((a, i) => b.some((c, j) => j > i && a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h)),
    title: model.texts[0]?.text,
  };
};

describe('architecture templates (B)', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });

  it('the list: starter, 01 starter power tree, 02 automotive display architecture; the same for both views', async () => {
    const r = await app.eval(() => ({ names: [...document.querySelectorAll('#startScreen .af-template-choice strong')].map(s => s.textContent), templates: window.afTemplates.map(t => [t.name, t.view]) }));
    expect(r.names).toEqual(['入門方塊圖', '入門電源樹', '車用顯示器架構']);
    expect(r.templates).toEqual([['入門電源樹', 'power'], ['車用顯示器架構', 'power']]);
  });

  it('01 入門電源樹: five blocks, opens in the power view', async () => {
    const r = await app.eval(create, 0);
    expect(r).toMatchObject({ name: '入門電源樹', type: 'power', red: 0, overlap: false, nodes: ['電源輸入', '降壓 5 V', 'LDO 3.3 V', '周邊負載', '微控制器'] });
  });

  it('02 車用顯示器架構: power and signal wires side by side, as specified', async () => {
    const r = await app.eval(create, 1);
    expect(r).toMatchObject({ name: '車用顯示器架構', type: 'power', red: 0, overlap: false });
    expect(r.nodes).toEqual(['車機主機', '車用電池', 'HV LDO', 'HV Buck', '解串器', 'MCU', 'PMIC', 'Buck-Boost', 'LCD 面板', 'LED 背光']);
    const w = await app.eval(() => {
      const nm = id => model.nodes.find(n => n.id === id).partNumber, pin = r => model.nodes.find(n => n.id === r.node).ports.find(p => p.id === r.port);
      return model.edges.map(e => `${nm(e.a.node)}.${pin(e.a).name}→${nm(e.b.node)}.${pin(e.b).name}:${e.kind}`);
    });
    expect(w).toEqual(expect.arrayContaining([
      // signal path: the panel LVDS comes from the deserializer (eDP / LVDS to LVDS)
      '車機主機.VIDEO→解串器.IN:bus', '解串器.LVDS→LCD 面板.LVDS:bus', 'MCU.I2C→解串器.I2C:signal', 'MCU.PWM→Buck-Boost.PWM:signal',
      // power: battery to HV Buck, HV LDO and the buck-boost (AC5: the 24 V LED driver runs from VBAT; from 3V3 it was 131 % of the HV Buck);
      // HV LDO to the MCU; HV Buck to the panel VDD, the PMIC and the deserializer
      '車用電池.OUT→HV Buck.VIN:power', '車用電池.OUT→HV LDO.VIN:power', 'HV LDO.OUT→MCU.VDD:power', 'HV Buck.OUT→LCD 面板.VDD:power', 'HV Buck.OUT→PMIC.VIN:power', '車用電池.OUT→Buck-Boost.VIN:power', 'HV Buck.OUT→解串器.VDD:power',
      // the PMIC gives the panel its four bias voltages; the buck-boost drives the backlight
      'PMIC.AVDD→LCD 面板.AVDD:power', 'PMIC.AVEE→LCD 面板.AVEE:power', 'PMIC.VGH→LCD 面板.VGH:power', 'PMIC.VGL→LCD 面板.VGL:power', 'Buck-Boost.LED+→LED 背光.LED+:power',
    ]));
    expect(w.length).toBe(16);
    // signal pins keep their type in the power view
    expect(await app.eval(() => model.nodes.find(n => n.partNumber === '解串器').ports.map(p => p.name + ':' + p.type))).toEqual(['IN:in', 'LVDS:out', 'I2C:io', 'VDD:power']);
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
      const out = { tree: await pick(b => /入門電源樹/.test(b.textContent)), auto: await pick(b => /車用顯示器/.test(b.textContent)), starter: await pick(b => b.classList.contains('af16-simple')) };
      document.getElementById('examplesDialog')?.close?.();
      return out;
    });
    expect(r.tree[0]).toMatch(/^一路輸入/);
    expect(r.auto[0]).toMatch(/^電源：電池/); // EX1: one-line description
    expect(r.starter[0]).toMatch(/^四個方塊/);
    for (const [desc, box] of Object.values(r)) expect(box).not.toBe(desc);
  });

  it('a power-view design lists the other starter instead, so nothing appears twice', async () => {
    await app.createProject('power');
    const r = await app.eval(async () => {
      document.getElementById('examplesBtn').click();
      await new Promise(r => setTimeout(r, 100));
      const names = [...document.querySelectorAll('#examplesDialog .af-template-choice strong')].map(s => s.textContent);
      document.getElementById('examplesDialog')?.close?.();
      return { names, type: currentDesign().type, metrics: model.nodes.some(n => n.voltage) };
    });
    expect(r).toEqual({ names: ['入門電源樹', '入門方塊圖', '車用顯示器架構'], type: 'power', metrics: true });
  });

  // AD10 (user decision): applying a template while editing keeps the current view; only the start screen
  // opens a template in its own view
  for (const [start, pick] of [['power', '入門方塊圖'], ['function', '入門電源樹']]) {
    it(`applying ${pick} in the ${start} view keeps the ${start} view`, async () => {
      await app.createProject(start, { examples: false });
      const r = await app.eval(async ([start, pick]) => {
        window.afView.switchTo(start);
        const before = designMode();
        document.getElementById('examplesBtn').click();
        await new Promise(r => setTimeout(r, 150));
        [...document.querySelectorAll('#examplesDialog .af-template-choice')].find(b => b.textContent.includes(pick)).click();
        loadWorkspaceExample();
        await new Promise(r => setTimeout(r, 300));
        document.getElementById('examplesDialog')?.close?.();
        return { before, after: designMode(), type: currentDesign().type, nodes: model.nodes.length };
      }, [start, pick]);
      expect(r.before).toBe(start);
      expect(r).toMatchObject({ after: start, type: start });
      expect(r.nodes).toBeGreaterThan(3);
    });
  }
});
