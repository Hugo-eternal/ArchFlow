// module: designs:function — part values typed in the properties panel get their unit (v2-fix B5).
// V2.10.1 turned every bare k / M into ohms, so a 32.768k crystal became "32.768kΩ".
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { openApp } from '../../helpers/load-app.js';

describe('part value units', () => {
  let app;
  beforeAll(async () => { app = await openApp(); await app.createProject('function', { examples: false }); });
  afterAll(async () => { await app?.close(); });

  const typed = (part, text) => app.eval(([part, text]) => {
    const v = document.getElementById('view').getBoundingClientRect();
    window.afLib.insert(part, { x: v.left + v.width / 2, y: v.top + v.height / 2 });
    const n = model.nodes.at(-1);
    select({ type: 'node', id: n.id });
    const input = [...document.querySelectorAll('#inspector label')].find(l => /^(標示|名稱|電壓)/.test(l.textContent.trim()))?.querySelector('input');
    input.value = text;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    const shown = input.value;
    const stored = n.partNumber ?? n.title;
    select(null); model.nodes = model.nodes.filter(x => x !== n); render(); commit();
    return { shown, stored };
  }, [part, text]);

  for (const [part, text, want] of [
    ['res', '4.7k', '4.7kΩ'], ['res', '10K', '10kΩ'], ['res', '2M2', '2M2'], ['bead', '1k', '1kΩ'],
    ['xtal', '32.768k', '32.768kHz'], ['xtal', '24M', '24MHz'], ['xtal', '32.768K', '32.768kHz'],
    ['fuse', '500m', '500mA'], ['cap', '100n', '100nF'], ['ind', '4.7u', '4.7µH'],
    // v2-fix AR20: prefixes per part, case slips, R notation, bare numbers only for Ω / V / A, 12v
    ['cap', '100N', '100nF'], ['cap', '22P', '22pF'], ['cap', '47', '47'], ['cap', '1M', '1M'], ['res', '2.2u', '2.2u'],
    ['res', '47', '47Ω'], ['bead', '120R', '120Ω'], ['res', '4R7', '4.7Ω'], ['xtal', '24m', '24MHz'], ['xtal', '24', '24'],
    ['ind', '10', '10'], ['bat', '12v', '12V'], ['bat', '3.7', '3.7V'], ['fuse', '2', '2A'],
  ]) {
    it(`${part}: "${text}" → "${want}"`, async () => {
      const r = await typed(part, text);
      expect(r.shown).toBe(want);
      expect(app.errors).toEqual([]);
    });
  }

  // v2-fix plan §3.6: the registry's common values (PARTS presets) are quick picks under the value field
  it('common values: every part with presets shows them; a click enters the value as one undo step', async () => {
    const r = await app.eval(async () => {
      past.splice(0, past.length - 1);   // the history is capped: with the cases above it was full, and a full history keeps its length
      const out = [];
      for (const item of window.afLib.items.filter(i => i.presets?.length)) {
        const v = document.getElementById('view').getBoundingClientRect();
        window.afLib.insert(item.id, { x: v.left + v.width / 2, y: v.top + v.height / 2 });
        const n = model.nodes.at(-1);
        select({ type: 'node', id: n.id });
        const shown = [...document.querySelectorAll('#inspector .af24-presets button')].map(b => b.textContent);
        const pick = item.presets.at(-1), steps = past.length;
        [...document.querySelectorAll('#inspector .af24-presets button')].find(b => b.textContent === pick).click();
        const pressed = [...document.querySelectorAll('#inspector .af24-presets button[aria-pressed=true]')].map(b => b.textContent);
        out.push({ id: item.id, same: JSON.stringify(shown) === JSON.stringify(item.presets), stored: (model.nodes.find(x => x.id === n.id).partNumber) === pick, steps: past.length - steps, pressed: JSON.stringify(pressed) === JSON.stringify([pick]) });
        select(null); model.nodes = model.nodes.filter(x => x.id !== n.id); render(); commit();
      }
      return out;
    });
    expect(r.length).toBeGreaterThan(5);
    for (const x of r) expect(x, x.id).toEqual({ id: x.id, same: true, stored: true, steps: 1, pressed: true });
    expect(app.errors).toEqual([]);
  });
});
