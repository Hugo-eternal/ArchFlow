/**
 * @patch FQ4
 * @title 流程圖：新步驟、連線與分欄的 id 不再和圖上已有的 id 相同（原本可能撞到，改名或刪除時兩個一起動）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ4 (flowchart audit 2026-12-14): the editor made ids from a counter that starts at Date.now() % 100000 in each
 * session (n + base 36) and never looked at the chart. A file saved in one session and reopened later in the same
 * 100-second window gave new steps the ids of old ones (n1, n2 …); pasting into a chart with ids n0–n2 did the same.
 * Steps with one id were renamed, moved and deleted together; two links with one id drew as one. The counter now
 * skips any id the chart already uses (steps, links, columns). Duplicate ids in an opened file are FQ7. */
frameSrcFix('af2-flow-frame', 'FQ4 new ids skip the ids in use',
  'jr=t=>t+(++Bf).toString(36),',
  'jr=t=>{let i,D=window.__flow?.doc?.(),U=D?new Set([...(D.nodes||[]),...(D.edges||[]),...(D.lanes||[])].map(o=>o.id)):null;do i=t+(++Bf).toString(36);while(U&&U.has(i));return i},');
