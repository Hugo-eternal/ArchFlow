/**
 * @patch E7
 * @title 元件庫面板不超出視窗：清單區可捲動，搜尋列固定在上方
 * @layer shell
 * @anchor editor [data-cmd="parts"]
 */
// The shell's parts panel (.af2-parts, position:fixed) grew past the bottom of the window with no scrollbar.
// CSS keeps it inside the window (its top comes from --v2f-parts-top, kept up to date when it opens, moves
// or the window resizes) and lets the grid scroll. The shell's React nodes are not touched.
function partsTop(){const p=document.querySelector('.af2-parts');if(!p)return;const t=Math.max(0,Math.round(p.offsetTop));/* AQ30: offsetTop, not the box: the opening animation moves the box, and it is no longer measured again later */if(p.style.getPropertyValue('--v2f-parts-top')!==t+'px')p.style.setProperty('--v2f-parts-top',t+'px')}
/* AQ30: the observer used to watch every style change in the whole document, so a drag or a pan ran this some 350 times
   in a few seconds (1,200 with the panel open, each forcing a layout). Now added / removed elements only say whether the
   panel is there (one query, no layout; styles of the canvas no longer count), and only the panel's own style is watched. */
let partsSeen=null;const partsStyle=new MutationObserver(partsTop);
function partsWatch(){const p=document.querySelector('.af2-parts');if(p===partsSeen)return;partsStyle.disconnect();if(p)partsStyle.observe(p,{attributes:true,attributeFilter:['style']});partsSeen=p;partsTop()}
new MutationObserver(partsWatch).observe(document.body,{childList:true,subtree:true});partsWatch();
window.addEventListener('resize',partsTop);
{const css=document.createElement('style');css.textContent='.af2-parts{max-height:calc(100vh - var(--v2f-parts-top,96px) - 12px)}.af2-parts>.af2-parts-search{flex:none}.af2-parts>.af2-parts-grid{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}';document.head.append(css)}
window.afPartsScroll=partsTop;window.afPartsWatch=partsWatch;
