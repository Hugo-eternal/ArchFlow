/**
 * @patch R17i
 * @title 作者姓名從狀態列移到「使用說明」底部的「關於」（狀態列不再顯示）
 * @layer shell
 * @anchor editor .af2-status .af2-status-who
 */
// The shell's status bar (and the flowchart design's own bar) always shows the author name on the right.
// It is hidden there and shown once, with the version, at the end of the user guide (#helpDialog), which
// opens from the ? menu → "Open the full user guide". The name is read from the engine's credit element.
{const css=document.createElement('style');css.textContent='.af2-status .af2-status-who,.fl-status .fl-credit{display:none!important}.v2f-about{margin-top:18px;padding-top:12px;border-top:1px solid #dbe3ec}.v2f-about p{margin:4px 0}';document.head.append(css)}
function helpAbout(){const body=document.querySelector('#helpDialog .dialog-body');if(!body)return;let box=body.querySelector('.v2f-about');if(!box){box=document.createElement('section');box.className='v2f-about';box.append(document.createElement('h3'),document.createElement('p'));body.append(box)}
 const who=document.querySelector('.af-contributor strong')?.textContent.trim()||'GuoWei Chiu',h=tr('關於','About'),p=tr('ArchFlow '+AF_VERSION+' · 作者 '+who,'ArchFlow '+AF_VERSION+' · Author '+who);
 if(box.firstChild.textContent!==h)box.firstChild.textContent=h;if(box.lastChild.textContent!==p)box.lastChild.textContent=p}
window.afHelpAbout=helpAbout;
document.getElementById('helpDialog')?.addEventListener('toggle',helpAbout);
document.getElementById('helpBtn')?.addEventListener('click',helpAbout,true);
helpAbout();
