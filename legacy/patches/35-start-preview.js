/**
 * @patch S5
 * @title 起始畫面「架構圖設計」的預覽：同一張圖在功能檢視與電源檢視之間交替，一眼看出兩種檢視
 * @layer shell
 * @anchor start .af2-board .af2-board-stage
 * @anchor start .af2-board figcaption
 */
// The shell draws a fixed preview per design type in .af2-board-stage (React, remounted when the type
// changes). For the merged architecture design (projectType=function) its picture is hidden with a class
// and this SVG is shown instead; other types keep the shell's own preview.
function dualPreviewSvg(){const NS='http://www.w3.org/2000/svg',fn=tr('功能檢視','Function view'),pw=tr('電源檢視','Power view');
 const B=[['in',14,150,96,64,tr('電源輸入','Power input'),tr('車用電池','Vehicle battery'),'12 V · 3 A','#5B6876'],['buck',150,62,112,64,'HV Buck',tr('降壓轉換','Step-down'),'5 V · 2 A · 92%','#9A6A26'],['ldo',150,238,112,64,'HV LDO',tr('常時電源','Always-on'),'3.3 V · 0.1 A','#9A6A26'],['pmic',302,62,100,64,'PMIC',tr('面板偏壓','Panel bias'),'AVDD / AVEE','#9A6A26'],['mcu',302,238,100,64,'MCU',tr('系統控制','Control'),'3.3 V · 0.1 A','#2B5C8A'],['lcd',438,62,80,240,tr('LCD 面板','LCD panel'),tr('顯示','Display'),'VGH / VGL','#2E6E62']];
 const W=[['M110 182H130V94H150','VBAT','12 V',130,138],['M110 182H130V270H150','VBAT','12 V',130,230],['M262 94H302','5V0','5 V',282,88],['M262 270H302','3V3','3.3 V',282,264],['M402 94H438','BIAS','AVDD',420,88],['M402 270H438','LVDS','',420,264]];
 const blk=(b,view)=>{const[id,x,y,w,h,t,sub,met,acc]=b,band=view==='pw'&&met;return `<g class="v2f-pv-b"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" class="v2f-pv-body"/><rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="${acc}"/><text x="${x+w/2}" y="${y+(band?26:30)}" class="v2f-pv-title" text-anchor="middle">${t}</text>`+(band?`<rect x="${x+6}" y="${y+h-24}" width="${w-12}" height="17" rx="3" class="v2f-pv-band"/><text x="${x+w/2}" y="${y+h-12}" class="v2f-pv-met" text-anchor="middle">${met}</text>`:`<text x="${x+w/2}" y="${y+48}" class="v2f-pv-sub" text-anchor="middle">${sub}</text>`)+'</g>'};
 const wire=(w,view)=>{const[d,net,volt,lx,ly]=w,label=view==='pw'?(volt||net):net,power=view==='pw'&&!!volt;return `<path d="${d}" class="v2f-pv-wire${power?' is-power':''}"/>`+(label?`<text x="${lx}" y="${ly}" class="v2f-pv-label${power?' is-power':''}" text-anchor="middle">${label}</text>`:'')};
 const layer=view=>`<g class="v2f-pv-${view}">${W.map(w=>wire(w,view)).join('')}${B.map(b=>blk(b,view)).join('')}</g>`;
 const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 530 360');svg.setAttribute('class','af2-schematic v2f-pv'); // the shell's class gives the stage its sizesvg.setAttribute('role','img');svg.setAttribute('aria-label',tr('同一張架構圖的功能檢視與電源檢視','The same architecture diagram in the function view and the power view'));
 svg.innerHTML=`<g class="v2f-pv-pills"><rect x="155" y="8" width="220" height="30" rx="15" class="v2f-pv-track"/><rect x="159" y="12" width="104" height="22" rx="11" class="v2f-pv-thumb"/><text x="211" y="27" class="v2f-pv-pill v2f-pv-pill-fn" text-anchor="middle">${fn}</text><text x="319" y="27" class="v2f-pv-pill v2f-pv-pill-pw" text-anchor="middle">${pw}</text></g><g transform="translate(0 6)">${layer('fn')}${layer('pw')}</g><text x="265" y="352" class="v2f-pv-note" text-anchor="middle">${tr('同一張圖：切換檢視不會改變方塊與線路（Shift＋V）','One diagram: switching views keeps blocks and wires (Shift+V)')}</text>`;
 return svg}
