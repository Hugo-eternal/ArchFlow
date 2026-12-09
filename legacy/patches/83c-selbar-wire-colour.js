/**
 * @patch CQ2
 * @title 線路的浮動選取列：9 個顏色點收成一顆「線路顏色」按鈕，點開才顯示色盤
 * @layer shell
 * @anchor selected .af2-selbar
 * @anchor selected .af2-sb-swatches
 */
/* CQ2: with a wire selected the bar showed nine colour dots next to the name, kind, reroute and delete buttons. Now one
 * button shows the wire's colour; clicking it opens the shell's own dots in the bar (aria-expanded), and picking a colour,
 * clicking outside the bar, Esc or another selection closes them. The dots stay the shell's (React is not touched): this
 * only adds the button before them and a data attribute on their group. */
let wireColourOpen=null; // edge id whose dots are shown
const wireDots=()=>document.querySelector('.af2-selbar .af2-sb-swatches:is([aria-label="線路顏色"],[aria-label="Wire colour"])');
function wireColourOf(e){return e.afLineFormat?.color||e.color||styles[e.kind||'signal']?.color||'#334e70'}
function wireColourButton(){const bar=document.querySelector('.af2-selbar');if(!bar)return;const dots=wireDots(),e=selection?.type==='edge'&&blockDesign()?model.edges.find(x=>x.id===selection.id):null;let b=bar.querySelector('.v2f-sb-colour');
 if(!e||!dots){b?.remove();wireColourOpen=null;return}
 if(wireColourOpen&&wireColourOpen!==e.id)wireColourOpen=null;
 if(!b){b=document.createElement('button');b.type='button';b.className='af2-sb-btn v2f-sb-colour';b.setAttribute('aria-haspopup','true');b.innerHTML='<i aria-hidden="true"></i>';
  b.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();wireColourOpen=wireColourOpen?null:selection?.id||null;wireColourButton();if(wireColourOpen)wireDots()?.querySelector('.af2-sb-sw[aria-pressed=true],.af2-sb-sw')?.focus()})}
 if(b.nextElementSibling!==dots)dots.before(b);
 const open=wireColourOpen===e.id,c=wireColourOf(e),label=tr('線路顏色','Wire colour');
 b.querySelector('i').style.background=c;b.setAttribute('aria-label',label);b.dataset.tip=label;b.setAttribute('aria-expanded',String(open));b.setAttribute('aria-pressed',String(open));
 if(open)dots.setAttribute('data-v2f-open','');else dots.removeAttribute('data-v2f-open')}
function closeWireColour(focus){if(!wireColourOpen)return;wireColourOpen=null;wireColourButton();if(focus)document.querySelector('.af2-selbar .v2f-sb-colour')?.focus()}
document.addEventListener('click',ev=>{if(ev.target.closest?.('.af2-selbar .af2-sb-swatches .af2-sb-sw')&&wireColourOpen)setTimeout(()=>closeWireColour(true),0)});
document.addEventListener('pointerdown',ev=>{if(wireColourOpen&&!ev.target.closest?.('.af2-selbar'))closeWireColour(false)},true);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&wireColourOpen&&ev.target.closest?.('.af2-selbar')){ev.preventDefault();ev.stopPropagation();closeWireColour(true)}},true);
new MutationObserver(()=>requestAnimationFrame(wireColourButton)).observe(document.body,{childList:true,subtree:true});
if(typeof afSettle==='function')afSettle(1075,wireColourButton);
{const css=document.createElement('style');css.textContent='.af2-selbar .af2-sb-swatches:is([aria-label="線路顏色"],[aria-label="Wire colour"]):not([data-v2f-open]){display:none!important}'+
 '.v2f-sb-colour i{display:block;width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(255,255,255,.6)}.af2-selbar .v2f-sb-colour[aria-expanded=true]{background:rgba(255,255,255,.14)!important}';document.head.append(css)}
window.afWireColour={open:()=>!!wireColourOpen,toggle:()=>document.querySelector('.af2-selbar .v2f-sb-colour')?.click()};
