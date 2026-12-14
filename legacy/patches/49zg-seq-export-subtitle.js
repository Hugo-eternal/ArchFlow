/**
 * @patch PQ28
 * @title 上電時序匯出圖的副標「上電時序 · N 項 · 日期」改用 muted-ink #5F6C77（原 #7A8694 對白底 3.71:1）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ28 (power-sequence audit 2026-12-14): the exported chart's subtitle was #7A8694 on white, 3.71:1; CT5 (49h) fixed the
 * chart's own secondary text but not this line, which is only in the export. It uses DESIGN.md's muted-ink #5F6C77 now. */
frameSrcFix('af2-seq-frame', 'PQ28 export subtitle contrast',
  'fontSize:11.5*rt,fill:"#7A8694",children:[R,', 'fontSize:11.5*rt,fill:"#5F6C77",children:[R,');
