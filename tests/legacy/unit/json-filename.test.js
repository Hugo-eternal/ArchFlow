// module: io — AQ25: the export dialog's JSON was always named archflow-project.json while 儲存 JSON named the file after
// the project. Both use the project's name now.
import { describe, it, expect, afterAll, beforeAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('AQ25 project file name', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { name: '車用 顯示器/V2', examples: true }); });
  afterAll(async () => { await app?.close(); });

  it('儲存 JSON and the export dialog give the same name, from the project', async () => {
    const r = await app.eval(async () => {
      const names = [], click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) names.push(this.download); else click.call(this); };
      try { document.getElementById('saveProject').click(); await exportDiagram('json'); } finally { HTMLAnchorElement.prototype.click = click; }
      return { names, project: projectMeta.name };
    });
    expect(r.names).toHaveLength(2);
    expect(r.names[0]).toBe(r.names[1]);
    expect(r.names[0]).toBe('車用-顯示器-V2.json');
  });
});
