/**
 * @patch UX19
 * @title 流程圖「匯出」改為「匯出與預覽」對話框（與其他設計相同：左邊選項、右邊即時預覽）：PNG 可選 1×／2×／3× 與白色或透明背景，SVG 可選背景，Mermaid 與 JSON 先看到內容；JSON 註明只含這張流程圖
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* UX19 (critique 2026-12-08 F3): the flowchart's 匯出 was a four-item menu (PNG 2×, SVG, Mermaid, JSON) with no preview
 * and no size or background choice, unlike the other designs' 匯出與預覽 dialogs.
 * Now 匯出 (the top bar's and the editor's own) opens a dialog in the flowchart editor: 匯出格式 on the left (PNG, SVG,
 * Mermaid, JSON — 「只含這張流程圖」), 解析度 1× / 2× / 3× for PNG, 背景 白色 / 透明 for PNG and SVG, 包含圖片 when the
 * chart has pictures; on the right a live preview with the output size, or the Mermaid / JSON text. The picture is the
 * editor's own export (with the FC4 title band); 透明 removes its white background. The choices are remembered in this
 * browser. The editor's export functions are reached through window.__flow (FRAME_SRC_FIXES). */
frameSrcFix('af2-flow-frame', 'UX19 export functions on __flow', 'setCam:M}',   // after FC1 changed fit:
  'setCam:M,pics:()=>bt,setPics:ea,fileName:()=>$o(),saveFile:Fo,note:nt,jsonFile:X2,mermaidCopy:t4}');
frameSrcFix('af2-flow-frame', 'UX19 the editor export button opens the dialog', 'onClick:()=>W(C==="export"?null:"export"),pressed:C==="export"',
  'onClick:()=>{if(window.afFlowExport){W(null);window.afFlowExport.open()}else W(C==="export"?null:"export")},pressed:C==="export"');
frameSrcFix('af2-flow-frame', 'UX19 the top bar export opens the dialog', 'openExport(){W("export")}',
  'openExport(){window.afFlowExport?window.afFlowExport.open():W("export")}');

