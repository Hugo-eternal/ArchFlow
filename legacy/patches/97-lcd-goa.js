/**
 * @patch LM6
 * @title LCD 模組 GOA：在與 IC 邊垂直的玻璃邊畫淡紫色斜線帶並標「GOA」，可選無／單側／雙側（示意，不能接線）
 * @layer engine
 */
// User picked option A (2026-12-02): only the band and its label — no signal bundle, no pins. Saved in afLcd.goa:
// 'none' (default) | 'one' (the edge clockwise after the IC edge) | 'both'. The band fills the glass border between the
// frame and the active area on those edges.
const LCD_GOA_SIDES = { l: ['t', 'b'], t: ['r', 'l'], r: ['b', 't'], b: ['l', 'r'] };
lcdCleanSteps.push(function goaClean(raw, out) { out.goa = ['one', 'both'].includes(raw.goa) ? raw.goa : 'none'; });
lcdDrawSteps.push(function goaDraw(n, z, ctx) {
  const a = n.afLcd; if (a.goa === 'none') return {};
  const P = z.panel, A = z.aa, sides = LCD_GOA_SIDES[z.side].slice(0, a.goa === 'both' ? 2 : 1), out = [], sw = Math.max(2.5, Math.min(6, 4 * z.k));
  for (const s of sides) {
    // the border strip between the frame and the active area on that edge, along the active area
    const r = s === 't' ? { x: A.x, y: P.y + sw + 1, w: A.w, h: A.y - P.y - sw - 3 } : s === 'b' ? { x: A.x, y: A.y + A.h + 2, w: A.w, h: P.y + P.h - sw - A.y - A.h - 3 }
      : s === 'l' ? { x: P.x + sw + 1, y: A.y, w: A.x - P.x - sw - 3, h: A.h } : { x: A.x + A.w + 2, y: A.y, w: P.x + P.w - sw - A.x - A.w - 3, h: A.h };
    if (r.w < 3 || r.h < 3) continue;
    let hatch = ''; const span = r.w + r.h; for (let d = 4; d < span; d += 6) { const x1 = r.x + Math.min(d, r.w), y1 = r.y + Math.max(0, d - r.w), x2 = r.x + Math.max(0, d - r.h), y2 = r.y + Math.min(d, r.h); hatch += `M${+x1.toFixed(1)} ${+y1.toFixed(1)}L${+x2.toFixed(1)} ${+y2.toFixed(1)}`; }
    out.push(`<rect class="lcd-goa" x="${+r.x.toFixed(1)}" y="${+r.y.toFixed(1)}" width="${+r.w.toFixed(1)}" height="${+r.h.toFixed(1)}" rx="1.5" fill="#EFE8FA" stroke="#9B7FCF" stroke-width="0.8"/>`);
    out.push(`<path class="lcd-goa-hatch" d="${hatch}" fill="none" stroke="#C2AEE6" stroke-width="0.7"/>`);
    const vert = s === 'l' || s === 'r', cx = r.x + r.w / 2, cy = r.y + r.h / 2, px = Math.max(6, Math.min(9, (vert ? r.w : r.h) - 2)), lw = lcdTextWidth('GOA', px, 700, ctx.font) + 6;
    out.push(`<rect x="${+(cx - (vert ? px / 2 + 1 : lw / 2)).toFixed(1)}" y="${+(cy - (vert ? lw / 2 : px / 2 + 1)).toFixed(1)}" width="${+(vert ? px + 2 : lw).toFixed(1)}" height="${+(vert ? lw : px + 2).toFixed(1)}" rx="2" fill="#EFE8FA" stroke="none"/>`);
    out.push(`<text class="lcd-goa-label" x="${+cx.toFixed(1)}" y="${+cy.toFixed(1)}" font-family="${ctx.fontAttr}" font-size="${px}" font-weight="700" fill="#6B4FA0" stroke="none" text-anchor="middle" dominant-baseline="central"${vert ? ` transform="rotate(-90 ${+cx.toFixed(1)} ${+cy.toFixed(1)})"` : ''}>GOA</text>`);
  }
  return { over: out.join('') };
});
lcdPanelSteps.push(function goaPanel(n, root) {
  const body = root.querySelector('[data-lcd-group="ic"] > .af50-gbody'); if (!body) return;
  body.append(lcdSeg('GOA', [['none', T('無', 'None')], ['one', T('單側', 'One side')], ['both', T('雙側', 'Both sides')]], n.afLcd.goa, v => lcdApply(n, { goa: v }, v === 'none' ? T('已移除 GOA。', 'GOA removed.') : v === 'one' ? T('GOA 改為單側。', 'GOA on one side.') : T('GOA 改為雙側。', 'GOA on both sides.'))));
});
