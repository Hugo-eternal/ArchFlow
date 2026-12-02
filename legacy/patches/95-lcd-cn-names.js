/**
 * @patch LM9d
 * @title LCD 模組連接器名稱可編輯（CN1、CN2、CN3・BLU 的 CN# 部分，例如改成 TDDI1_CN 對應 IC）
 * @layer engine
 */
// Saved in afLcd.cnNames: { cn0…cn2 (IC connectors), blu0 / blu1 (backlight modules) } → the name shown instead of the
// automatic "CN#" ('' or missing = automatic). Drawn by 91 / 93 through lcdCnLabel.
lcdCleanSteps.push(function cnNamesClean(raw, out) {
  const o = {}; for (const [k, v] of Object.entries(raw.cnNames && typeof raw.cnNames === 'object' ? raw.cnNames : {})) if (/^(cn[0-2]|blu[01])$/.test(k) && typeof v === 'string' && v.trim()) o[k] = v.trim().slice(0, 16);
  out.cnNames = o;
});
/** The connector's name: the user's, or the automatic one (def). */
function lcdCnLabel(a, key, def) { return a?.cnNames?.[key] || def; }
lcdPanelSteps.push(function cnNamesPanel(n, root) {
  const a = n.afLcd, conns = lcdConns(a), field = (body, key, def, before) => {
    const f = lcdField(T('連接器名稱', 'Connector name'), a.cnNames[key] || '', def, v => lcdApply(n, { cnNames: { ...a.cnNames, [key]: v && v !== def ? v : '' } }, v && v !== def ? T(`連接器改名為 ${v}。`, `Connector renamed to ${v}.`) : T(`連接器名稱改回 ${def}。`, `Connector name back to ${def}.`)), 'af50-cn-name');
    if (before) body.insertBefore(f, before); else body.append(f);
  };
  // IC connector on the current tab: above its pin names
  const fpc = root.querySelector('[data-lcd-group="fpc"] > .af50-gbody'), cn = conns[lcdCnTab] || conns[0];
  if (fpc && cn) field(fpc, 'cn' + cn.i, 'CN' + (cn.i + 1), fpc.querySelector('.af50-pins:not(.af50-blu-pins)'));
  // backlight module on the current tab: under its BLU name
  const bl = root.querySelector('[data-lcd-group="bl"] > .af50-gbody'), list = lcdBls(a), idx = list.findIndex(x => x.b === lcdBlTab);
  if (bl && idx >= 0) field(bl, 'blu' + lcdBlTab, 'CN' + (conns.length + 1 + idx), bl.querySelector('.af50-blu-name')?.nextSibling || null);
});
window.afLcd.cnLabel = (n, key, def) => lcdCnLabel(n.afLcd, key, def);
