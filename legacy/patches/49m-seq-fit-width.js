/**
 * @patch PQ6
 * @title 上電時序：自動縮放不再有 0.5 px/ms 下限，長時序的圖面、適合寬度與匯出都放得進寬度
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ6 (power-sequence audit 2026-12-14): the automatic scale (Zs) was at least 0.5 px/ms, so a sequence longer than
 * the width allowed (two 5000 ms delays with 壓縮長間隔 off; 60 steps 20 ms apart) was wider than the page: the Word
 * export put a 5250 px chart in a 760 px frame and the last rows fell outside, and 適合寬度 on screen did not fit
 * either. Without a manual zoom the scale is now whatever fits (floor 1e-6 px/ms, only to stay positive); the axis
 * labels come from the steps and drop the ones closer than 38 px, so a small scale draws no more of them. Zooming out
 * by hand stops at the fitted scale when it is below 0.5 px/ms (the old floor stays for larger ones), so that a zoom
 * out from a fitted long sequence does not jump to a wider chart. */
frameSrcFix('af2-seq-frame', 'PQ6 fit without the 0.5 px/ms floor',
  'return Math.max(.5,Math.min(400,(a-i)/o))',
  'return Math.max(1e-6,Math.min(400,(a-i)/o))');
frameSrcFix('af2-seq-frame', 'PQ6 zoom out stops at the fitted scale',
  'Math.max(.5,Math.min(400,(H??Pt.current)*w))',
  'Math.max(Math.min(.5,Pt.current),Math.min(400,(H??Pt.current)*w))');