const FLOW_EXPORT_KEY = 'archflow-flow-export';
const flowExportPrefs = () => { try { return { format: 'png', scale: 2, bg: 'white', ...JSON.parse(localStorage.getItem(FLOW_EXPORT_KEY) || '{}') }; } catch { return { format: 'png', scale: 2, bg: 'white' }; } };
const flowExportRemember = o => { try { localStorage.setItem(FLOW_EXPORT_KEY, JSON.stringify(o)); } catch { /* storage off */ } };
const FLOW_EXPORT_CSS = '#afFlowExport{width:min(1040px,94vw);max-height:min(820px,92vh);padding:0;border:0;border-radius:12px;box-shadow:0 18px 48px rgba(20,32,44,.24);color:#14202C;font:14px/1.45 system-ui,"Noto Sans TC",sans-serif;overflow:hidden}' +
  '#afFlowExport::backdrop{background:rgba(20,32,44,.32)}#afFlowExport[open]{display:flex;flex-direction:column}#afFlowExport form{display:contents}' +
  '.afx-head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 14px 20px;border-bottom:1px solid #E1E7EE}.afx-head strong{font-size:15px;font-weight:650}' +
  '.afx-x{width:32px;height:32px;border:0;border-radius:6px;background:none;color:#4A5B6C;cursor:pointer;font-size:13px}.afx-x:hover{background:#EEF2F6;color:#14202C}' +
  '.afx-main{display:grid;grid-template-columns:340px minmax(0,1fr);min-height:0;flex:1}' +
  '.afx-opts{display:flex;flex-direction:column;gap:18px;padding:18px 20px;overflow:auto}.afx-opts fieldset{margin:0;padding:0;border:0;display:flex;flex-direction:column;gap:8px}' +
  '.afx-opts legend{padding:0 0 8px;font-size:12px;font-weight:600;color:#33414F}' +
  '.afx-fmt{display:flex;gap:10px;align-items:flex-start;padding:9px 12px;border:1px solid #D5DEE7;border-radius:8px;cursor:pointer}.afx-fmt:hover{border-color:#9FB3C8;background:#F7F9FB}' +
  '.afx-fmt:has(input:checked){border-color:#2B5C8A;box-shadow:inset 0 0 0 1px #2B5C8A;background:#F5F8FB}.afx-fmt input{margin:3px 0 0;accent-color:#2B5C8A}' +
  '.afx-fmt b{display:block;font-weight:600}.afx-fmt small{display:block;font-size:12px;color:#5B6B7C;line-height:1.4}' +
  '.afx-seg{display:flex;border:1px solid #D5DEE7;border-radius:8px;overflow:hidden;width:max-content}.afx-seg label{position:relative;cursor:pointer}' +
  '.afx-seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.afx-seg span{display:block;padding:6px 14px;font-size:13px;border-left:1px solid #D5DEE7}.afx-seg label:first-child span{border-left:0}' +
  '.afx-seg input:checked+span{background:#E7EEF5;color:#1F4A73;font-weight:600}.afx-seg input:focus-visible+span{outline:2px solid #2B5C8A;outline-offset:-2px}' +
  '.afx-check{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}.afx-check input{accent-color:#2B5C8A}[hidden]{display:none!important}' +
  '.afx-pane{display:flex;flex-direction:column;min-height:0;border-left:1px solid #E1E7EE;background:#F3F5F8}' +
  '.afx-ph{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid #E1E7EE;background:#fff;font-size:13px}.afx-ph strong{font-weight:600}.afx-size{color:#5B6B7C;font-variant-numeric:tabular-nums}' +
  '.afx-stage{flex:1;min-height:280px;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;background-color:#EEF2F6;' +
  'background-image:linear-gradient(45deg,#E3E8EE 25%,transparent 25%),linear-gradient(-45deg,#E3E8EE 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#E3E8EE 75%),linear-gradient(-45deg,transparent 75%,#E3E8EE 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0}' +
  '.afx-stage img{max-width:100%;max-height:100%;box-shadow:0 1px 4px rgba(20,32,44,.14)}.afx-stage pre{align-self:stretch;margin:0;width:100%;padding:12px 14px;border:1px solid #D5DEE7;border-radius:8px;background:#fff;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;overflow:auto}' +
  '.afx-foot{display:flex;align-items:center;gap:10px;padding:12px 16px 12px 20px;border-top:1px solid #E1E7EE}.afx-note{flex:1;font-size:12px;color:#5B6B7C}' +
  '.afx-btn{height:34px;padding:0 14px;border:1px solid #D5DEE7;border-radius:8px;background:#fff;color:#14202C;font:inherit;font-size:13px;cursor:pointer}.afx-btn:hover{background:#F3F5F8}' +
  '.afx-btn.is-primary{border-color:#2B5C8A;background:#2B5C8A;color:#fff;font-weight:600}.afx-btn.is-primary:hover{background:#244E76}.afx-btn:focus-visible,.afx-x:focus-visible{outline:2px solid #2B5C8A;outline-offset:2px}' +
  '@media (max-width:760px){.afx-main{grid-template-columns:1fr}.afx-pane{display:none}}';

