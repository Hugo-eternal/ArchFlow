/**
 * @patch FB7u
 * @title 方塊標註數值欄接受單位：3.3V、500mA、1.2W、90%、-5 V（原本是數字欄，打單位會被清空）；逗號是千分位（CR8）；不收 M（CR11）；收希臘字母 μ（CR12）
 * @layer engine
 */
// The value fields (voltage, current, power, efficiency) were number inputs: "3.3V" could not be typed and a pasted
// value with a unit was dropped silently, clearing the stored figure. They are text fields now (L371) and this step
// reads the number before the engine's own change handlers run (window capture comes first): the unit is optional,
// a prefix converts (500mA → 0.5 in an A field, 0.5A → 500 in an mA field), and anything else is refused in place.
const METRIC_BASE = { voltage: 'V', current: 'A', power: 'W', efficiency: '%' };
// CR11: no M (mega): 2MA, 5MV or 1MW are never meant on a block diagram, and 2MA was stored as 2,000,000 A when mA was meant
const METRIC_PREFIX = { '': 1, p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6 /* CR12: the Greek mu most keyboards type, beside the micro sign */, m: 1e-3, k: 1e3, K: 1e3 };
/** Number for a value field, in the field's own unit (fieldUnit: 'V', 'A', 'mA', 'W' or '%'); '' when empty, null when unreadable. */
function metricNumber(key, raw, fieldUnit) {
  const base = METRIC_BASE[key]; if (!base) return null;
  let s = String(raw ?? '').trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!s) return '';
  // a comma is a thousands separator (1,500mA = 1500 mA), never a decimal point; any other comma is refused rather than guessed
  if (s.includes(',')) { if (!/^[+-]?\d{1,3}(?:,\d{3})+(?![\d,])/.test(s)) return null; s = s.replace(/,/g, ''); }
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(.*)$/i.exec(s); if (!m) return null;
  let v = Number(m[1]), suf = m[2];
  if (key === 'efficiency') { if (suf && suf !== '%') return null; }
  else if (suf) {
    if (suf.toUpperCase().endsWith(base)) suf = suf.slice(0, -1);
    if (!(suf in METRIC_PREFIX)) return null;
    v *= METRIC_PREFIX[suf];
    if (fieldUnit === 'mA') v *= 1000;
  }
  if (!Number.isFinite(v) || (key === 'efficiency' && (v < 0 || v > 100)) || (key !== 'voltage' && v < 0)) return null;
  return String(+v.toPrecision(12));
}
function metricFieldUnit(inp) { const k = inp.dataset.metricValue; return k === 'current' && document.getElementById('pdCurrentUnit')?.value === 'mA' ? 'mA' : METRIC_BASE[k]; }
window.addEventListener('change', ev => {
  const inp = ev.target; if (!inp?.matches?.('#inspector input[data-metric-value]')) return;
  const k = inp.dataset.metricValue, v = metricNumber(k, inp.value, metricFieldUnit(inp));
  if (v === null) {
    ev.stopImmediatePropagation(); ev.stopPropagation();
    inp.setCustomValidity(tr('請輸入數字，可加單位，例如 ', 'Enter a number, optionally with a unit, e.g. ') + ({ voltage: '3.3V', current: '500mA', power: '1.2W', efficiency: '90%' })[k] + (k === 'efficiency' ? tr('（0–100）', ' (0–100)') : '') + (/\dM/.test(inp.value.replace(/\s+/g, '')) ? tr('；毫（m）請用小寫，例如 500mA', '; milli is a lowercase m, e.g. 500mA') : ''));
    inp.reportValidity(); inp.setAttribute('aria-invalid', 'true'); return;
  }
  inp.setCustomValidity(''); inp.removeAttribute('aria-invalid');
  if (v !== inp.value) inp.value = v;
}, true);
window.addEventListener('input', ev => { const inp = ev.target; if (inp?.matches?.('#inspector input[data-metric-value]') && inp.getAttribute('aria-invalid')) { inp.setCustomValidity(''); inp.removeAttribute('aria-invalid'); } }, true);
window.afMetricNumber = metricNumber;
