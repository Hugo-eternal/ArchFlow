/**
 * @patch VS7d
 * @title 流程圖與上電時序編輯器的字級與對比：統計數字 20 → 24 px、提示與縮放百分比 12.5 → 12 px、時序表標題旁「上電／斷電」改用 muted 色（2.6:1 → 約 5:1）
 * @layer shell
 * @anchor editor .layout
 * @anchor sequence #af2-seq-frame
 * @anchor flow #af2-flow-frame
 */
/* VS7 audit (2026-12-10): the editors embedded as srcdoc frames were outside the type-scale E2E. Their stylesheets
 * are part of the shell's source, so they are fixed as the frame is inserted (FRAME_SRC_FIXES, as AC2 49b). The flow
 * editor's three counts and the fishbone's cause count are the tools' summary numbers: both use 24 px (the fishbone
 * page is our own source, legacy/tools/fishbone.html). The sequence table title's mode word used --faint (#97A2AD). */
frameSrcFix('af2-flow-frame', 'VS7d flow stats 24', '.fl-stats b{font-size:20px', '.fl-stats b{font-size:24px');
frameSrcFix('af2-flow-frame', 'VS7d flow tip 12', '.fl-tip{font-size:12.5px', '.fl-tip{font-size:12px');
frameSrcFix('af2-flow-frame', 'VS7d flow zoom 12', '.fl-zoom .fl-zoom-pct{width:auto;min-width:52px;font-size:12.5px', '.fl-zoom .fl-zoom-pct{width:auto;min-width:52px;font-size:12px');
frameSrcFix('af2-flow-frame', 'VS7d flow status 12', '.fl-status{font-size:12.5px}', '.fl-status{font-size:12px}');
frameSrcFix('af2-seq-frame', 'VS7d table title contrast', '.table-head .muted{font-size:12px}', '.table-head .muted{font-size:12px;color:var(--muted)}');
