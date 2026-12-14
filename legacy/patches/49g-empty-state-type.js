/**
 * @patch VS31
 * @title 流程圖與上電時序的空白畫面：標題 18 px（流程圖 17 px 不在字級表；上電時序 15 px 標題比下面 16 px 的說明還小），說明 13 px
 * @layer shell
 * @anchor editor .layout
 * @anchor sequence #af2-seq-frame
 * @anchor flow #af2-flow-frame
 */
/* VS31 empty-state review (2026-12-11, a blank design of each of the five types): the architecture and schedule
 * editors greet a blank design with an 18 px title over a 12 px note; the flowchart's title was 17 px (off the type
 * scale), and the power sequence had its hierarchy upside down: a 15 px bold title over a note that inherited the
 * page's 16 px. Their stylesheets are in the shell's srcdoc source, so they are fixed as the frame is inserted (as
 * VS23, 49e): 18 px titles, and a 13 px note for the power sequence. */
frameSrcFix('af2-flow-frame', 'VS31 empty title 18', '.fl-empty b{font-size:17px}', '.fl-empty b{font-size:18px}');
frameSrcFix('af2-seq-frame', 'VS31 empty title over note', '.tl-empty strong{color:var(--text);font-size:15px}',
  '.tl-empty strong{color:var(--text);font-size:18px}.tl-empty span{font-size:13px;line-height:1.6}');
