/**
 * @patch CT6
 * @title 上電時序表的「在圖上隱藏這一列」「隱藏這個標籤」眼睛圖示平時 50–55% 透明（白底約 2:1）→ 80%（約 3.4:1，非文字元件 3:1）；鍵盤焦點在該列時也顯示完整
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* CT6 (design review 2026-12-11): the timing table dims its two eye toggles until the row is hovered. At rest they were
 * --muted at 50 % / 55 % opacity, about 2:1 on white, under WCAG 1.4.11's 3:1 for controls; a keyboard user tabbing
 * through the row never brightened them, and on a touch screen they never brighten. At 80 % they still recede behind the
 * name and values (about 3.4:1, 3.2:1 on the grey row); a row holding focus shows them in full, as hover does. The
 * "hidden" state keeps its red at full opacity (.ib.eye[aria-pressed=false], .ib.vis.off). Same mechanism as AC2 (49b). */
frameSrcFix('af2-seq-frame', 'CT6 row eye at rest', '.ib.eye{width:24px;height:24px;opacity:.55}', '.ib.eye{width:24px;height:24px;opacity:.8}');
frameSrcFix('af2-seq-frame', 'CT6 label eye at rest', '.ib.vis{width:24px;height:24px;vertical-align:middle;margin-left:4px;opacity:.5}', '.ib.vis{width:24px;height:24px;vertical-align:middle;margin-left:4px;opacity:.8}');
frameSrcFix('af2-seq-frame', 'CT6 row eye on focus', 'tr:hover .ib.eye{opacity:1}', 'tr:hover .ib.eye,tr:focus-within .ib.eye{opacity:1}');
frameSrcFix('af2-seq-frame', 'CT6 label eye on focus', 'tr:hover .ib.vis{opacity:1}', 'tr:hover .ib.vis,tr:focus-within .ib.vis{opacity:1}');
