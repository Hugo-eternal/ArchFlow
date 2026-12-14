/**
 * @patch CT5
 * @title 上電時序圖面的小字對比：軌名下方電壓／上升時間、壓縮區段「≈ N ms」、「運作中」#7A8694（3.57:1）→ muted-ink #5F6C77；「可能回落」不再 80% 透明
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* CT5 (design review 2026-12-11): the power-sequence chart drew its secondary SVG text in #7A8694 (3.57:1 on white) at
 * 10.5–11 px, and the "may drop" note at 80 % opacity. These are the lines that carry values (12 V · tr 2 ms, the
 * compressed time), so they use DESIGN.md's muted-ink #5F6C77 (about 5.4:1); "may drop" keeps its signal colour at full
 * opacity. Arrows, dots and dashed guides keep #7A8694: they are not text. The chart is in the shell's srcdoc source, so
 * the fix is applied as the frame is inserted (FRAME_SRC_FIXES, as AC2 in 49b); the export draws the same SVG. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  frameSrcFix('af2-seq-frame', 'CT5 rail subtitle', 'fontSize:R(11),fill:"#7A8694",children:Ld(p5(y,a)', 'fontSize:R(11),fill:"#5F6C77",children:Ld(p5(y,a)');
  frameSrcFix('af2-seq-frame', 'CT5 compressed note', U('fontSize:R(10.5),fill:"#7A8694",children:["≈ "'), U('fontSize:R(10.5),fill:"#5F6C77",children:["≈ "'));
  frameSrcFix('af2-seq-frame', 'CT5 running label', U('fontSize:R(10.5),fill:"#7A8694",children:c("運作中","running")'), U('fontSize:R(10.5),fill:"#5F6C77",children:c("運作中","running")'));
  frameSrcFix('af2-seq-frame', 'CT5 may drop opacity', 'fill:B,fillOpacity:".8",stroke:"#FFFFFF"', 'fill:B,stroke:"#FFFFFF"');
}