function syncStartPreview(){const stage=document.querySelector('.af2-board .af2-board-stage');if(!stage)return;const type=document.querySelector('#startScreen [name=projectType]:checked')?.value,on=type==='function'&&!document.getElementById('startScreen')?.hidden;
 const mine=stage.querySelector(':scope > svg.v2f-pv');stage.classList.toggle('v2f-dual',on);if(!on){mine?.remove();return}if(!mine)stage.append(dualPreviewSvg())}
new MutationObserver(()=>requestAnimationFrame(syncStartPreview)).observe(document.body,{childList:true,subtree:true});
document.addEventListener('change',ev=>{if(ev.target?.name==='projectType')requestAnimationFrame(syncStartPreview)},true);
{const css=document.createElement('style');css.textContent=`.af2-board-stage.v2f-dual>svg:not(.v2f-pv){display:none!important}
svg.v2f-pv{font-family:var(--af-ui,inherit)}
.v2f-pv-body{fill:#fff;stroke:#C8D3DD;stroke-width:1}.v2f-pv-title{font-size:12.5px;font-weight:650;fill:#1C2733}.v2f-pv-sub{font-size:10.5px;fill:#5F6C77}
.v2f-pv-band{fill:#FBF4E8;stroke:#E6D3B0;stroke-width:.8}.v2f-pv-met{font-size:9.5px;font-weight:600;fill:#7A531B}
.v2f-pv-wire{fill:none;stroke:#44546A;stroke-width:1.6}.v2f-pv-wire.is-power{stroke:#9A6A26;stroke-width:2.2}
.v2f-pv-label{font-size:10px;font-weight:600;fill:#44546A;paint-order:stroke;stroke:#F6F8FA;stroke-width:4}.v2f-pv-label.is-power{fill:#7A531B}
.v2f-pv-track{fill:#EEF2F6}.v2f-pv-thumb{fill:#fff;stroke:#D5DEE7;stroke-width:.8}.v2f-pv-pill{font-size:11.5px;font-weight:600;fill:#5F6C77}
.v2f-pv-note{font-size:10.5px;fill:#74859d}
.v2f-pv-fn{animation:v2f-pv-a 7s ease-in-out infinite}.v2f-pv-pw{animation:v2f-pv-b 7s ease-in-out infinite}.v2f-pv-thumb{animation:v2f-pv-t 7s ease-in-out infinite}.v2f-pv-pill-fn{animation:v2f-pv-pa 7s ease-in-out infinite}.v2f-pv-pill-pw{animation:v2f-pv-pb 7s ease-in-out infinite}
@keyframes v2f-pv-a{0%,42%{opacity:1}50%,92%{opacity:0}100%{opacity:1}}@keyframes v2f-pv-b{0%,42%{opacity:0}50%,92%{opacity:1}100%{opacity:0}}
@keyframes v2f-pv-t{0%,42%{transform:translateX(0)}50%,92%{transform:translateX(108px)}100%{transform:translateX(0)}}
@keyframes v2f-pv-pa{0%,42%{fill:#14202C}50%,92%{fill:#8A99A8}100%{fill:#14202C}}@keyframes v2f-pv-pb{0%,42%{fill:#8A99A8}50%,92%{fill:#7A531B}100%{fill:#8A99A8}}
@media (prefers-reduced-motion:reduce){.v2f-pv-fn,.v2f-pv-pw,.v2f-pv-thumb,.v2f-pv-pill-fn,.v2f-pv-pill-pw{animation:none}.v2f-pv-pw{opacity:0}}`;document.head.append(css)}
window.afStartPreview={sync:syncStartPreview,svg:dualPreviewSvg};
