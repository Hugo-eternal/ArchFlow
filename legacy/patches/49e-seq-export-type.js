/**
 * @patch VS23
 * @title 上電時序匯出對話框：尺寸選項說明 11.5 → 12 px、預覽下方說明改用 muted-ink（4.25:1 → 約 5:1）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* VS23 export-dialog audit (2026-12-10, five design types × zh / en at 1024 px): the power-sequence editor's export
 * dialog was the one left with text off the type scale (the Word / slide / original size notes, 11.5 px) and a
 * preview note in the editor's --muted (#647080, 4.25:1 on the tinted panel). Its stylesheet is in the shell's
 * srcdoc source, so it is fixed as the frame is inserted (as VS7d, 49c). */
frameSrcFix('af2-seq-frame', 'VS23 export size notes 12', '.preset small{font-size:11.5px;color:var(--muted);line-height:1.4}', '.preset small{font-size:12px;color:var(--muted);line-height:1.4}');
frameSrcFix('af2-seq-frame', 'VS23 export preview note contrast', '.preview-note{font-size:12px;color:var(--muted);margin:10px 0 0}', '.preview-note{font-size:12px;color:#5F6C77;margin:10px 0 0}');
