/**
 * @patch FQ11
 * @title 流程圖：視窗寬度 1100 px 以下時，右側面板的按鈕（分欄、附加圖片、複製、刪除、反轉方向、重新繞線…）保留文字，不再變成沒有名稱的圖示
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ11 (flowchart audit 2026-12-14): at 1100 px or less the editor hid the text of every .fl-btn to save room in the
 * toolbar; the toolbar buttons have a title, but the seven buttons in the 250 px side panel (依負責單位分欄, 附加圖片…,
 * 複製一份, 刪除; on a link 反轉方向, 重新繞線, 刪除) have none, so they became unnamed icons for a screen reader and
 * gave no hint on hover. The panel has the room: only the top rows' buttons drop their text now. */
frameSrcFix('af2-flow-frame', 'FQ11 only the toolbar drops its text',
  '.fl-hint{display:none}.fl-btn span{display:none}',
  '.fl-hint{display:none}.fl-top .fl-btn span,.fl-bar .fl-btn span{display:none}');
