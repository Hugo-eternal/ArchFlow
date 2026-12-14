/**
 * @patch PQ21
 * @title 上電時序：最後一個事件後的補白不再被畫成壓縮區、不再標「≈ 30 ms」
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ21 (power-sequence audit 2026-12-14): the axis ends with a padding after the last event (8 % of the total, 4–30 ms).
 * With 壓縮長間隔 on and a total past about 312 ms that padding is longer than the 25 ms threshold, so it was drawn as
 * a compressed gap labelled 「≈ 30 ms」 although nothing happens there. The last segment (the padding) is never
 * compressed now. */
frameSrcFix('af2-seq-frame', 'PQ21 the end padding is not a compressed gap',
  'x=v-g,B=r&&x>e,D=B?e*.45*a+26:x*a', 'x=v-g,B=r&&x>e&&f<i.length-2,D=B?e*.45*a+26:x*a');
