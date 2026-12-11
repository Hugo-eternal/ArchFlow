/**
 * @patch UX6
 * @title 流程圖插入或附在步驟上的圖片會跟著專案 JSON（與自動暫存）一起儲存，重新開啟時還在；編輯器裡「只在這次開啟期間保留」的說明改為「隨專案儲存」
 * @layer shell
 * @anchor editor .layout
 */
/* UX6 (critique 2026-12-08 F1): pictures pasted into a flowchart (Ctrl+V, 插入圖片, 附加圖片) lived only in the shell's
 * memory (parent.__afFlowImages): the project JSON kept their place and caption, and after reopening the step showed
 * 「這張附圖沒有保存」. The only warning was a toast and the status line.
 * Now the engine saves the pictures a flowchart uses with that design (projectData, L555: diagram.afFlowImages, data:
 * URLs as the shell already stores them, at most 1600 px) and puts them back when the project is opened (L558, data:
 * image/png|jpeg|gif|webp only). The editor's texts that said the opposite are changed here; the footer note
 * 「N 張圖片・只在本次開啟期間保留」 is no longer shown. Files from before keep showing 「這張附圖沒有保存」, now with the
 * reason (older files did not include pictures). The flowchart-only JSON from the export menu still has no pictures. */
const UX6_U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
const ux6 = (id, from, to) => frameSrcFix('af2-flow-frame', 'UX6 ' + id, UX6_U(from), UX6_U(to));
ux6('picture shape', 'zhD:"只在這次開啟期間保留，關掉頁面就消失，不會存進檔案",enD:"Kept only while this page is open; never saved to a file"',
  'zhD:"隨專案 JSON 一起儲存",enD:"Saved with the project JSON"');
ux6('attached toast', '圖片只在這次開啟期間保留。`,`Picture attached to “${Xo(H)}”. Click the badge at its top-right corner to view it. Pictures are kept only while this page is open.`',
  '圖片會隨專案一起儲存。`,`Picture attached to "${Xo(H)}". Click the badge at its top-right corner to view it. Pictures are saved with the project.`');
ux6('inserted toast', '"已插入圖片。圖片只在這次開啟期間保留，關掉頁面就會消失，不會存進檔案。","Picture added. It is kept only while this page is open and is never saved to a file."',
  '"已插入圖片，會隨專案 JSON 一起儲存。","Picture added; it is saved with the project JSON."');
ux6('status warning', 'u=Hr?r(`${Hr} 張圖片只在本次開啟期間保留，不會存進專案檔`,`${Hr} picture${Hr>1?"s":""} kept for this session only, not saved in the project`):"";',
  'u="";');
ux6('panel note', 'r("只在這次開啟期間保留，關掉頁面就消失，不會存進 JSON 或自動暫存。","Kept only while this page is open; never saved to JSON or autosave.")',
  'r("隨專案 JSON 一起儲存；大圖片會讓檔案變大。","Saved with the project JSON; large pictures make the file larger.")');
ux6('missing picture', 'r("這張附圖沒有保存（圖片只在開啟期間保留）。請重新放入。","This picture was not saved (pictures last only while the page is open). Add it again.")',
  'r("這張附圖沒有保存（舊版檔案不含圖片）。請重新放入。","This picture was not saved (older files do not include pictures). Add it again.")');
ux6('footer note', 'Hr>0&&(0,c.jsxs)("span",{className:"fl-imgnote"', '!1&&(0,c.jsxs)("span",{className:"fl-imgnote"');
window.afFlowImages = { count: () => { try { return parent.__afFlowImages?.size || 0; } catch { return 0; } } };
