/**
 * @patch S1
 * @title 多選時，屬性面板標題顯示「多選／已選取 N 個方塊」而不是「未選取」
 * @layer shell
 * @anchor editor .af2-insp-head .af2-insp-title
 */
// CSS only: a body class switches the shell's own title spans off and shows the text from CSS
// variables, so the React nodes are never touched (the shell can re-render them at any time).
function syncMultiHead(){const n=blockDesign()&&!selection&&!window.afFrames?.selected?.()?multiIds().length:0,on=n>1,b=document.body;
 b.classList.toggle('v2f-multi-head',on);
 if(on){b.style.setProperty('--v2f-head-kind',JSON.stringify(tr('多選','Multiple')));b.style.setProperty('--v2f-head-name',JSON.stringify(tr('已選取 '+n+' 個方塊','Selected '+n+' blocks')))}}
if(typeof afSettle==='function')afSettle(1060,syncMultiHead);
afRenderLayers[afRenderLayers.length]=function multiHeadLayer(next,...a){const r=next(...a);syncMultiHead();return r};
{const css=document.createElement('style');css.textContent='body.v2f-multi-head .af2-insp-title>span,body.v2f-multi-head .af2-insp-title>strong{display:none!important}body.v2f-multi-head .af2-insp-title::before{content:var(--v2f-head-kind);font-size:11.5px;color:var(--af-faint);font-weight:600}body.v2f-multi-head .af2-insp-title::after{content:var(--v2f-head-name);font-size:14.5px;font-weight:650;color:var(--af-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';document.head.append(css)}
window.afMultiHead=syncMultiHead;
