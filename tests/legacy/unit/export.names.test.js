// module: export — v2-fix M7 / B15: image files are named "<project> - <design>" (V2.10.1: the design name
// with every non-word character turned into "-"; before that, a fixed "circuit-architecture").
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('export file names', () => {
  let app;
  beforeAll(async () => { app = await openApp(); });
  afterAll(async () => { await app?.close(); });
  const nameFor = (project, design, file) => app.eval(([project, design, file]) => {
    projectMeta.name = project; currentDesign().name = design;
    let got = null; const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { got = this.download; };
    try { downloadBlob(new Blob(['x']), file); } finally { HTMLAnchorElement.prototype.click = click; }
    return got;
  }, [project, design, file]);

  it('uses project and design names, keeps spaces and dots, and replaces only forbidden characters', async () => {
    await app.createProject('function');
    expect(await nameFor('ECU 平台', 'LDO 3.3V 電源', 'x.svg')).toBe('ECU 平台 - LDO 3.3V 電源.svg');
    expect(await nameFor('A/B: test?', 'Main*', 'x.png')).toBe('A_B_ test_ - Main_.png');
    expect(await nameFor('同名', '同名', 'x.png')).toBe('同名.png');
    expect(await nameFor('', '', 'x.svg')).toBe('design.svg');
  });

  it('project JSON files keep their own name', async () => {
    await app.createProject('function');
    expect(await nameFor('P', 'D', 'P.json')).toBe('P.json');
  });
});
