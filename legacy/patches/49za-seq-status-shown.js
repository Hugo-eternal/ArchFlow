/**
 * @patch PQ19
 * @title 上電時序：狀態列的完成時間與項數只算圖上顯示的列（與匯出圖一致），隱藏列使總時間更長時另註含隱藏列的時間
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ19 (power-sequence audit 2026-12-14; user 2026-12-14: B): with the last row hidden, the status bar said 「全部上電
 * 完成於 63 ms」 (hidden rows included) while the exported chart's total said 13 ms (shown rows only). The status bar
 * now counts the shown rows, as the chart and the export do, and adds 「（含隱藏列 63 ms）」 when hidden rows end later. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'PQ19 status end over the shown rows',
    'z=(0,X.useMemo)(()=>{let{times:w,cycles:H}=ma(t,n);return{end:Math.max(0,...[...w.values()].map(Z=>Z.end)),cycles:H.size}},[t,n])',
    'z=(0,X.useMemo)(()=>{let{times:w,cycles:H}=ma(t,n),af2V=t.rails.filter(r=>!r.hidden);return{end:Math.max(0,...af2V.map(r=>w.get(r.id)?.end||0)),all:Math.max(0,...[...w.values()].map(Z=>Z.end||0)),shown:af2V.length,cycles:H.size}},[t,n])');
  frameSrcFix('af2-seq-frame', 'PQ19 status text: shown rows, hidden total',
    U('${et(z.end)} ms \\xB7 ${t.rails.length} 項`,`${n==="on"?"All on at":"All off at"} ${et(z.end)} ms \\xB7 ${t.rails.length} rows`'),
    U('${et(z.end)} ms \\xB7 ${z.shown} 項${z.all>z.end?`（含隱藏列 ${et(z.all)} ms）`:""}`,`${n==="on"?"All on at":"All off at"} ${et(z.end)} ms \\xB7 ${z.shown} ${z.shown===1?"row":"rows"}${z.all>z.end?` (${et(z.all)} ms with hidden rows)`:""}`'));
}
