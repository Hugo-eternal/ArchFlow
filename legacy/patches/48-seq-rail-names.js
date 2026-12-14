/**
 * @patch UX11
 * @title 上電時序新增的電源軌與訊號自動編號（新電源軌、新電源軌 2、新電源軌 3…），相依選單不再出現兩個一樣的名稱
 * @layer shell
 * @anchor sequence #af2-seq-frame
 */
/* UX11 (critique 2026-12-08 P2): every rail added in the power-sequence editor was called 「新電源軌」 (3.3 V), so the
 * 「在誰完成之後開始」 list showed 「新電源軌 達標（PG）」 twice and a dependency could point at the wrong row unseen.
 * New rows (rail, signal, data, clock) now take the first free name: the plain name, then 「… 2」, 「… 3」. The
 * editor's add function (_a) builds the name; the fix wraps that expression in its source. */
{
  const U = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0'));
  const expr = 'w==="rail"?c("新電源軌","New rail"):w==="data"?c("LVDS 訊號","LVDS signal"):w==="clock"?c("時脈","Clock"):c("新控制訊號","New signal")';
  frameSrcFix('af2-seq-frame', 'UX11 numbered new rows', U(`ee={id:H,name:${expr},`),
    U(`ee={id:H,name:(af2B=>{let af2S=new Set(O.rails.map(r=>r.name)),af2N=2;if(!af2S.has(af2B))return af2B;for(;af2S.has(af2B+" "+af2N);)af2N++;return af2B+" "+af2N})(${expr}),`));
}
