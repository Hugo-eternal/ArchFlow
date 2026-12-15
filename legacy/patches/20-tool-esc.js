/**
 * @patch B16
 * @title Esc 關閉內建小工具視窗（焦點在小工具內也可以）
 * @layer shell
 * @anchor tool .af2-tool-scrim:not([hidden]) [role=dialog]
 */
// B16: Esc closes a built-in tool window (the tools sit in iframes, so the key is also caught inside them); same as its × button
const TOOL_HOSTS={'RSI BOM Converter':'afRsiHost','EDID Generator':'afEdidHost','Hex/Bin Editor & Compare':'afHexHost','Pattern Generator':'afPgHost'}; // Gamma Tuner and Tool Box: toolWindow() in 79b-tool-window.js (TL5)
function openTool(){const s=document.querySelector('.af2-tool-scrim:not([hidden])'),d=s?.querySelector('[role=dialog]');return d?{dialog:d,host:window[TOOL_HOSTS[d.getAttribute('aria-label')]]}:null}
function closeToolOnEsc(ev){if(ev.key!=='Escape'||ev.defaultPrevented)return;const doc=ev.target?.ownerDocument||ev.view?.document;if(doc&&doc!==document&&(doc.querySelector('dialog[open]')||doc.querySelector('.menu:not([hidden])')||doc.querySelector('#modal:not([hidden])')))return;const t=openTool();if(!t?.host?.close)return;ev.preventDefault();ev.stopPropagation();t.host.close()}
window.addEventListener('keydown',closeToolOnEsc);
function bindToolFrameEsc(f){try{const w=f.contentWindow;if(w&&!w.__v2fEsc){w.__v2fEsc=true;w.addEventListener('keydown',closeToolOnEsc)}}catch(e){}}
function watchToolFrames(){for(const f of document.querySelectorAll('.af2-tool-scrim iframe')){bindToolFrameEsc(f);if(!f.__v2fEscLoad){f.__v2fEscLoad=true;f.addEventListener('load',()=>bindToolFrameEsc(f))}}}
onBodyToggle(watchToolFrames);
