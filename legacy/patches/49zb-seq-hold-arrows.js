/**
 * @patch PQ20
 * @title 上電時序：「維持 H／L」的列按 ← → 不再改到看不見的延遲
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* PQ20 (power-sequence audit 2026-12-14): ← → on a row that stays H／L changed its delay, which such a row does not use:
 * nothing moved on screen, an undo step was added, and the time showed up only once the row got a trigger again. The
 * arrow keys now leave such a row alone (its delay cell is disabled for the same reason). Extends PQ12's condition. */
frameSrcFix('af2-seq-frame', 'PQ20 arrows skip rows that stay H or L',
  '!O&&!af2W&&l&&(H.key==="ArrowLeft"||H.key==="ArrowRight")',
  '!O&&!af2W&&l&&!t.rails.find(af2r=>af2r.id===l)?.[n]?.hold&&(H.key==="ArrowLeft"||H.key==="ArrowRight")');