function flowExportInstall(w) {
  const d = w.document;
  if (!d?.body || d.getElementById('afFlowExport')) return;
  const css = d.createElement('style'); css.textContent = FLOW_EXPORT_CSS; d.head.append(css);
  const dlg = d.createElement('dialog'); dlg.id = 'afFlowExport'; dlg.setAttribute('aria-labelledby', 'afxTitle');
  dlg.innerHTML = '<form method="dialog"><div class="afx-head"><strong id="afxTitle"></strong><button type="submit" value="cancel" class="afx-x">✕</button></div>' +
    '<div class="afx-main"><div class="afx-opts">' +
    '<fieldset class="afx-formats"><legend></legend>' + ['png', 'svg', 'mermaid', 'json'].map(f => `<label class="afx-fmt"><input type="radio" name="afxFormat" value="${f}"><span><b></b><small></small></span></label>`).join('') + '</fieldset>' +
    '<fieldset class="afx-scale"><legend></legend><div class="afx-seg">' + [1, 2, 3].map(s => `<label><input type="radio" name="afxScale" value="${s}"><span>${s}×</span></label>`).join('') + '</div></fieldset>' +
    '<fieldset class="afx-bg"><legend></legend><div class="afx-seg">' + ['white', 'clear'].map(b => `<label><input type="radio" name="afxBg" value="${b}"><span></span></label>`).join('') + '</div></fieldset>' +
    '<label class="afx-check afx-pics"><input type="checkbox" name="afxPics"><span></span></label>' +
    '</div><section class="afx-pane"><div class="afx-ph"><strong></strong><span class="afx-size"></span></div><div class="afx-stage"><img alt=""><pre hidden></pre></div></section></div>' +
    '<div class="afx-foot"><span class="afx-note"></span><button type="submit" value="cancel" class="afx-btn afx-cancel"></button><button type="button" class="afx-btn is-primary afx-go"></button></div></form>';
  d.body.append(dlg);
  const $ = s => dlg.querySelector(s), val = n => dlg.querySelector(`[name=${n}]:checked`)?.value;
  let url = null, last = null;
  dlg.addEventListener('keydown', e => e.stopPropagation());     // the editor's shortcuts (Delete, Enter, arrows) stay out of the dialog
  const texts = () => {
    $('#afxTitle').textContent = tr('匯出與預覽', 'Export and preview');
    $('.afx-x').setAttribute('aria-label', tr('關閉', 'Close'));
    $('.afx-formats legend').textContent = tr('匯出格式', 'Format');
    const fmt = { png: ['PNG 圖片', '貼到簡報或文件', 'PNG picture', 'For slides and documents'], svg: ['SVG 向量', '可放大、可再編輯', 'SVG vector', 'Scales without blur; editable'],
      mermaid: ['Mermaid 程式碼', '複製到 Markdown／Confluence；不含圖片', 'Mermaid code', 'Copy into Markdown / Confluence; no pictures'],
      json: ['JSON（只含這張流程圖）', '可再開啟編輯，不含圖片；整個專案請用「儲存」', 'JSON (this flowchart only)', 'Reopen to edit, no pictures; use Save for the whole project'] };
    for (const [k, t] of Object.entries(fmt)) { const l = $(`[name=afxFormat][value=${k}]`).closest('label'); l.querySelector('b').textContent = tr(t[0], t[2]); l.querySelector('small').textContent = tr(t[1], t[3]); }
    $('.afx-scale legend').textContent = tr('解析度', 'Resolution');
    $('.afx-bg legend').textContent = tr('背景', 'Background');
    $('[name=afxBg][value=white] + span').textContent = tr('白色', 'White'); $('[name=afxBg][value=clear] + span').textContent = tr('透明', 'Transparent');
    $('.afx-pics span').textContent = tr('包含圖片', 'Include pictures');
    $('.afx-ph strong').textContent = tr('預覽', 'Preview');
    $('.afx-cancel').textContent = tr('取消', 'Cancel');
  };
  // the editor's picture (SVG text and size; with 白色 exactly the editor's file), white background removed for 透明
  const picture = () => {
    const f = w.__flow; const text = f?.svg?.(); if (!text) return null;
    const doc = new w.DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement, size = { w: Number(svg.getAttribute('width')) || 0, h: Number(svg.getAttribute('height')) || 0 };
    if (val('afxBg') !== 'clear') return { text, ...size };
    const bg = svg.firstElementChild; if (bg?.tagName === 'rect' && /^#fff(fff)?$/i.test(bg.getAttribute('fill') || '')) bg.remove();
    return { text: new w.XMLSerializer().serializeToString(svg), ...size };
  };
  // FQ21: the scale a PNG really gets (halved past 16000 px a side, as before) and whether the browser can draw it at all
  // (a canvas side of at most 65535 px and 268 million pixels): the preview shows that size and 1× charts past it get SVG
  const pngScale = (p, want) => {
    let s = want || 2; while (s > 1 && (p.w * s > 16000 || p.h * s > 16000)) s--;
    const W = Math.round(p.w * s), H = Math.round(p.h * s);
    return { s, W, H, fits: W <= 65535 && H <= 65535 && W * H <= 268435456 };
  };
  const update = () => {
    const f = w.__flow, fmt = val('afxFormat'), img = $('.afx-stage img'), pre = $('.afx-stage pre'), size = $('.afx-size'), pic = fmt === 'png' || fmt === 'svg';
    $('.afx-scale').hidden = fmt !== 'png'; $('.afx-bg').hidden = !pic;
    const hasPics = !!f?.doc?.().nodes.some(n => n.type === 'image'); $('.afx-pics').hidden = !pic || !hasPics;
    $('[name=afxPics]').checked = !!f?.pics?.();
    $('.afx-go').textContent = { png: tr('下載 PNG', 'Download PNG'), svg: tr('下載 SVG', 'Download SVG'), mermaid: tr('複製 Mermaid', 'Copy Mermaid'), json: tr('下載 JSON', 'Download JSON') }[fmt];
    $('.afx-note').textContent = fmt === 'json' ? tr('只含這張流程圖；整個專案（所有設計）請用上方的「儲存」。', 'This flowchart only; use Save at the top for the whole project (all designs).') : fmt === 'mermaid' ? tr('複製到剪貼簿；瀏覽器不允許時改下載 .mmd 檔。', 'Copied to the clipboard; if the browser blocks it, a .mmd file is downloaded instead.') : '';
    if (url) { w.URL.revokeObjectURL(url); url = null; }
    if (!f?.doc?.().nodes.length) { img.hidden = true; pre.hidden = true; size.textContent = tr('畫面上還沒有圖形', 'Nothing to export yet'); $('.afx-go').disabled = true; return; }
    $('.afx-go').disabled = false;
    if (pic) {
      const p = picture(); last = p; if (!p) return;
      url = w.URL.createObjectURL(new w.Blob([p.text], { type: 'image/svg+xml;charset=utf-8' }));
      img.src = url; img.alt = tr('匯出預覽', 'Export preview'); img.hidden = false; pre.hidden = true;
      if (fmt === 'png') {
        const want = Number(val('afxScale')) || 2, k = pngScale(p, want);
        size.textContent = !k.fits ? tr('圖太大，瀏覽器無法輸出 PNG；請改用 SVG。', 'Too large for the browser to make a PNG; use SVG.')
          : `${k.W} × ${k.H} px` + (k.s < want ? tr(`（太大，改為 ${k.s}×）`, ` (too large: ${k.s}×)`) : '');
        $('.afx-go').disabled = !k.fits;
      } else size.textContent = `${Math.round(p.w)} × ${Math.round(p.h)} px · ${tr('向量', 'vector')}`;
    } else {
      const t = fmt === 'mermaid' ? f.mermaid() : JSON.stringify({ app: 'archflow-flow', version: 1, ...f.doc() }, null, 2);
      pre.textContent = t.length > 6000 ? t.slice(0, 6000) + '\n…' : t; pre.hidden = false; img.hidden = true; img.removeAttribute('src');
      size.textContent = fmt === 'mermaid' ? tr(`${t.split('\n').length} 行`, `${t.split('\n').length} lines`) : tr(`${f.doc().nodes.length} 個圖形、${f.doc().edges.length} 條連線`, `${f.doc().nodes.length} shapes, ${f.doc().edges.length} connections`);
    }
    flowExportRemember({ format: fmt, scale: Number(val('afxScale')), bg: val('afxBg'), pics: $('[name=afxPics]').checked });
  };
  const go = () => {
    const f = w.__flow, fmt = val('afxFormat'); if (!f) return;
    if (fmt === 'json') { dlg.close(); f.jsonFile(); return; }
    if (fmt === 'mermaid') { dlg.close(); f.mermaidCopy(); return; }
    const p = picture(); if (!p) return;
    const name = f.fileName(), clear = val('afxBg') === 'clear';
    if (fmt === 'svg') { dlg.close(); f.saveFile(name + '.svg', new w.Blob([w.parent.afSvgDownload?.(p.text) ?? p.text], { type: 'image/svg+xml' })); f.note(tr(`已匯出 SVG${clear ? '（透明背景）' : ''}。`, `Exported SVG${clear ? ' (transparent background)' : ''}.`)); return; }
    const k = pngScale(p, Number(val('afxScale')) || 2), s = k.s;
    if (!k.fits) { f.note(tr('圖太大，瀏覽器無法輸出 PNG；請改用 SVG。', 'Too large for the browser to make a PNG; use SVG.')); return; }
    const im = new w.Image();
    im.onload = () => {
      const c = d.createElement('canvas'); c.width = Math.round(p.w * s); c.height = Math.round(p.h * s);
      const g = c.getContext('2d'); g.scale(s, s); g.drawImage(im, 0, 0);
      c.toBlob(b => { if (!b) { f.note(tr('匯出失敗，請改用 SVG。', 'Export failed. Try SVG instead.')); return; } dlg.close(); f.saveFile(name + '.png', b); f.note(tr(`已匯出 PNG（${s}×，${c.width} × ${c.height} px${clear ? '，透明背景' : ''}）。`, `Exported PNG (${s}×, ${c.width} × ${c.height} px${clear ? ', transparent background' : ''}).`)); }, 'image/png');
    };
    im.onerror = () => f.note(tr('匯出失敗，請改用 SVG。', 'Export failed. Try SVG instead.'));   // FQ5: was silent
    // FQ12: an SVG drawn as an image cannot use the page's fonts: the PNG carries them (afSvgFonts, as the SVG download)
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(w.parent.afSvgFonts?.(p.text) ?? p.text);
  };
  dlg.addEventListener('change', e => {
    if (e.target.name === 'afxPics') { w.__flow?.setPics?.(e.target.checked); w.setTimeout(update, 60); return; }   // the editor redraws first
    update();
  });
  $('.afx-go').addEventListener('click', go);
  // FQ36: 包含圖片 is the export's own choice, remembered with the others: the editor shows its pictures as before once the
  // dialog closes. While it is open the shell around the editor is dimmed and inert, as with the other designs' export.
  let editorPics = null, shut = [];
  const shellModal = on => {
    const P = w.parent.document;
    for (const el of shut) { el.inert = false; el.classList.remove('v2f-flow-dim'); }
    shut = [];
    if (!on || !w.frameElement) return;
    if (!P.getElementById('v2fFlowDim')) { const st = P.createElement('style'); st.id = 'v2fFlowDim'; st.textContent = '.v2f-flow-dim{filter:brightness(.68)}'; P.head.append(st); }
    for (let el = w.frameElement; el && el !== P.body; el = el.parentElement)
      for (const sib of el.parentElement?.children || []) if (sib !== el && !sib.inert && !/^(SCRIPT|STYLE|TEMPLATE)$/.test(sib.tagName)) { sib.inert = true; sib.classList.add('v2f-flow-dim'); shut.push(sib); }
  };
  dlg.addEventListener('close', () => {
    if (url) { w.URL.revokeObjectURL(url); url = null; } $('.afx-stage img').removeAttribute('src');
    if (editorPics != null && w.__flow?.pics?.() !== editorPics) w.__flow?.setPics?.(editorPics);
    editorPics = null; shellModal(false);
  });
  w.addEventListener('pagehide', () => shellModal(false));
  // the shell leaves its inert state as soon as the dialog closes (before 86 gives 匯出 its focus back: that observer is
  // made later, so it runs after this one; the close event comes only after both)
  new w.MutationObserver(() => { if (!dlg.open && shut.length) shellModal(false); }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  const open = () => {
    if (dlg.open) return;
    const p = flowExportPrefs();
    texts();
    for (const [n, v, dflt] of [['afxFormat', p.format, 'png'], ['afxScale', String(p.scale), '2'], ['afxBg', p.bg, 'white']]) (dlg.querySelector(`[name=${n}][value="${v}"]`) || dlg.querySelector(`[name=${n}][value="${dflt}"]`)).checked = true;
    const f = w.__flow; editorPics = f?.pics ? !!f.pics() : null;
    if (editorPics != null && typeof p.pics === 'boolean' && p.pics !== editorPics) f.setPics(p.pics);
    dlg.showModal(); shellModal(true); if (editorPics != null && typeof p.pics === 'boolean' && p.pics !== editorPics) w.setTimeout(update, 60); else update();
    dlg.querySelector('[name=afxFormat]:checked')?.focus();
  };
  w.afFlowExport = { open, close: () => dlg.close(), update, state: () => ({ open: dlg.open, format: val('afxFormat'), scale: Number(val('afxScale')), bg: val('afxBg'), size: $('.afx-size').textContent, src: $('.afx-stage img').getAttribute('src') || '', svg: last?.text || '' }) };
}
FLOW_FRAME_INSTALLS.push(flowExportInstall);   // FQ35: no pass at start (the frame never exists then)
