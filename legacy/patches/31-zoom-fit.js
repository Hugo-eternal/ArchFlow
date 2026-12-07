/**
 * @patch DS3
 * @title 「適合畫面」從工具列移到右下縮放控制（− 87% ＋ ⛶）；F 鍵不變
 * @layer shell
 * @anchor editor .zoomtools
 */
/* DS3: the shell toolbar's "Fit to screen" sits with the other zoom controls instead. The shell button is only hidden
 * (CSS), so its keyboard shortcut (F), command palette entry and context menu item keep working; the new button runs
 * the same hidden V1 #fit button the shell clicks. */
function zoomFitButton(){const z=document.querySelector('.zoomtools');if(!z||z.querySelector('#v2fZoomFit'))return;
 const b=document.createElement('button');b.type='button';b.id='v2fZoomFit';b.setAttribute('aria-label',tr('適合畫面','Fit to screen'));b.title=tr('適合畫面（F）','Fit to screen (F)');
 b.innerHTML='<svg stroke="currentColor" fill="none" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="15" height="15"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/></svg>';
 b.addEventListener('click',()=>document.getElementById('fit')?.click());z.append(b)}
{const css=document.createElement('style');css.textContent='.af2-cmdbar .af2-tool[data-cmd="fit"]{display:none!important}.af2-cmdbar .af2-group[data-group="view"]:not(:has(>:not([data-cmd="fit"]))){display:none!important}'+
 '.zoomtools #v2fZoomFit{display:inline-flex;align-items:center;justify-content:center}';document.head.append(css)}
zoomFitButton();
window.afZoomFit={button:()=>document.getElementById('v2fZoomFit')};
