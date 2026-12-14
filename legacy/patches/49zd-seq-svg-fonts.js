/**
 * @patch PQ22
 * @title 上電時序：下載的 SVG 與架構圖一樣經過 afSvgFonts（內嵌字型，匯出視窗的設定）與 <title>；字型清單補上 PingFang TC
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ22 (power-sequence audit 2026-12-14): the power-sequence SVG named its fonts but did not carry them (the architecture
 * export does, AU5 afSvgFonts), so on a computer without Source Han Sans TC its widths changed; its font list also left
 * out PingFang TC (macOS), which the other designs name (SQ17). The download now goes through the app's afSvgDownload
 * (fonts when 「SVG 內嵌字型」 is on, the default, and the <title> 專案 - 設計 of AU14), and the list names PingFang TC
 * before Microsoft JhengHei. The PNG and the preview are unchanged. Builds on PQ7's control-character filter. */
frameSrcFix('af2-seq-frame', 'PQ22 SVG download through afSvgDownload',
  're(new Blob([new XMLSerializer().serializeToString(U.current).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f]/g,"")]',
  're(new Blob([(af2s=>window.parent.afSvgDownload?.(af2s)??af2s)(new XMLSerializer().serializeToString(U.current).replace(/[\\0-\\b\\v\\f\\x0e-\\x1f]/g,""))]');
frameSrcFix('af2-seq-frame', 'PQ22 font list names PingFang TC',
  'zo=\'"Source Han Sans TC","Noto Sans TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif\'',
  'zo=\'"Source Han Sans TC","Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",sans-serif\'');
