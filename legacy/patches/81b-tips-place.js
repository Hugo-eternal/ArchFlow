/**
 * @patch CQ4
 * @title 首次提示卡不蓋住方塊：放在畫布左下、右上或右下（縮放控制上方）中沒有遮到圖的位置；三處都會遮到時直接收成「操作提示」小按鈕
 * @layer shell
 * @anchor tips .af2-tips
 */
/* CQ4: the shell pins the first-run card to the canvas' bottom-left corner (inline left / bottom), where it covered the
 * starter diagram's 電源 block at 1440 px and hid it completely at 1280 and 1024. The card keeps its React position;
 * this moves it with the CSS `translate` property (which the shell does not set) to the corner that covers no block,
 * wire label or diagram text, and collapses it to the U2 pill when every corner would. Re-placed when the view moves
 * (camera, window size). SD6 (時程設計評審 P2): the Gantt chart fills the view, so in the Gantt view every corner covers
 * it and the card collapses to the pill. */
function textRect(el){const r=document.createRange();r.selectNodeContents(el);const b=r.getBoundingClientRect();return b.width||b.height?b:el.getBoundingClientRect()}
function tipsObstacles(){return[...[...document.querySelectorAll('#view .block')].map(e=>[e.getBoundingClientRect(),1]),...[...document.querySelectorAll('#edges .netlabel')].map(e=>[e.getBoundingClientRect(),1]),
 ...[...document.querySelectorAll('#view .free-text')].map(e=>[textRect(e),1]),...[...document.querySelectorAll('html[data-af-gantt] #view > .v2f-gantt')].map(e=>[e.getBoundingClientRect(),1]),...[...document.querySelectorAll('#v2fLegend,.zoomtools')].filter(e=>e.getClientRects().length).map(e=>[e.getBoundingClientRect(),1])].filter(([r])=>r.width>0&&r.height>0)}
function tipsPlace(){const card=document.querySelector('.af2-tips'),v=document.getElementById('view')?.getBoundingClientRect();if(!card||!v||!v.width)return;
 if(card.classList.contains('v2f-tips-mini')){if(card.style.translate)card.style.translate='';return}
 const m=/(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(card.style.translate||''),tx=m?+m[1]:0,ty=m?+m[2]:0,r=card.getBoundingClientRect(),W=r.width,H=r.height,x0=r.left-tx,y0=r.top-ty;if(!W||!H)return;
 const zoom=document.querySelector('.zoomtools')?.getBoundingClientRect(),obs=tipsObstacles(),pad=16;
 const spots=[[x0,y0],[v.right-pad-W,v.top+pad],[v.right-pad-W,(zoom?.top||v.bottom)-12-H]].filter(([x,y])=>x>=v.left&&y>=v.top&&y+H<=v.bottom);
 const cover=([x,y])=>obs.reduce((s,[o])=>s+Math.max(0,Math.min(x+W,o.right)-Math.max(x,o.left))*Math.max(0,Math.min(y+H,o.bottom)-Math.max(y,o.top)),0);
 const best=spots.find(s=>cover(s)===0);
 if(!best){if(card.style.translate)card.style.translate='';window.afTips?.collapse();return}
 const next=Math.round(best[0]-x0)||Math.round(best[1]-y0)?`${Math.round(best[0]-x0)}px ${Math.round(best[1]-y0)}px`:'';if(card.style.translate!==next)card.style.translate=next}
let tipsQueued=false;const queueTipsPlace=()=>{if(tipsQueued)return;tipsQueued=true;requestAnimationFrame(()=>{tipsQueued=false;tipsPlace()})};
new MutationObserver(m=>{if(m.some(x=>x.target.nodeType===1&&x.target.closest?.('.af2-tips')&&x.attributeName==='style'))return;queueTipsPlace()}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
window.addEventListener('resize',queueTipsPlace);
window.afTipsPlace={place:tipsPlace,obstacles:tipsObstacles};
