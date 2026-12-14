/**
 * @patch VS11
 * @title 上電時序表在窄視窗時名稱、類型、觸發條件與數值欄不再被壓到截字（最小 136／156（PQ17）／232／68 px；表格本來就會橫向捲動）
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* VS10 form-control scan (2026-12-10): at a 1024 px window the power-sequence table (auto layout, 1180 px wide, scrolls
 * sideways) squeezed its preferred widths and cut 「控制訊號 ↑」 / "Signal ↑" (type, 88 px), "Peripheral enable" (name) and
 * "12 V input in regulation (PG)" (starts after), and in English the number columns (46–57 px) cut 3.3, 1.8 and 1.5. Minimum widths keep them whole; the table only scrolls a little
 * further. The editor's stylesheet is in the shell's srcdoc source, so it is fixed as the frame is inserted (as 49b).
 * PQ17 (power-sequence audit 2026-12-14): 118 px still cut the longest type, 「控制訊號 ↑ 可回落」 (122 px in its select) at
 * 1366 and "Signal ↑ may drop" at 1440 (110–114 px of text, 8 px padding and about 20 px for the menu arrow); the
 * type column is now 156 px and keeps it (the select is about 12 px narrower than the column). */
frameSrcFix('af2-seq-frame', 'VS11 table column minimums', '.c-name{width:200px}.c-kind{width:140px}.c-after{width:310px}',
  '.c-name{width:200px;min-width:136px}.c-kind{width:156px;min-width:156px}.c-after{width:310px;min-width:232px}.c-num{min-width:68px}');
