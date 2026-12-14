/**
 * @patch PQ9
 * @title 上電時序：時間顯示到 0.001 ms（微秒）；雙擊標籤只改名稱時不再改到延遲；方向鍵不捨掉微秒；複製時序表的負電壓用「−」
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ9 (power-sequence audit 2026-12-14; user 2026-12-14: A, stay in ms with up to 3 decimals): times were rounded to
 * 0.01 ms, so 0.004 ms showed as 0 on the labels, in the table and in 複製時序表; renaming a step in its popover (double
 * click on the label) wrote the shown 0 back into the delay; ← → rounded too. The display (et) and the arrow keys now
 * keep 0.001 ms; the popover writes the delay only when its value was changed; 複製時序表 writes a negative voltage with
 * the same 「−」 as the screen (Lr), not the ASCII 「-7」. */
frameSrcFix('af2-seq-frame', 'PQ9 times shown to 0.001 ms',
  'let a=Math.round(Ht(t)*100)/100;return String(a)', 'let a=Math.round(Ht(t)*1e3)/1e3;return String(a)');
frameSrcFix('af2-seq-frame', 'PQ9 arrow keys keep 0.001 ms',
  'Math.round((Ht(dt[n].delay)+F)*100)/100', 'Math.round((Ht(dt[n].delay)+F)*1e3)/1e3');
frameSrcFix('af2-seq-frame', 'PQ9 popover writes the delay only when it changed',
  'Number.isFinite(j)&&(U.delay=Math.round(j*100)/100)',
  'Number.isFinite(j)&&Math.round(j*1e3)!==Math.round(Math.max(0,Ht(U.delay))*1e3)&&(U.delay=Math.round(j*1e3)/1e3)');
frameSrcFix('af2-seq-frame', 'PQ9 copied table: held row voltage with the screen minus',
  'd.kind==="rail"?d.v:"",He(d,u.hold)', 'd.kind==="rail"?Lr(d.v):"",He(d,u.hold)');
frameSrcFix('af2-seq-frame', 'PQ9 copied table: voltage with the screen minus',
  'd.kind==="rail"?d.v:"",u.after?', 'd.kind==="rail"?Lr(d.v):"",u.after?');
