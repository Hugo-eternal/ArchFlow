/**
 * @patch FQ23
 * @title 流程圖：切換到別的設計再切回來（或編輯器重建）後，該流程圖的復原紀錄仍在；切換語系會重新載入程式，仍清空（快速鍵清單註明）
 * @layer shell
 * @anchor flow #af2-flow-frame
 */
/* FQ23 (flowchart audit 2026-12-14; user: A): the flowchart editor kept one undo history and emptied it whenever a design
 * was loaded (afFlowApi.load), so after switching to another design and back Ctrl+Z did nothing (the architecture keeps
 * a history per design); a language switch emptied it too.
 * Now each flowchart design's history is kept in the app window (window.__afFlowHist, by design id) when the editor
 * takes a document (Xa: every edit, undo, redo and load) and given back when that design comes back,
 * if its document is still the one the history ends at (compared after the editor's own cleaning, so a design changed
 * meanwhile, by opening a file, starts with an empty history).
 * A language switch reloads the whole app window, so the history is lost there as for the sequence editor (PQ34 A); the
 * keyboard sheet says so (54n). */
frameSrcFix('af2-flow-frame', 'FQ23 the history is kept per design',
  'let s=(0,_.useRef)({past:[],future:[]})',
  'let s=(0,_.useRef)(null);if(!s.current){const af2M=(()=>{try{return window.parent.__afFlowHist||(window.parent.__afFlowHist=new Map)}catch{return new Map}})(),af2J=x=>{try{return JSON.stringify(U2(JSON.parse(JSON.stringify(x)),r))}catch{return""}};window.af2HistSave=()=>{e.current&&s.current&&af2M.set(e.current,{h:s.current,doc:d.current})};window.af2HistGet=(af2i,af2d)=>{const af2p=af2M.get(af2i);return af2p&&(af2p.h.past.length||af2p.h.future.length)&&af2J(af2p.doc)===af2J(af2d)?af2p.h:null};s.current=window.af2HistGet(e.current,o)||{past:[],future:[]}}let af2Z=0');   // the declaration list goes on after it
// every document the editor takes goes through Xa (edits, undo, redo, loading): the history and the document it ends at
// are noted there (references only; the comparison is made when the design comes back)
frameSrcFix('af2-flow-frame', 'FQ23 the history is noted with its document',
  ',d.current=l,n(l)}', ',d.current=l,window.af2HistSave?.(),n(l)}');
frameSrcFix('af2-flow-frame', 'FQ23 loading a design brings its history back',
  'e.current=l,i.current=g,s.current={past:[],future:[]}',
  'e.current=l,i.current=g,s.current=window.af2HistGet?.(l,g)||{past:[],future:[]}');
