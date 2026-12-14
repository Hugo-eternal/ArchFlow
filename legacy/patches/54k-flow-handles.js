/**
 * @patch FQ10
 * @title 流程圖：步驟某一側已有標了 Y／N 等標示的出線時，那一側不再顯示「＋」把手（原本把手蓋住標示，點標示卻新增了一步）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ10 (flowchart audit 2026-12-14): pointing at a step shows a 「＋」 on each side (a 29 px target) to add the next step
 * there. On a decision the bottom and right ones lay over the Y and N labels and the start of their links: a click on
 * Y to select that link added a step at the bottom of the chart instead, and the decision got a third exit. A side
 * where a labelled link already leaves (found from where its route starts) now has no 「＋」; the other sides keep
 * theirs, and an unlabelled exit (the usual next step) keeps it as before. */
frameSrcFix('af2-flow-frame', 'FQ10 no handle over a labelled exit',
  'J2&&!v&&["t","r","b","l"].map(l=>{let u=Uo(J2,l)',
  'J2&&!v&&(af2X=>["t","r","b","l"].filter(af2s=>!af2X.has(af2s)))(new Set(d.current.edges.filter(af2e=>af2e.from===J2.id&&af2e.label).map(af2e=>{let af2p=br.get(af2e.id)?.[0];return af2p?[["t",Math.abs(af2p.y-J2.y)],["b",Math.abs(af2p.y-J2.y-J2.h)],["l",Math.abs(af2p.x-J2.x)],["r",Math.abs(af2p.x-J2.x-J2.w)]].sort((af2a,af2b)=>af2a[1]-af2b[1])[0][0]:null}))).map(l=>{let u=Uo(J2,l)');
