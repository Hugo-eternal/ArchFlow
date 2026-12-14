/**
 * @patch AD1c
 * @title 畫布左上角的線路圖例：只列出圖上用到的類型（電源、訊號、匯流排、時脈）
 * @layer engine
 */
// Kept outside #world, so it does not move with the camera and is not part of exported images.
const LEGEND_KINDS=[['power','電源','Power'],['signal','訊號','Signal'],['bus','匯流排','Bus'],['clock','時脈','Clock']];
function wireLegend(){const v=document.getElementById('view');if(!v)return;let lg=document.getElementById('v2fLegend');const used=blockDesign()?new Set(model.edges.map(e=>e.kind)):new Set(),list=LEGEND_KINDS.filter(([k])=>used.has(k));
 if(list.length<2){lg?.remove();return}
 const sig=list.map(x=>x[0]+styles[x[0]].color+'/'+styles[x[0]].width).join(',')+document.documentElement.lang;
 /* W1: colours (and the widths the keys are drawn with) are part of the signature. AQ29: this check was glued to the end of the comment above and never ran, so
    the legend was rebuilt on every draw */
 if(lg&&lg.dataset.sig===sig)return;
 if(!lg){lg=document.createElement('div');lg.id='v2fLegend';lg.className='v2f-legend';lg.setAttribute('aria-label',tr('線路圖例','Wire legend'));v.append(lg)}
 lg.dataset.sig=sig;lg.replaceChildren(...list.map(([k,zh,en])=>{const s=document.createElement('span');const i=document.createElement('i');i.style.background=styles[k].color;i.style.height=Math.max(2,Math.round(styles[k].width))+'px';s.append(i,document.createTextNode(tr(zh,en)));return s}))}
afDrawPost.push(function wireLegendStep(r){wireLegend();return r}); // drawEdges runs on every render and after a wire is drawn
{const css=document.createElement('style');css.textContent='.v2f-legend{position:absolute;left:14px;top:12px;z-index:20;display:flex;gap:12px;align-items:center;padding:6px 10px;background:rgba(255,255,255,.92);border:1px solid #D5DEE7;border-radius:7px;font-size:12px;color:#2F4558;pointer-events:none;box-shadow:0 1px 4px rgba(20,32,44,.06)}.v2f-legend span{display:inline-flex;align-items:center;gap:6px}.v2f-legend i{display:inline-block;width:20px;border-radius:2px}';document.head.append(css)}
window.afWireLegend=wireLegend;
