/**
 * @patch PQ25
 * @title 上電時序：匯出檔名與架構圖一致（「專案 - 設計（上電時序）.svg」）；下載後匯出視窗保持開啟
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ25 (power-sequence audit 2026-12-14; user 2026-12-14: A): the editor named its files
 * 「入門 MCU 系統_上電時序_Word_A4 頁寬.svg」: no project name, 「上電時序_上電時序」 for a blank design, and "Word _ A4" in
 * English; the export dialog closed after the download, where the architecture export stays open. The name now comes
 * from the engine's afDownloadBase (M7／B15: 專案 - 設計, characters file systems refuse replaced) with the view in
 * brackets, left out when the design is named after it; the dialog stays open after 下載 (the notice still says what was
 * downloaded). */
frameSrcFix('af2-seq-frame', 'PQ25 file name as the architecture export',
  'Vt=`${r.name}_${R}_${it.name}`',
  'Vt=window.parent.afDownloadBase?.(R===window.parent.currentDesign?.()?.name?"":R)??`${r.name}_${R}_${it.name}`');
frameSrcFix('af2-seq-frame', 'PQ25 the dialog stays open after a download',
  '`Downloaded ${g.toUpperCase()} (${it.name}).`)),a()}catch', '`Downloaded ${g.toUpperCase()} (${it.name}).`))}catch');
