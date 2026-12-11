// module: tools — TB10 (user 2026-12-11): the PCB trace width tool's IPC-2221 formula gives the same numbers as the
// DigiKey PCB trace width calculator (same constants: k 0.024 internal / 0.048 external, b 0.44, c 0.725, 1 oz =
// 1.378 mil). Reference case from DigiKey's page (user's screenshot): 1 A, 1 oz/ft², rise 5 °C, ambient 85 °C,
// 1 in long → internal 1.190113261 mm, external 18.01112293 mil; resistance 0.01299422562 Ω / 0.03380369623 Ω.
// Source check, no page: the formula functions are read from legacy/tools/pcb-trace-width.html and run here.
import { describe, it, expect } from 'vitest';
import fs from 'fs';

const src = fs.readFileSync('legacy/tools/pcb-trace-width.html', 'utf8');
const line = re => { const m = src.match(re); if (!m) throw new Error('not found: ' + re); return m[0]; };
const code = [line(/^const RHO20 = .*$/m), line(/^function area2221\(.*$/m), line(/^function traceR\(.*$/m)].join('\n');
const { area2221, traceR } = new Function(code + '\nreturn { area2221, traceR };')();
const mm = (I, oz, dt, k) => area2221(I, dt, k) / (1.378 * oz) * 0.0254;

describe('TB10: IPC-2221 widths match the DigiKey calculator', () => {
  it('1 A, 1 oz, 5 °C rise: internal 1.1901 mm, external 18.011 mil (within 0.005 %)', () => {
    // DigiKey takes 1 oz as exactly 35 µm (1.37795 mil), the printed formula 1.378 mil: 0.003 % apart
    expect(mm(1, 1, 5, 0.024) / 1.190113261).toBeCloseTo(1, 4);
    expect(mm(1, 1, 5, 0.048) / 0.0254 / 18.01112293).toBeCloseTo(1, 4);
  });
  it('resistance at ambient + rise is within 3.5 % of DigiKey, on the high (safe) side', () => {
    // DigiKey: 1.7e-6 Ω·cm at 25 °C and 0.0039/°C; this tool: annealed copper 1.72e-8 Ω·m at 20 °C and 0.393 %/°C
    for (const [k, ref] of [[0.024, 0.01299422562], [0.048, 0.03380369623]]) {
      const r = traceR(25.4, mm(1, 1, 5, k), 1, 85 + 5);
      expect(r / ref).toBeGreaterThan(1);
      expect(r / ref).toBeLessThan(1.035);
    }
  });
});
