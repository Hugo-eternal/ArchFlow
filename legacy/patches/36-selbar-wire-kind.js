/**
 * @patch AD1b
 * @title 選取線路時，浮動快捷列加一個「線路類型」按鈕（訊號 → 電源 → 匯流排）
 * @layer shell
 * @anchor selected .af2-selbar
 */
// The shell builds the bar for the selection; with a wire selected one button is added after "名稱",
// in the bar's own style. It shows the wire's kind and cycles it (window.afSetWireKind, the same as the
// properties panel). Rebuilt when the shell re-renders the bar or the selection changes.
const KIND_NAMES={signal:['訊號','Signal'],power:['電源','Power'],bus:['匯流排','Bus']},KIND_NEXT={signal:'power',power:'bus',bus:'signal'};
function kindButton(){const bar=document.querySelector('.af2-selbar');if(!bar)return;const e=selection?.type==='edge'&&blockDesign()?model.edges.find(x=>x.id===selection.id):null;let b=bar.querySelector('.v2f-sb-kind');
 if(!e){b?.remove();return}
 const k=KIND_NAMES[e.kind]?e.kind:'signal',label=tr(...KIND_NAMES[k]),tip=tr('線路類型：'+label+'（按一下切換）','Wire type: '+label+' (click to change)');
 if(b&&b.dataset.kind===k&&b.dataset.edge===e.id)return;
 if(!b){b=document.createElement('button');b.type='button';b.className='af2-sb-btn has-label v2f-sb-kind';b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();const id=b.dataset.edge,cur=model.edges.find(x=>x.id===id)?.kind;window.afSetWireKind?.(id,KIND_NEXT[cur]||'power');requestAnimationFrame(kindButton)});(bar.querySelector('.af2-sb-btn.has-label')||bar.firstElementChild)?.after(b)}
 b.dataset.kind=k;b.dataset.edge=e.id;b.setAttribute('aria-label',tip);b.dataset.tip=tip;b.innerHTML='<i class="v2f-sb-kind-mark" aria-hidden="true"></i><span></span>';b.querySelector('span').textContent=label;b.querySelector('i').style.background=styles[k]?.color||'#334e70'}
new MutationObserver(()=>requestAnimationFrame(kindButton)).observe(document.body,{childList:true,subtree:true});
if(typeof afSettle==='function')afSettle(1070,kindButton);
{const css=document.createElement('style');css.textContent='.v2f-sb-kind-mark{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:middle}';document.head.append(css)}
