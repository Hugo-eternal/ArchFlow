/**
 * @patch B16
 * @title Esc 關閉內建小工具視窗（焦點在小工具內也可以）
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
// B16: Esc closes a built-in tool window (the tools sit in iframes, so the key is also caught inside them); same as its × button
const TOOL_HOSTS={'RSI BOM Converter':'afRsiHost','EDID Generator':'afEdidHost','Hex/Bin Editor & Compare':'afHexHost','Pattern Generator':'afPgHost'}; // Gamma Tuner and Tool Box: toolWindow() in 79b-tool-window.js (TL5)
function openTool(){const s=document.querySelector('.af2-tool-scrim:not([hidden])'),d=s?.querySelector('[role=dialog]');return d?{dialog:d,host:window[TOOL_HOSTS[d.getAttribute('aria-label')]]}:null}
// LB5: inside a tool the tool's own Esc (closing its panel or popover first) must run first. The frame listener could be
// added before the tool's script ran (OPT3 unpacks the page later), so it ran first and closed the whole tool with the
// RSI rules panel open; the decision now waits until the event has been through all of the frame's listeners (an open
// dialog or menu is checked at once: a <dialog> closes itself on Esc before the wait is over).
function closeToolOnEsc(ev){if(ev.key!=='Escape'||ev.defaultPrevented)return;const doc=ev.target?.ownerDocument||ev.view?.document;if(doc&&doc!==document&&(doc.querySelector('dialog[open]')||doc.querySelector('.menu:not([hidden])')||doc.querySelector('#modal:not([hidden])')))return;if(doc&&doc!==document&&!ev.__v2fLater){ev.__v2fLater=true;setTimeout(()=>closeToolOnEsc(ev),0);return}const t=openTool();if(!t?.host?.close)return;ev.preventDefault();ev.stopPropagation();t.host.close()}
window.addEventListener('keydown',closeToolOnEsc);
function bindToolFrameEsc(f){try{const w=f.contentWindow;if(w&&!w.__v2fEsc){w.__v2fEsc=true;w.addEventListener('keydown',closeToolOnEsc)}}catch(e){}}
function watchToolFrames(){for(const f of document.querySelectorAll('.af2-tool-scrim iframe')){bindToolFrameEsc(f);if(!f.__v2fEscLoad){f.__v2fEscLoad=true;f.addEventListener('load',()=>bindToolFrameEsc(f))}}}
onBodyToggle(watchToolFrames);
