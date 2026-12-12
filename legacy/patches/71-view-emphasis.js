/**
 * @patch AD2
 * @title 兩種檢視確實不同：功能檢視強調訊號線並隱藏數值，電源檢視強調電源線並顯示數值；另一種線淡化保留，匯出跟著目前檢視；「同時顯示電源與功能」開啟時都不淡化、數值都顯示（VB1）
 * @layer engine
 */
// After each drawEdges the wires and their labels of the kind the view does not stress are faded with
// inline styles, so an exported image (which copies these elements) looks the same. The value bands on
// blocks are hidden in the function view with a body class; export reads only visible text.
// Nothing is faded when the diagram has no wire of the stressed kind, or no other wire.
// VB1: with model.afViewBoth (the "show power and function together" switch) nothing is faded and the values show in both views.
const STRESS={function:k=>k!=='power',power:k=>k==='power'};
function viewEmphasis(){const on=blockDesign(),view=on?designMode():null,both=on&&!!model.afViewBoth,stress=both?null:STRESS[view];document.body.classList.toggle('v2f-view-fn',view==='function'&&!both);document.body.classList.toggle('v2f-view-pw',view==='power'&&!both);document.body.classList.toggle('v2f-view-both',both);
 const kinds=model.edges.map(e=>e.kind),fade=!!stress&&kinds.some(k=>stress(k))&&kinds.some(k=>!stress(k)),faded=new Set();
 const paths=[...document.querySelectorAll('#edges path.wire')];
 model.edges.forEach((e,i)=>{const p=paths[i];if(!p)return;const dim=fade&&!stress(e.kind);p.dataset.kind=e.kind;if(dim)faded.add(e.id);p.style.opacity=dim?'.3':'';p.style.strokeDasharray=dim?'6 4':''});
 // CT4: a faded wire's name stays readable: hint-ink (4.6:1) instead of the wire colour at 35 % (about 1.9:1); the wire
 // itself stays faded and dashed. The wire colour is kept on the label and put back when the view stresses it again.
 for(const l of document.querySelectorAll('#edges .netlabel[data-edge-id]')){const dim=faded.has(l.dataset.edgeId);l.style.opacity='';
  // (inline !important: the label colour comes from a `.netlabel{fill:…!important}` rule)
  if(dim){if(l.dataset.afFill===undefined)l.dataset.afFill=l.style.fill;l.style.setProperty('fill','#607386','important')}else if(l.dataset.afFill!==undefined){l.style.setProperty('fill',l.dataset.afFill);delete l.dataset.afFill}}
 for(const a of document.querySelectorAll('#edges .wire-arrow,#edges marker'))void a; // arrowheads follow the wire's own colour
}
afDrawPost.push(function viewEmphasisStep(r){viewEmphasis();return r});
{const css=document.createElement('style');css.textContent='body.v2f-view-fn #blocks .block .block-metrics{display:none!important}';document.head.append(css)}
window.afViewEmphasis=viewEmphasis;
