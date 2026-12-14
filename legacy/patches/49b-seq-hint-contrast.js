/**
 * @patch AC2
 * @title 上電時序表的提示文字（「新的一列會接在選取列之後…」）改用 muted 色，白底對比 2.6:1 → 約 5:1（AC2 另兩處直接改在引擎 CSS：主要工具列按鈕懸停白字、時程左欄日期 11 px）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* AC2 (critique 2026-12-09, P2): the power-sequence editor's table hint used --faint (#97A2AD, 2.6:1 on white), below
 * the WCAG AA target in PRODUCT.md and lighter than DESIGN.md's lightest text grey (hint-ink). The editor's stylesheet
 * is part of the shell's srcdoc source, so it is fixed as the frame is inserted (FRAME_SRC_FIXES, 39c-frame-clipboard.js);
 * --muted (#647080) is the editor's own secondary text colour. The other two AC2 fixes are in the engine's CSS:
 * .af2-tool.is-primary:hover keeps white text and icon (L4744), .navigator .schedule-navdate is 11 px hint-ink (L127). */
frameSrcFix('af2-seq-frame', 'AC2 table hint contrast', '.tbl-hint{color:var(--faint);', '.tbl-hint{color:var(--muted);');
