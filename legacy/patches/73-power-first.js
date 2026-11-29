/**
 * @patch AD7
 * @title 電源檢視選取方塊時，屬性面板的「電源設定」排在最上方
 * @layer shell
 * @anchor selected #inspector > .af2-arranged-mark
 * @anchor selected #inspector > details
 */
// The shell arranges the block panel once per render (Basic, Voltage badge, Text, Power, I/O, Appearance,
// Position) and marks it with .af2-arranged-mark, so it never re-orders a marked panel. After that mark
// appears, in the power view the Power group moves in front of the first group. Idempotent: nothing moves
// when it is already first, so the observer does not trigger itself (moving the other groups also
// keeps focus in a Power field while typing). Open/closed state stays the shell's
// (Power is open by default; a group the user closed stays closed).
function powerGroupFirst(){const ins=document.getElementById('inspector');
 if(!ins||!blockDesign()||designMode()!=='power'||selection?.type!=='node'||!ins.querySelector(':scope > .af2-arranged-mark'))return false;
 const groups=[...ins.querySelectorAll(':scope > details.pd-group, :scope > details.fb-group')];
 const p=groups.find(g=>/^(電源設定|Power)/i.test(g.querySelector(':scope > summary')?.textContent.trim()||''));
 if(!p||groups[0]===p)return false;
 p.after(...groups.slice(0,groups.indexOf(p)));p.classList.add('v2f-power-first');return true}  // move the groups above it, not the group itself: a focused field in it keeps focus
{const ins=document.getElementById('inspector');if(ins)new MutationObserver(powerGroupFirst).observe(ins,{childList:true})}
window.afPowerFirst=powerGroupFirst;
