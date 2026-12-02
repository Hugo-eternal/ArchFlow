/**
 * @patch LM12c
 * @title LCD 模組屬性面板：常用在上、各類別「進階」收起；欄位一律標籤在左；評估移到背光最上方
 * @layer engine
 */
// impeccable critique (2026-12-02): the panel ran ~2,900 px with every option visible. This last panel step only
// re-arranges what 90–97 built (it moves their elements, listeners intact): each category keeps its everyday fields and
// gets a closed "進階" box for the rest (remembered like the categories); the backlight evaluation moves to the top of
// its category, right under the type. Only 面板 is open by default (lcdGroup, 90).
const LCD_ADVANCED = {
  panel: ['.af50-scale', '.af50-scales', '.af50-aa'],
  ic: ['.af50-icname', '.af50-cascade'],
  fpc: ['.af24-orient:has([aria-label="連接器配置"],[aria-label="Connector layout"])', '.af24-orient:has([aria-label="LVDS 輸入"],[aria-label="LVDS input"])', '.af50-pin-types', '.af50-cn-name', '.af23-hint'],
  bl: ['.af50-blu-name', '.af50-cn-name', '.af24-orient:has([aria-label="輸出邊"],[aria-label="Output edge"])', '.af50-num-adv', '.af50-blu-pins', '.af50-pin-types', '.af50-auto', '.af50-card'],
};
function lcdAdvanced(body, key, sels) {
  const items = sels.flatMap(s => [...body.querySelectorAll(':scope > ' + s)]); if (!items.length) return;
  const d = document.createElement('details'); d.className = 'af50-adv'; d.dataset.lcdAdv = key; d.open = lcdOpen.get('adv:' + key) ?? false; d.addEventListener('toggle', () => lcdOpen.set('adv:' + key, d.open));
  const s = document.createElement('summary'); s.textContent = T('進階', 'More'); d.append(s, ...items); body.append(d);
}
lcdPanelSteps.push(function panelLayout(n, root) {
  // the backlight's rarely changed numbers (Vf, If, channels per driver) go to 進階; the evaluation goes up front
  const bl = root.querySelector('[data-lcd-group="bl"] > .af50-gbody');
  if (bl) {
    for (const f of bl.querySelectorAll('.af50-numgrid > .af50-num')) if (/^(Vf|If|每顆通道數|Channels per driver)/.test(f.textContent.trim())) { f.classList.add('af50-num-adv'); bl.append(f); }
    const type = [...bl.children].find(c => c.querySelector?.('[aria-label="型式"],[aria-label="Type"]'));
    const ev = [bl.querySelector(':scope > .af50-eval'), bl.querySelector(':scope > .af50-warn')].filter(Boolean);
    if (type && ev.length) type.after(...ev);
  }
  for (const [key, sels] of Object.entries(LCD_ADVANCED)) { const body = root.querySelector(`[data-lcd-group="${key}"] > .af50-gbody`); if (body) lcdAdvanced(body, key, sels); }
});
{ const css = document.createElement('style'); css.id = 'v2f-lcd12-css'; css.textContent = [
  // one row rhythm: label left, control right; numbers in a fixed 88 px column
  '.af50-numgrid{grid-template-columns:1fr!important;gap:6px!important}',
  '.af50-num{display:flex!important;align-items:center;justify-content:space-between;gap:10px}.af50-num>span{margin:0!important;font-size:12px!important;color:#4A5765!important}.af50-num input{width:88px!important;flex:none}',
  '.af50-lcd-panel .af24-orient>span,.af50-lcd-panel .af24-orient>label{font-size:12px;color:#4A5765}',
  '.af50-inch input,.af50-scale input{width:88px!important}',
  '.af50-turn{width:auto!important;min-width:0!important;margin-left:6px!important;padding:0 10px!important;height:32px}',
  // 進階: a quiet disclosure inside the category
  '.af50-adv{margin:8px 0 4px;border-top:1px dashed #E3E7EB;padding-top:2px}.af50-adv>summary{cursor:pointer;padding:6px 0;font-size:12px;color:#4A5765;list-style:none;display:flex;align-items:center;gap:6px}',
  '.af50-adv>summary::before{content:"▸";font-size:11px;transition:transform .15s}.af50-adv[open]>summary::before{transform:rotate(90deg)}.af50-adv>summary::-webkit-details-marker{display:none}.af50-adv[open]{padding-bottom:6px}',
  '.af50-show{border:1px solid #E3E7EB;border-radius:6px;padding:4px 10px 6px;margin:8px 0;display:grid;gap:2px}.af50-show legend{font-size:12px;color:#4A5765;padding:0 4px}',
  '.af50-eval{margin-top:8px!important}',
].join(''); document.head.append(css); }
