/**
 * @patch U2
 * @title 首次提示卡在第一次操作畫布後收成左下角「操作提示」小按鈕，不再蓋住圖面；按小按鈕展開，× 仍為永久關閉
 * @layer shell
 * @anchor tips .af2-tips
 * @anchor tips .af2-tips-head
 */
// The shell's first-run card (.af2-tips, 330 px wide) sat over the bottom-left of the canvas through the whole
// first session, covering blocks, wires and the context menu, until 知道了 was pressed. Its React state is
// not touched: a class collapses it to a small pill once the canvas is used (pointer down in #view), the pill
// opens it again, and the card's own × still hides it for good (archflow-v2-tips-seen).
let tipsMini=false;
function tipsSync(){
 const card=document.querySelector('.af2-tips');if(!card)return;
 if(card.classList.contains('v2f-tips-mini')!==tipsMini)card.classList.toggle('v2f-tips-mini',tipsMini);
 let pill=card.querySelector(':scope>.v2f-tips-pill');
 if(!pill){pill=document.createElement('button');pill.type='button';pill.className='af2-btn quiet v2f-tips-pill';pill.onclick=e=>{e.stopPropagation();tipsMini=false;tipsSync();card.querySelector('.af2-tips-head button')?.focus()};card.prepend(pill)}
 const label=tr('操作提示','Tips');if(pill.textContent!==label){pill.textContent=label;pill.setAttribute('aria-label',tr('顯示操作提示','Show tips'))}
}
function tipsCollapse(){if(tipsMini)return;tipsMini=true;tipsSync()}
window.addEventListener('pointerdown',e=>{if(document.querySelector('.af2-tips')&&document.getElementById('view')?.contains(e.target))tipsCollapse()},true);
new MutationObserver(tipsSync).observe(document.body,{childList:true,subtree:true});
{const css=document.createElement('style');css.textContent='.af2-tips .af2-link{min-height:24px;display:inline-flex;align-items:center}/* AU12 */.af2-tips:not(.v2f-tips-mini)>.v2f-tips-pill{display:none!important}.af2-tips.v2f-tips-mini{width:auto;padding:3px;border-radius:999px}.af2-tips.v2f-tips-mini>:not(.v2f-tips-pill){display:none!important}.af2-tips .v2f-tips-pill{height:28px!important;border-radius:999px!important;padding:0 12px!important;color:var(--af-text)!important}body:has(.af2-tips.v2f-tips-mini) #view::after{left:150px!important}.af2-tips .v2f-tips-pill::before{content:"?";display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;border:1.5px solid currentColor;font:700 10px/1 var(--af-ui);margin-right:2px}';document.head.append(css)}
window.afTips={collapse:tipsCollapse,expand:()=>{tipsMini=false;tipsSync()},collapsed:()=>tipsMini};
