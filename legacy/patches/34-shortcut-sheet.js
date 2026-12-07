/**
 * @patch S4
 * @title 快速鍵清單補上複製／剪下／貼上、多選、方向鍵移動與 Shift＋V
 * @layer shell
 * @anchor keys [role=dialog].af2-keys .af2-keys-grid section dl
 * @anchor keys [role=dialog].af2-keys .af2-keys-row kbd.af2-kbd
 */
// Rows are added to the shell's sheet when it opens, in its own markup (section > dl > .af2-keys-row).
function keyRow(keys,text){const row=document.createElement('div');row.className='af2-keys-row v2f-keys-row';const dt=document.createElement('dt');for(const k of keys){const kb=document.createElement('kbd');kb.className='af2-kbd';kb.textContent=k;dt.append(kb)}const dd=document.createElement('dd');dd.textContent=text;row.append(dt,dd);return row}
function fillShortcutSheet(sheet){if(sheet.dataset.v2fKeys)return;const grid=sheet.querySelector('.af2-keys-grid'),first=grid?.querySelector('section dl');if(!grid||!first)return;sheet.dataset.v2fKeys='1';
 const redo=[...first.querySelectorAll('.af2-keys-row')].find(r=>/^Ctrl\s*Y$|^CtrlY$/.test(r.querySelector('dt')?.textContent.replace(/\s+/g,'')||''));
 const rows=[keyRow(['Ctrl','C'],tr('複製選取的方塊、文字框或區域框','Copy the selected blocks, text box or area frame')),keyRow(['Ctrl','X'],tr('剪下','Cut')),keyRow(['Ctrl','V'],tr('貼上（放在旁邊的空位）','Paste (next to the original, in free space)')),keyRow(['Ctrl','D'],tr('原地複製一份（不動剪貼簿）','Duplicate in place (the clipboard is kept)')),keyRow(['Alt',tr('拖曳','drag')],tr('拖出方塊的複本（原方塊不動）','Drag out a copy of the block (the original stays)')),keyRow(['Ctrl','A'],tr('選取全部方塊','Select all blocks')),keyRow(['F2'],tr('改名選取的方塊、接腳或線路（Enter 也可以）','Rename the selected block, pin or wire (Enter works too)'))];
 if(redo)redo.after(...rows);else first.append(...rows);
 const sec=document.createElement('section');sec.className='v2f-keys-section';const h=document.createElement('h3');h.textContent=tr('多選與移動','Multiple blocks');const dl=document.createElement('dl');
 dl.append(keyRow(['Shift',tr('點選','Click')],tr('把方塊加入或移出多選（Ctrl 也可以）','Add a block to the selection or remove it (Ctrl works too)')),keyRow(['Shift',tr('拖曳','Drag')],tr('在空白處框選方塊','Draw a box on empty canvas to select blocks')),keyRow(['←','→','↑','↓'],tr('移動選取的方塊或文字框一格（加 Shift 一次五格）','Move the selected blocks or text box one grid cell (Shift: five)')),keyRow(['Shift','V'],tr('切換功能方塊／電源架構檢視','Switch between the function and power views')));
 sec.append(h,dl);const canvas=[...grid.querySelectorAll('section')].find(x=>/^(畫布|Canvas)$/.test(x.querySelector('h3')?.textContent.trim()||''));if(canvas)canvas.after(sec);else grid.append(sec)}
new MutationObserver(()=>{const s=document.querySelector('[role=dialog].af2-keys');if(s)fillShortcutSheet(s)}).observe(document.body,{childList:true,subtree:true});
window.afShortcutSheet={fill:fillShortcutSheet};
